import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable, Writable } from 'node:stream'
import { IdeaBoardStore } from '../lib/store.js'
import { createBoardHandler, createSessionsHandler } from '../lib/http.js'
import { createReminderManager } from '../lib/reminders.js'

const NOW = Date.UTC(2026, 11, 22, 8, 0, 0)
const WORKSPACE_PATH = 'I:\\3-DSH\\0-dsh-idea-board'

function createFakeSchedule() {
  let seq = 0
  const tasks = new Map()
  const calls = { create: [], edit: [] }
  return {
    tasks,
    calls,
    async create(request) {
      calls.create.push(request)
      seq += 1
      const entry = {
        id: 'schedule-' + seq,
        status: 'active',
        title: request.title,
        prompt: request.prompt,
        scheduledAt: request.timing.at,
        target: request.target,
      }
      tasks.set(entry.id, entry)
      return { ...entry }
    },
    async view({ id }) {
      const entry = tasks.get(id)
      return entry ? { ...entry } : { id, code: 'schedule_not_found' }
    },
    async edit(request) {
      calls.edit.push(request)
      if (request.action === 'delete') {
        if (!tasks.has(request.id)) return { id: request.id, code: 'schedule_not_found' }
        tasks.delete(request.id)
        return { id: request.id, deleted: true }
      }
      const entry = tasks.get(request.id)
      if (!entry) return { id: request.id, code: 'schedule_not_found' }
      Object.assign(entry, request.patch)
      if (request.patch && request.patch.timing) entry.scheduledAt = request.patch.timing.at
      entry.status = 'active'
      return { ...entry }
    },
  }
}

function createFixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-idea-board-reminders-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  let id = 0
  let now = NOW
  const store = new IdeaBoardStore(join(dir, 'board.json'), { now: () => (now += 10), idFactory: () => 'idea-' + (++id) })
  const schedule = createFakeSchedule()
  const workspace = {
    id: 'ws-1',
    defaultEnvironmentId: 'env-1',
    title: 'Idea Board',
    sessionIds: ['s-1', 's-2', 's-3'],
    async getSessionHeaders() {
      return [
        { id: 's-1', origin: 'user' },
        { id: 's-2', origin: 'subagent', delegationDepth: 1 },
        { id: 's-3', origin: 'subagent' },
      ]
    },
  }
  const registry = { get: (workspaceId) => (workspaceId === 'ws-1' ? workspace : undefined) }
  const sessionQuery = {
    async readTitleSnapshots(ids) {
      return ids.map((sessionId) => sessionId === 's-1'
        ? { sessionId, status: 'fulfilled', value: { title: { title: '修复插件加载' } } }
        : { sessionId, status: 'fulfilled', value: { title: { title: sessionId + ' 的会话' } } })
    },
  }
  let hasSchedule = true
  const manager = createReminderManager({
    store,
    log: () => {},
    now: () => now,
    getSchedule: () => (hasSchedule ? schedule : undefined),
    getWorkspaceRegistry: () => registry,
    getSessionQuery: () => sessionQuery,
  })
  const item = store.apply({ type: 'add', workspaceId: 'ws-1', workspaceTitle: 'Idea Board', workspacePath: WORKSPACE_PATH, text: '写周报' }).items[0]
  const at = new Date(NOW + 3600 * 1000).toISOString()
  return { store, schedule, manager, workspace, item, at, setSchedule: (value) => { hasSchedule = value } }
}

function invoke(handler, { method = 'GET', body, url } = {}) {
  return new Promise(async (resolve, reject) => {
    try {
      const req = body === undefined ? { method, url } : Readable.from([Buffer.from(typeof body === 'string' ? body : JSON.stringify(body))])
      req.method = method
      if (url !== undefined) req.url = url
      const chunks = []
      const headers = new Map()
      const res = new Writable({
        write(chunk, encoding, callback) {
          chunks.push(Buffer.from(chunk))
          callback()
        },
      })
      res.statusCode = 200
      res.setHeader = (name, value) => headers.set(name.toLowerCase(), value)
      res.getHeader = (name) => headers.get(name.toLowerCase())
      await handler(req, res)
      const text = Buffer.concat(chunks).toString('utf8')
      let json = null
      try { json = JSON.parse(text) } catch {}
      resolve({ status: res.statusCode, headers, json, text })
    } catch (error) {
      reject(error)
    }
  })
}

test('decorate reports availability and scheduled reminders follow the DSH schedule entry', async (t) => {
  const { manager, schedule, item, at } = createFixture(t)
  const initial = await manager.decorate({ items: [item] })
  assert.equal(initial.scheduleAvailable, true)
  assert.equal(initial.items[0].reminder, null)

  const created = await manager.dispatch({ type: 'scheduleIdea', id: item.id, at, targetKind: 'new' })
  assert.equal(schedule.calls.create.length, 1)
  const request = schedule.calls.create[0]
  assert.equal(request.timing.kind, 'at')
  assert.equal(request.timing.at, at)
  assert.deepEqual(request.target, { kind: 'new_once', create: { workspaceId: 'ws-1' } })
  assert.equal('cwd' in request.target.create, false)
  assert.match(request.title, /写周报/)
  assert.match(request.title, /^定时发送 · /)
  assert.ok(request.prompt.includes('写周报'))
  assert.ok(request.prompt.includes('Idea Board'))
  assert.ok(request.prompt.includes('定时发送'))
  const reminder = created.items[0].reminder
  assert.equal(reminder.scheduleId, 'schedule-1')
  assert.equal(reminder.state, 'active')
  assert.equal(reminder.targetKind, 'new')
  assert.equal(created.scheduleAvailable, true)
})

