import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { IdeaBoardError, IdeaBoardStore, MAX_TEXT_LENGTH, resolveBoardFile } from '../lib/store.js'

function fixture(t, options = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-idea-board-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = join(dir, 'board.json')
  let clock = 1000
  let id = 0
  const store = new IdeaBoardStore(file, {
    now: options.now || (() => (clock += 10)),
    idFactory: options.idFactory || (() => `idea-${++id}`),
  })
  return { dir, file, store }
}

test('adds ideas scoped to workspaces and persists them', (t) => {
  const { file, store } = fixture(t)
  assert.deepEqual(store.snapshot().items, [])

  const first = store.apply({
    type: 'add', workspaceId: 'ws-alpha', workspaceTitle: 'Alpha', workspacePath: 'I:\\alpha',
    text: '  first idea\r\nsecond line  ',
  })
  assert.equal(first.items.length, 1)
  assert.equal(first.items[0].text, 'first idea\nsecond line')
  assert.equal(first.items[0].workspaceId, 'ws-alpha')
  assert.equal(first.items[0].workspaceTitle, 'Alpha')
  assert.equal(first.items[0].done, false)
  assert.equal(first.items[0].completedAt, null)
  assert.equal(first.items[0].createdAt, 1010)

  store.apply({ type: 'add', workspaceId: 'ws-beta', workspaceTitle: 'Beta', text: 'other project' })
  store.apply({ type: 'add', workspaceId: 'ws-alpha', workspaceTitle: 'Alpha', text: 'newer alpha idea' })

  assert.equal(store.snapshot().items.length, 3)
  assert.equal(store.snapshot().items[0].text, 'newer alpha idea')
  assert.match(readFileSync(file, 'utf8'), /newer alpha idea/)

  const reloaded = new IdeaBoardStore(file, { now: () => 5000, idFactory: () => 'unused' })
  assert.deepEqual(reloaded.snapshot(), store.snapshot())
  assert.deepEqual(readdirSync(join(file, '..')), ['board.json'])
})

test('edits, completes, reopens, removes, restores and clears completed ideas', (t) => {
  const { store } = fixture(t)
  const added = store.apply({ type: 'add', workspaceId: 'ws-1', text: 'draft' })
  const original = added.items[0]
  const afterEdit = store.apply({ type: 'edit', id: original.id, text: '  polished  ' })
  assert.equal(afterEdit.items[0].text, 'polished')
  assert.ok(afterEdit.items[0].updatedAt > original.updatedAt)
  assert.equal(afterEdit.items[0].createdAt, original.createdAt)

  const done = store.apply({ type: 'setDone', id: original.id, done: true })
  assert.equal(done.items[0].done, true)
  assert.equal(done.items[0].completedAt, done.items[0].updatedAt)
  assert.equal(done.items[0].text, 'polished')

  const reopened = store.apply({ type: 'setDone', id: original.id, done: false })
  assert.equal(reopened.items[0].done, false)
  assert.equal(reopened.items[0].completedAt, null)

  const removed = store.apply({ type: 'remove', id: original.id })
  assert.equal(removed.items.length, 0)
  const restored = store.apply({ type: 'restore', item: original })
  assert.equal(restored.items.length, 1)
  assert.equal(restored.items[0].id, original.id)
  assert.equal(restored.items[0].text, 'draft')
  assert.equal(restored.items[0].done, false)
  // Restoring an existing id is idempotent.
  assert.equal(store.apply({ type: 'restore', item: original }).items.length, 1)

  store.apply({ type: 'setDone', id: original.id, done: true })
  store.apply({ type: 'add', workspaceId: 'ws-1', text: 'open' })
  store.apply({ type: 'add', workspaceId: 'ws-2', text: 'other open' })
  const clearedAlpha = store.apply({ type: 'clearDone', workspaceId: 'ws-1' })
  assert.deepEqual(clearedAlpha.items.map((item) => item.text).sort(), ['open', 'other open'])
  assert.equal(store.apply({ type: 'clearDone' }).items.length, 2)
})

test('returns isolated snapshots and rejects invalid actions without changing stored data', (t) => {
  const { file, store } = fixture(t)
  const afterAdd = store.apply({ type: 'add', workspaceId: 'ws-1', text: 'keep me' })
  const snapshot = store.snapshot()
  snapshot.items[0].text = 'mutated externally'
  assert.equal(store.snapshot().items[0].text, 'keep me')
  const before = readFileSync(file, 'utf8')

  const invalid = [
    null,
    [],
    {},
    { type: 'unknown' },
    { type: 'add', workspaceId: 'ws-1', text: '   ' },
    { type: 'add', workspaceId: '', text: 'no workspace' },
    { type: 'add', workspaceId: 'ws-1', text: 'x'.repeat(MAX_TEXT_LENGTH + 1) },
    { type: 'add', workspaceId: 'ws-1', text: 42 },
    { type: 'edit', id: afterAdd.items[0].id, text: '' },
    { type: 'edit', id: 'missing', text: 'hello' },
    { type: 'setDone', id: 'bad id!', done: true },
    { type: 'remove', id: 'missing' },
    { type: 'restore', item: { id: 'x', workspaceId: 'ws-1', text: 'missing time' } },
  ]
  for (const action of invalid) {
    assert.throws(() => store.apply(action), IdeaBoardError)
  }
  assert.equal(readFileSync(file, 'utf8'), before)
  assert.equal(store.snapshot().items[0].text, 'keep me')
})

