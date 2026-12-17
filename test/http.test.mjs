import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable, Writable } from 'node:stream'
import { IdeaBoardStore } from '../lib/store.js'
import { createBoardHandler } from '../lib/http.js'

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-idea-board-http-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  let now = 1000
  const store = new IdeaBoardStore(join(dir, 'board.json'), { now: () => (now += 10), idFactory: () => 'idea-1' })
  const handler = createBoardHandler(store, { log: () => {} })

  async function invoke(method, body) {
    const req = body === undefined ? { method } : Readable.from([Buffer.from(typeof body === 'string' ? body : JSON.stringify(body))])
    req.method = method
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
    return { status: res.statusCode, headers, json, text }
  }
  return { store, invoke }
}

test('serves GET and validates POST mutations over the route handler', async (t) => {
  const { invoke } = fixture(t)
  const empty = await invoke('GET')
  assert.equal(empty.status, 200)
  assert.equal(empty.json.ok, true)
  assert.deepEqual(empty.json.items, [])
  assert.equal(empty.headers.get('cache-control'), 'no-store')
  assert.equal(empty.headers.get('x-content-type-options'), 'nosniff')

  const added = await invoke('POST', { type: 'add', workspaceId: 'ws-1', text: 'hello' })
  assert.equal(added.status, 200)
  assert.equal(added.json.items.length, 1)
  assert.equal(added.json.items[0].text, 'hello')
  assert.equal(added.json.items[0].workspaceId, 'ws-1')

  const afterGet = await invoke('GET')
  assert.equal(afterGet.json.items[0].text, 'hello')
  const edited = await invoke('POST', { type: 'edit', id: 'idea-1', text: 'updated' })
  assert.equal(edited.json.items[0].text, 'updated')
})

test('returns JSON errors for malformed bodies, validation failures and wrong methods', async (t) => {
  const { invoke } = fixture(t)
  const malformed = await invoke('POST', '{oops')
  assert.equal(malformed.status, 400)
  assert.equal(malformed.json.ok, false)
  assert.equal(malformed.json.error.code, 'INVALID_JSON')

  const array = await invoke('POST', '[]')
  assert.equal(array.status, 400)
  assert.equal(array.json.error.code, 'INVALID_JSON')

  const empty = await invoke('POST', '')
  assert.equal(empty.status, 400)
  assert.equal(empty.json.error.code, 'EMPTY_BODY')

  const missing = await invoke('POST', { type: 'remove', id: 'absent' })
  assert.equal(missing.status, 404)
  assert.equal(missing.json.error.code, 'NOT_FOUND')

  const huge = await invoke('POST', JSON.stringify({ type: 'add', workspaceId: 'ws-1', text: 'x'.repeat(70 * 1024) }))
  assert.equal(huge.status, 413)
  assert.equal(huge.json.error.code, 'PAYLOAD_TOO_LARGE')

  const method = await invoke('DELETE')
  assert.equal(method.status, 405)
  assert.equal(method.headers.get('allow'), 'GET, POST')
  assert.equal(method.json.error.code, 'METHOD_NOT_ALLOWED')
})