test('an existing session can be the target and rescheduling updates the same schedule', async (t) => {
  const { manager, schedule, item, at } = createFixture(t)
  const scheduled = await manager.dispatch({ type: 'scheduleIdea', id: item.id, at, targetKind: 'session', sessionId: 's-1', sessionTitle: '旧标题' })
  assert.deepEqual(schedule.calls.create[0].target, { kind: 'session', sessionId: 's-1' })
  assert.equal(scheduled.items[0].reminder.sessionTitle, '修复插件加载')
  assert.equal(scheduled.items[0].reminder.targetKind, 'session')

  const later = new Date(NOW + 7200 * 1000).toISOString()
  const updated = await manager.dispatch({ type: 'scheduleIdea', id: item.id, at: later, targetKind: 'session', sessionId: 's-1' })
  assert.equal(schedule.calls.create.length, 1)
  const patchCall = schedule.calls.edit.find((call) => call.action === 'update')
  assert.deepEqual(patchCall.patch.timing, { kind: 'at', at: later })
  assert.equal(updated.items[0].reminder.at, later)
  assert.equal(updated.items[0].reminder.state, 'active')
})

test('a delivered one-shot reminder reports the sent state', async (t) => {
  const { manager, schedule, item, at } = createFixture(t)
  const created = await manager.dispatch({ type: 'scheduleIdea', id: item.id, at, targetKind: 'new' })
  const id = created.items[0].reminder.scheduleId
  const entry = schedule.tasks.get(id)
  entry.status = 'ended'
  entry.lastDelivery = { scheduledAt: entry.scheduledAt, deliveredAt: entry.scheduledAt, messageId: 'm-1', targetSessionId: 's-new' }

  const decorated = await manager.decorate({ items: created.items })
  assert.equal(decorated.items[0].reminder.state, 'sent')
  assert.deepEqual(decorated.items[0].reminder.lastDelivery, { deliveredAt: entry.scheduledAt, targetSessionId: 's-new' })
})

test('editing the idea rewrites the reminder text; completing or unscheduling removes the schedule', async (t) => {
  const { manager, schedule, item, at, store } = createFixture(t)
  await manager.dispatch({ type: 'scheduleIdea', id: item.id, at, targetKind: 'new' })
  const edited = await manager.dispatch({ type: 'edit', id: item.id, text: '写月报' })
  const updateCall = schedule.calls.edit.at(-1)
  assert.match(updateCall.patch.title, /写月报/)
  assert.ok(updateCall.patch.prompt.includes('写月报'))
  assert.ok(edited.items[0].reminder)

  const done = await manager.dispatch({ type: 'setDone', id: item.id, done: true })
  assert.equal(done.items[0].reminder, null)
  assert.equal(schedule.tasks.size, 0)
  assert.equal(store.snapshot().items[0].reminder, null)

  await manager.dispatch({ type: 'setDone', id: item.id, done: false })
  await manager.dispatch({ type: 'scheduleIdea', id: item.id, at, targetKind: 'new' })
  assert.equal(schedule.tasks.size, 1)
  const unscheduled = await manager.dispatch({ type: 'unscheduleIdea', id: item.id })
  assert.equal(unscheduled.items[0].reminder, null)
  assert.equal(schedule.tasks.size, 0)
})

test('invalid reminder requests fail with clear codes', async (t) => {
  const { manager, item, store, at, setSchedule } = createFixture(t)
  await assert.rejects(
    () => manager.dispatch({ type: 'scheduleIdea', id: item.id, at: new Date(NOW - 1000).toISOString(), targetKind: 'new' }),
    (error) => error.code === 'INVALID_TIME' && error.status === 400,
  )
  await assert.rejects(
    () => manager.dispatch({ type: 'scheduleIdea', id: item.id, at, targetKind: 'session', sessionId: 'missing' }),
    (error) => error.code === 'INVALID_TARGET' && error.status === 400,
  )
  const other = store.apply({ type: 'add', workspaceId: 'ws-x', text: '没有注册的项目' }).items[0]
  await assert.rejects(
    () => manager.dispatch({ type: 'scheduleIdea', id: other.id, at, targetKind: 'new' }),
    (error) => error.code === 'WORKSPACE_NOT_FOUND' && error.status === 404,
  )
  await assert.rejects(
    () => manager.dispatch({ type: 'scheduleIdea', id: 'missing', at, targetKind: 'new' }),
    (error) => error.code === 'NOT_FOUND' && error.status === 404,
  )
  await manager.dispatch({ type: 'scheduleIdea', id: item.id, at, targetKind: 'new' })
  await manager.dispatch({ type: 'setDone', id: item.id, done: true })
  await assert.rejects(
    () => manager.dispatch({ type: 'scheduleIdea', id: item.id, at, targetKind: 'new' }),
    (error) => error.code === 'IDEA_DONE' && error.status === 409,
  )

  setSchedule(false)
  const unavailable = await manager.decorate(store.snapshot())
  assert.equal(unavailable.scheduleAvailable, false)
  await assert.rejects(
    () => manager.dispatch({ type: 'scheduleIdea', id: item.id, at, targetKind: 'new' }),
    (error) => error.code === 'SCHEDULE_UNAVAILABLE' && error.status === 503,
  )
})