test('copies an unreadable data file aside instead of overwriting it', (t) => {
  const { dir, file, store } = fixture(t)
  writeFileSync(file, '{ not json', 'utf8')
  assert.deepEqual(store.snapshot().items, [])
  assert.ok(store.recoveryBackup)
  assert.equal(existsSync(store.recoveryBackup), true)
  assert.equal(readFileSync(store.recoveryBackup, 'utf8'), '{ not json')
  assert.equal(readdirSync(dir).filter((name) => name.includes('.corrupt-')).length, 1)
  store.apply({ type: 'add', workspaceId: 'ws-1', text: 'fresh start' })
  assert.equal(readFileSync(store.recoveryBackup, 'utf8'), '{ not json')
  assert.equal(store.snapshot().items[0].text, 'fresh start')
})

test('manual order keeps new ideas on top and reorders only the requested workspace', (t) => {
  const { file, store } = fixture(t)
  const first = store.apply({ type: 'add', workspaceId: 'ws-1', text: 'first' }).items[0]
  const second = store.apply({ type: 'add', workspaceId: 'ws-1', text: 'second' }).items[0]
  const other = store.apply({ type: 'add', workspaceId: 'ws-2', text: 'other' }).items[0]
  assert.ok(second.order < first.order)
  assert.ok(other.order < second.order)
  assert.deepEqual(store.snapshot().items.map((item) => item.text), ['other', 'second', 'first'])

  const beforeUpdatedAt = store.snapshot().items.find((item) => item.id === first.id).updatedAt
  const reordered = store.apply({ type: 'reorder', workspaceId: 'ws-1', ids: [first.id, second.id] })
  assert.deepEqual(reordered.items.filter((item) => item.workspaceId === 'ws-1').map((item) => item.text), ['first', 'second'])
  assert.equal(reordered.items.filter((item) => item.workspaceId === 'ws-2')[0].id, other.id)
  assert.equal(reordered.items.find((item) => item.id === first.id).updatedAt, beforeUpdatedAt)
  assert.deepEqual(new IdeaBoardStore(file).snapshot(), reordered)

  for (const ids of [[first.id, first.id], [first.id], [first.id, other.id], [first.id, second.id, 'missing']]) {
    assert.throws(() => store.apply({ type: 'reorder', workspaceId: 'ws-1', ids }), (error) => error.code === 'INVALID_ORDER')
  }
  assert.deepEqual(store.snapshot(), reordered)
})

test('move rehomes an open idea, updates its order, and keeps its reminder', (t) => {
  const { store } = fixture(t)
  const first = store.apply({ type: 'add', workspaceId: 'ws-1', text: 'first' }).items[0]
  const second = store.apply({ type: 'add', workspaceId: 'ws-1', text: 'second' }).items[0]
  const at = new Date(Date.now() + 3600 * 1000).toISOString()
  store.apply({ type: 'setReminder', id: first.id, reminder: { scheduleId: 'schedule-1', at, targetKind: 'new' } })

  const moved = store.apply({
    type: 'move', id: first.id, workspaceId: 'ws-2', workspaceTitle: 'Beta', workspacePath: 'I:\\beta',
  })
  const movedItem = moved.items.find((item) => item.id === first.id)
  assert.equal(movedItem.workspaceId, 'ws-2')
  assert.equal(movedItem.workspaceTitle, 'Beta')
  assert.equal(movedItem.workspacePath, 'I:\\beta')
  assert.equal(movedItem.reminder.scheduleId, 'schedule-1')
  assert.ok(movedItem.order < second.order)
  assert.deepEqual(moved.items.filter((item) => item.workspaceId === 'ws-2').map((item) => item.text), ['first'])

  const placed = store.apply({ type: 'move', id: second.id, workspaceId: 'ws-2', workspaceTitle: 'Beta', order: 7 })
  assert.equal(placed.items.find((item) => item.id === second.id).order, 7)

  assert.throws(() => store.apply({ type: 'move', id: first.id, workspaceId: 'ws-2' }), (error) => error.code === 'INVALID_MOVE')
  assert.throws(() => store.apply({ type: 'move', id: first.id, workspaceId: 'ws-3', order: Infinity }), (error) => error.code === 'INVALID_ORDER')
  assert.throws(() => store.apply({ type: 'move', id: 'missing', workspaceId: 'ws-3' }), (error) => error.code === 'NOT_FOUND')
  store.apply({ type: 'setDone', id: second.id, done: true })
  assert.throws(() => store.apply({ type: 'move', id: second.id, workspaceId: 'ws-1' }), (error) => error.code === 'IDEA_DONE')
})

