import { IdeaBoardError } from './store.js'

export const BOARD_ROUTE = '/api/dsh-idea-board'
export const SESSIONS_ROUTE = '/api/dsh-idea-board/sessions'
const MAX_BODY_BYTES = 64 * 1024

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload)
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Content-Length', Buffer.byteLength(body))
  res.end(body)
}

function methodNotAllowed(res, allow) {
  const body = JSON.stringify({ ok: false, error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' } })
  res.statusCode = 405
  res.setHeader('Allow', allow)
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Content-Length', Buffer.byteLength(body))
  res.end(body)
}

async function readJsonBody(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) {
      throw new IdeaBoardError('PAYLOAD_TOO_LARGE', 'Request body is too large', 413)
    }
    chunks.push(chunk)
  }
  if (size === 0) throw new IdeaBoardError('EMPTY_BODY', 'Request body is required', 400)
  let text
  try {
    text = Buffer.concat(chunks).toString('utf8')
  } catch {
    throw new IdeaBoardError('INVALID_JSON', 'Request body must be UTF-8 JSON', 400)
  }
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new IdeaBoardError('INVALID_JSON', 'Request body must be valid JSON', 400)
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new IdeaBoardError('INVALID_JSON', 'Request body must be a JSON object', 400)
  }
  return parsed
}

/**
 * Build the authenticated Host route that reads and mutates the board.
 * The client only sends one action at a time and always renders the returned
 * canonical snapshot.
 */
export function createBoardHandler(store, options = {}) {
  const log = typeof options.log === 'function' ? options.log : () => {}
  const reminders = options.reminders || null

  return async function handleIdeaBoard(req, res) {
    try {
      if (req.method === 'GET') {
        const snapshot = reminders ? await reminders.decorate(store.snapshot()) : store.snapshot()
        sendJson(res, 200, { ok: true, ...snapshot })
        return
      }
      if (req.method === 'POST') {
        const action = await readJsonBody(req)
        let next
        try {
          next = reminders ? await reminders.dispatch(action) : store.apply(action)
        } catch (error) {
          if (error instanceof IdeaBoardError) {
            sendJson(res, error.status, { ok: false, error: { code: error.code, message: error.message } })
            return
          }
          throw error
        }
        sendJson(res, 200, { ok: true, ...next })
        return
      }
      methodNotAllowed(res, 'GET, POST')
    } catch (error) {
      if (res.writableEnded) return
      if (error instanceof IdeaBoardError) {
        sendJson(res, error.status, { ok: false, error: { code: error.code, message: error.message } })
        return
      }
      log(error)
      if (!res.headersSent) {
        sendJson(res, 500, { ok: false, error: { code: 'INTERNAL_ERROR', message: 'The idea board could not complete this request' } })
      } else {
        res.destroy()
      }
    }
  }
}

/**
 * List the sessions of one workspace so a reminder can target an existing
 * conversation. Only the read-only projection is returned; the Schedule
 * service itself validates the final destination when a reminder is saved.
 */
export function createSessionsHandler(reminders, options = {}) {
  const log = typeof options.log === 'function' ? options.log : () => {}

  return async function handleIdeaBoardSessions(req, res) {
    try {
      if (req.method !== 'GET') {
        methodNotAllowed(res, 'GET')
        return
      }
      const url = new URL(req.url || '/', 'http://localhost')
      const workspaceId = url.searchParams.get('workspaceId') || ''
      const sessions = await reminders.listSessions(workspaceId)
      sendJson(res, 200, { ok: true, sessions })
    } catch (error) {
      if (res.writableEnded) return
      if (error instanceof IdeaBoardError) {
        sendJson(res, error.status, { ok: false, error: { code: error.code, message: error.message } })
        return
      }
      log(error)
      if (!res.headersSent) {
        sendJson(res, 500, { ok: false, error: { code: 'INTERNAL_ERROR', message: 'The idea board could not complete this request' } })
      } else {
        res.destroy()
      }
    }
  }
}