test('session list omits subagent sessions and carries titles', async (t) => {
  const { manager } = createFixture(t)
  const sessions = await manager.listSessions('ws-1')
  assert.deepEqual(sessions, [{ sessionId: 's-1', title: '修复插件加载' }])
  await assert.rejects(() => manager.listSessions(''), (error) => error.code === 'INVALID_WORKSPACE')
  await assert.rejects(() => manager.listSessions('ws-x'), (error) => error.code === 'WORKSPACE_NOT_FOUND')
})

test('HTTP routes expose reminder decoration and the session list', async (t) => {
  const { manager, item, at, store } = createFixture(t)
  const board = createBoardHandler(store, { log: () => {}, reminders: manager })
  const sessions = createSessionsHandler(manager, { log: () => {} })

  const before = await invoke(board)
  assert.equal(before.status, 200)
  assert.equal(before.json.scheduleAvailable, true)

  const scheduled = await invoke(board, { method: 'POST', body: { type: 'scheduleIdea', id: item.id, at, targetKind: 'session', sessionId: 's-1' } })
  assert.equal(scheduled.status, 200)
  assert.equal(scheduled.json.items[0].reminder.state, 'active')

  const rejected = await invoke(board, { method: 'POST', body: { type: 'scheduleIdea', id: item.id, at: new Date(NOW - 1000).toISOString(), targetKind: 'new' } })
  assert.equal(rejected.status, 400)
  assert.equal(rejected.json.error.code, 'INVALID_TIME')

  const listed = await invoke(sessions, { url: '/api/dsh-idea-board/sessions?workspaceId=ws-1' })
  assert.equal(listed.status, 200)
  assert.equal(listed.json.ok, true)
  assert.deepEqual(listed.json.sessions, [{ sessionId: 's-1', title: '修复插件加载' }])

  const wrongMethod = await invoke(sessions, { method: 'DELETE', url: '/api/dsh-idea-board/sessions?workspaceId=ws-1' })
  assert.equal(wrongMethod.status, 405)
  assert.equal(wrongMethod.json.error.code, 'METHOD_NOT_ALLOWED')
})

test('moving an idea with an active reminder is refused until the reminder is cleared', async (t) => {
  const { manager, schedule, item, at, store } = createFixture(t)
  await manager.dispatch({ type: 'scheduleIdea', id: item.id, at, targetKind: 'new' })

  await assert.rejects(
    () => manager.dispatch({ type: 'move', id: item.id, workspaceId: 'ws-2', workspaceTitle: 'Other' }),
    (error) => error.code === 'REMINDER_ACTIVE' && error.status === 409,
  )
  assert.equal(store.snapshot().items.find((entry) => entry.id === item.id).workspaceId, 'ws-1')

  const entry = schedule.tasks.get('schedule-1')
  entry.status = 'ended'
  entry.lastDelivery = { scheduledAt: entry.scheduledAt, deliveredAt: entry.scheduledAt, messageId: 'm-1', targetSessionId: 's-new' }
  const moved = await manager.dispatch({ type: 'move', id: item.id, workspaceId: 'ws-2', workspaceTitle: 'Other', workspacePath: 'I:\\other' })
  const movedItem = moved.items.find((entry) => entry.id === item.id)
  assert.equal(movedItem.workspaceId, 'ws-2')
  assert.equal(movedItem.workspaceTitle, 'Other')
  assert.equal(movedItem.reminder.scheduleId, 'schedule-1')
  assert.equal(movedItem.reminder.state, 'sent')

  const other = store.apply({ type: 'add', workspaceId: 'ws-1', workspaceTitle: 'Idea Board', text: '可以搬走的灵感' }).items
    .find((entry) => entry.text === '可以搬走的灵感')
  await manager.dispatch({ type: 'scheduleIdea', id: other.id, at, targetKind: 'new' })
  await manager.dispatch({ type: 'unscheduleIdea', id: other.id })
  const cleared = await manager.dispatch({ type: 'move', id: other.id, workspaceId: 'ws-2', workspaceTitle: 'Other' })
  assert.equal(cleared.items.find((entry) => entry.id === other.id).workspaceId, 'ws-2')
  assert.equal(cleared.items.find((entry) => entry.id === other.id).reminder, null)
})