test('a board saved before manual ordering loads newest-first and persists stable order', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-idea-board-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = join(dir, 'board.json')
  const makeItem = (id, createdAt) => ({
    id, workspaceId: 'ws-1', workspaceTitle: 'Alpha', workspacePath: '', text: id, done: false,
    createdAt, updatedAt: createdAt, completedAt: null, reminder: null,
  })
  writeFileSync(file, JSON.stringify({ version: 1, items: [makeItem('older', 100), makeItem('newer', 200), makeItem('middle', 150)] }))

  const store = new IdeaBoardStore(file, { now: () => 5000, idFactory: () => 'fresh' })
  const migrated = store.snapshot().items
  assert.deepEqual(migrated.map((item) => item.id), ['newer', 'middle', 'older'])
  assert.deepEqual(migrated.map((item) => item.order), [0, 1, 2])

  const added = store.apply({ type: 'add', workspaceId: 'ws-1', text: 'fresh' })
  assert.equal(added.items[0].id, 'fresh')
  assert.equal(added.items[0].order, -1)
  const saved = JSON.parse(readFileSync(file, 'utf8')).items
  assert.deepEqual(Object.fromEntries(saved.map((item) => [item.id, item.order])), { older: 2, newer: 0, middle: 1, fresh: -1 })
  assert.deepEqual(new IdeaBoardStore(file).snapshot().items.map((item) => item.id), ['fresh', 'newer', 'middle', 'older'])
})

test('resolves its state file inside DSH_HOME', () => {
  assert.equal(resolveBoardFile({ DSH_HOME: 'C:\\dsh-home' }), join('C:\\dsh-home', 'state', 'dsh-idea-board', 'board.json'))
  assert.match(resolveBoardFile({}), /[\\/]\.dsh[\\/]state[\\/]dsh-idea-board[\\/]board\.json$/)
})

test('keeps chat-selection provenance through edits, moves, restores and reloads', (t) => {
  const { file, store } = fixture(t)
  const added = store.apply({
    type: 'add', workspaceId: 'ws-1', workspaceTitle: 'Alpha', text: 'quoted thought',
    source: {
      sessionId: 'session-abc', sessionTitle: 'Release checklist', turn: '7',
      messageKey: 'message-2', messageKind: 'assistant', extra: 'ignored',
    },
  })
  const original = added.items[0]
  assert.deepEqual(original.source, {
    sessionId: 'session-abc', sessionTitle: 'Release checklist', turn: '7',
    messageKey: 'message-2', messageKind: 'assistant',
  })

  const edited = store.apply({ type: 'edit', id: original.id, text: 'polished thought' })
  assert.deepEqual(edited.items[0].source, original.source)
  const moved = store.apply({ type: 'move', id: original.id, workspaceId: 'ws-2' })
  assert.deepEqual(moved.items[0].source, original.source)
  const removed = store.apply({ type: 'remove', id: original.id })
  assert.equal(removed.items.length, 0)
  const restored = store.apply({ type: 'restore', item: original })
  assert.deepEqual(restored.items[0].source, original.source)

  const reloaded = new IdeaBoardStore(file, { now: () => 9000, idFactory: () => 'unused' })
  assert.deepEqual(reloaded.snapshot().items[0].source, original.source)

  const plain = store.apply({ type: 'add', workspaceId: 'ws-1', text: 'no source' })
  assert.equal(plain.items.find((item) => item.text === 'no source').source, null)
  const malformed = store.apply({ type: 'add', workspaceId: 'ws-1', text: 'bad source', source: { sessionId: '   ' } })
  assert.equal(malformed.items.find((item) => item.text === 'bad source').source, null)
})

