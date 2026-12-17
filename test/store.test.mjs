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

test('resolves its state file inside DSH_HOME', () => {
  assert.equal(resolveBoardFile({ DSH_HOME: 'C:\\dsh-home' }), join('C:\\dsh-home', 'state', 'dsh-idea-board', 'board.json'))
  assert.match(resolveBoardFile({}), /[\\/]\.dsh[\\/]state[\\/]dsh-idea-board[\\/]board\.json$/)
})