test('links the side chats opened from an idea and remembers the origin of a captured idea', (t) => {
  const { file, store } = fixture(t)
  const captured = store.apply({
    type: 'add', workspaceId: 'ws-1', text: 'an idea captured from a side chat',
    source: {
      sessionId: 'side-1', sessionTitle: 'Chat about the origin', turn: '2',
      messageKey: 'message-1', messageKind: 'assistant',
      fromIdeaId: 'idea-origin', fromIdeaText: 'the idea that opened the chat',
    },
  })
  assert.equal(captured.items[0].source.fromIdeaId, 'idea-origin')
  assert.equal(captured.items[0].source.fromIdeaText, 'the idea that opened the chat')
  assert.deepEqual(captured.items[0].chatSessionIds, [])

  const added = store.apply({ type: 'add', workspaceId: 'ws-1', text: 'origin idea' })
  const origin = added.items.find((item) => item.text === 'origin idea')
  const linked = store.apply({ type: 'linkChat', id: origin.id, sessionId: 'side-1' })
  assert.deepEqual(linked.items.find((item) => item.id === origin.id).chatSessionIds, ['side-1'])

  const unchanged = store.apply({ type: 'linkChat', id: origin.id, sessionId: 'side-1' })
  assert.deepEqual(unchanged.items.find((item) => item.id === origin.id).chatSessionIds, ['side-1'])
  const twice = store.apply({ type: 'linkChat', id: origin.id, sessionId: 'side-2' })
  assert.deepEqual(twice.items.find((item) => item.id === origin.id).chatSessionIds, ['side-1', 'side-2'])

  const edited = store.apply({ type: 'edit', id: origin.id, text: 'origin idea, edited' })
  assert.deepEqual(edited.items.find((item) => item.id === origin.id).chatSessionIds, ['side-1', 'side-2'])
  const moved = store.apply({ type: 'move', id: origin.id, workspaceId: 'ws-2' })
  assert.deepEqual(moved.items.find((item) => item.id === origin.id).chatSessionIds, ['side-1', 'side-2'])
  const reloaded = new IdeaBoardStore(file, { now: () => 9000, idFactory: () => 'unused' })
  assert.deepEqual(
    reloaded.snapshot().items.find((item) => item.id === origin.id).chatSessionIds,
    ['side-1', 'side-2'],
  )
  assert.equal(reloaded.snapshot().items.find((item) => item.text === 'an idea captured from a side chat').source.fromIdeaId, 'idea-origin')

  assert.throws(() => store.apply({ type: 'linkChat', id: 'missing', sessionId: 'side-3' }), (error) => error.code === 'NOT_FOUND')
  assert.throws(() => store.apply({ type: 'linkChat', id: origin.id, sessionId: '  ' }), (error) => error.code === 'INVALID_SESSION')
})

test('keeps notes appended to an idea with their source through edits, moves, restores and reloads', (t) => {
  const { file, store } = fixture(t)
  const added = store.apply({ type: 'add', workspaceId: 'ws-1', text: 'the idea the chat came from' })
  const origin = added.items[0]
  assert.deepEqual(origin.notes, [])

  const noteSource = {
    sessionId: 'side-1', sessionTitle: '聊灵感 · 起源', turn: '2',
    messageKey: 'message-1', messageKind: 'assistant',
  }
  const noted = store.apply({ type: 'addNote', id: origin.id, text: 'a selected passage', source: noteSource })
  const withNote = noted.items.find((item) => item.id === origin.id)
  assert.equal(withNote.notes.length, 1)
  assert.equal(withNote.notes[0].text, 'a selected passage')
  assert.deepEqual(withNote.notes[0].source, noteSource)
  assert.ok(Number.isFinite(withNote.notes[0].createdAt))
  assert.equal(noted.items[0].text, 'the idea the chat came from', 'the original idea text is untouched')

  const edited = store.apply({ type: 'edit', id: origin.id, text: 'edited origin idea' })
  assert.equal(edited.items[0].notes.length, 1)
  const moved = store.apply({ type: 'move', id: origin.id, workspaceId: 'ws-2' })
  assert.deepEqual(moved.items[0].notes[0].source, noteSource)
  const reloaded = new IdeaBoardStore(file, { now: () => 9000, idFactory: () => 'unused' })
  assert.deepEqual(reloaded.snapshot().items[0].notes[0].source, noteSource)

  const snapshot = store.snapshot()
  snapshot.items[0].notes[0].text = 'mutated copy'
  assert.equal(store.snapshot().items[0].notes[0].text, 'a selected passage')

  const original = store.snapshot().items[0]
  store.apply({ type: 'remove', id: origin.id })
  const restored = store.apply({ type: 'restore', item: original })
  assert.deepEqual(restored.items[0].notes[0].source, noteSource)

  const cleaned = store.apply({ type: 'removeNote', id: origin.id, noteId: original.notes[0].id })
  assert.deepEqual(cleaned.items[0].notes, [])
  assert.throws(() => store.apply({ type: 'removeNote', id: origin.id, noteId: original.notes[0].id }), (error) => error.code === 'NOT_FOUND')
  assert.throws(() => store.apply({ type: 'addNote', id: origin.id, text: '   ' }), (error) => error.code === 'EMPTY_TEXT')
  assert.throws(() => store.apply({ type: 'addNote', id: 'missing', text: 'note' }), (error) => error.code === 'NOT_FOUND')
})
