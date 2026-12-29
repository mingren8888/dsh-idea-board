import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { homedir } from 'node:os'
import { randomUUID } from 'node:crypto'

export const BOARD_VERSION = 1
export const MAX_TEXT_LENGTH = 2000
export const MAX_ITEMS = 5000
const MAX_ID_LENGTH = 100
const MAX_WORKSPACE_ID_LENGTH = 512
const MAX_WORKSPACE_TITLE_LENGTH = 256
const MAX_WORKSPACE_PATH_LENGTH = 2048
const ID_PATTERN = /^[A-Za-z0-9_-]+$/

export class IdeaBoardError extends Error {
  constructor(code, message, status = 400) {
    super(message)
    this.name = 'IdeaBoardError'
    this.code = code
    this.status = status
  }
}

function invalid(code, message) {
  return new IdeaBoardError(code, message, 400)
}

function asText(value, code, label, max) {
  if (typeof value !== 'string') throw invalid(code, `${label} must be a string`)
  if (value.length > max) throw invalid(code, `${label} is too long`)
  return value
}

function workspaceIdOf(value) {
  const id = asText(value, 'INVALID_WORKSPACE', 'workspaceId', MAX_WORKSPACE_ID_LENGTH).trim()
  if (id.length === 0) throw invalid('INVALID_WORKSPACE', 'workspaceId is required')
  return id
}

function workspaceTitleOf(value) {
  if (value === undefined || value === null) return ''
  return asText(value, 'INVALID_WORKSPACE', 'workspaceTitle', MAX_WORKSPACE_TITLE_LENGTH).trim()
}

function workspacePathOf(value) {
  if (value === undefined || value === null) return ''
  return asText(value, 'INVALID_WORKSPACE', 'workspacePath', MAX_WORKSPACE_PATH_LENGTH).trim()
}

function textOf(value) {
  if (typeof value !== 'string') throw invalid('INVALID_TEXT', 'text must be a string')
  const text = value.replace(/\r\n?/g, '\n').trim()
  if (text.length === 0) throw invalid('EMPTY_TEXT', 'An idea cannot be empty')
  if (text.length > MAX_TEXT_LENGTH) throw invalid('TEXT_TOO_LONG', `An idea cannot exceed ${MAX_TEXT_LENGTH} characters`)
  return text
}

function idOf(value) {
  if (typeof value !== 'string' || value.length === 0 || value.length > MAX_ID_LENGTH || !ID_PATTERN.test(value)) {
    throw invalid('INVALID_ID', 'Invalid idea id')
  }
  return value
}

function finiteTime(value, fallback) {
  return Number.isFinite(value) && value > 0 ? Math.trunc(value) : fallback
}

function cloneItem(item) {
  return {
    ...item,
    reminder: item.reminder ? { ...item.reminder } : null,
    source: item.source ? { ...item.source } : null,
    chatSessionIds: Array.isArray(item.chatSessionIds) ? item.chatSessionIds.slice() : [],
    notes: Array.isArray(item.notes)
      ? item.notes.map((note) => ({ ...note, source: note.source ? { ...note.source } : null }))
      : [],
  }
}

function compareOrder(a, b) {
  return a.order - b.order || b.createdAt - a.createdAt || a.id.localeCompare(b.id)
}

function nextOrder(items) {
  let minimum = 0
  for (const item of items) {
    if (Number.isFinite(item.order) && item.order < minimum) minimum = item.order
  }
  return minimum - 1
}

function reminderOf(raw) {
  if (raw === null || raw === undefined) return null
  if (typeof raw !== 'object' || Array.isArray(raw)) return null
  const scheduleId = typeof raw.scheduleId === 'string' ? raw.scheduleId.trim() : ''
  if (scheduleId.length === 0 || scheduleId.length > 200) return null
  const at = typeof raw.at === 'string' ? raw.at : ''
  const atMs = Date.parse(at)
  if (!Number.isFinite(atMs)) return null
  const targetKind = raw.targetKind === 'session' ? 'session' : raw.targetKind === 'new' ? 'new' : null
  if (targetKind === null) return null
  const sessionId = targetKind === 'session' && typeof raw.sessionId === 'string' ? raw.sessionId.trim() : ''
  if (targetKind === 'session' && (sessionId.length === 0 || sessionId.length > 512)) return null
  const sessionTitle = typeof raw.sessionTitle === 'string' ? raw.sessionTitle.slice(0, 256) : ''
  return {
    scheduleId,
    at: new Date(atMs).toISOString(),
    targetKind,
    sessionId: targetKind === 'session' ? sessionId : '',
    sessionTitle,
  }
}

/**
 * Optional provenance for an idea captured from a chat message selection.
 * The session id is the anchor; the title and the message coordinates are
 * snapshots taken at capture time, so they stay readable even if the source
 * conversation is later renamed or deleted.
 */
function sourceOf(raw) {
  if (raw === null || raw === undefined) return null
  if (typeof raw !== 'object' || Array.isArray(raw)) return null
  const clip = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '')
  const sessionId = clip(raw.sessionId, 512)
  if (sessionId.length === 0) return null
  const turn =
    typeof raw.turn === 'number' && Number.isFinite(raw.turn) ? String(Math.trunc(raw.turn)) : clip(raw.turn, 64)
  const source = {
    sessionId,
    sessionTitle: clip(raw.sessionTitle, 256),
    turn,
    messageKey: clip(raw.messageKey, 256),
    messageKind: clip(raw.messageKind, 64),
  }
  // When the source conversation was opened from an idea, remember that origin
  // and a text snapshot alongside the message coordinates.
  const fromIdeaId = clip(raw.fromIdeaId, MAX_ID_LENGTH)
  if (fromIdeaId.length > 0) {
    source.fromIdeaId = fromIdeaId
    source.fromIdeaText = clip(raw.fromIdeaText, MAX_TEXT_LENGTH)
  }
  return source
}

function chatSessionIdsOf(raw) {
  if (!Array.isArray(raw)) return []
  const ids = []
  for (const value of raw) {
    if (typeof value !== 'string') continue
    const id = value.trim()
    if (id.length === 0 || id.length > 512 || ids.includes(id)) continue
    ids.push(id)
    if (ids.length >= 100) break
  }
  return ids
}

const MAX_NOTES = 200

/**
 * Notes appended to an idea (for example, a selection kept from the side chat
 * that the idea opened). They are a nested list rather than one growing text
 * blob so the original idea stays editable and each quote keeps its provenance.
 */
function notesOf(raw) {
  if (!Array.isArray(raw)) return []
  const notes = []
  for (const entry of raw) {
    if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) continue
    let id
    let text
    try {
      id = idOf(entry.id)
      text = textOf(entry.text)
    } catch {
      continue
    }
    const createdAt = finiteTime(entry.createdAt, 0)
    if (createdAt === 0 || notes.some((note) => note.id === id)) continue
    notes.push({ id, text, createdAt, source: sourceOf(entry.source) })
    if (notes.length >= MAX_NOTES) break
  }
  return notes
}

function normalizeStoredItem(raw) {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Stored idea is not an object')
  }
  const createdAt = finiteTime(raw.createdAt, 0)
  if (createdAt === 0) throw new Error('Stored idea has no valid createdAt')
  const updatedAt = finiteTime(raw.updatedAt, createdAt)
  const done = raw.done === true
  const completedAt = done ? finiteTime(raw.completedAt, updatedAt) : null
  return {
    id: idOf(raw.id),
    workspaceId: workspaceIdOf(raw.workspaceId),
    workspaceTitle: workspaceTitleOf(raw.workspaceTitle),
    workspacePath: workspacePathOf(raw.workspacePath),
    text: textOf(raw.text),
    done,
    createdAt,
    updatedAt,
    completedAt,
    reminder: reminderOf(raw.reminder),
    source: sourceOf(raw.source),
    chatSessionIds: chatSessionIdsOf(raw.chatSessionIds),
    notes: notesOf(raw.notes),
    order: Number.isFinite(raw.order) ? raw.order : null,
  }
}

/** Resolve the board file inside the same DSH home the Host process uses. */
export function resolveBoardFile(env = process.env) {
  const home = typeof env.DSH_HOME === 'string' && env.DSH_HOME.trim() !== '' ? env.DSH_HOME : join(homedir(), '.dsh')
  return join(home, 'state', 'dsh-idea-board', 'board.json')
}

/**
 * File-backed idea store. All methods are synchronous and mutations are
 * persisted before they become visible in memory, so a failed write cannot
 * leave the UI and the disk disagreeing.
 */
export class IdeaBoardStore {
  #file
  #now
  #newId
  #items = []
  #loaded = false
  recoveryBackup = null

  constructor(file, options = {}) {
    if (typeof file !== 'string' || file.length === 0) throw new TypeError('IdeaBoardStore needs a file path')
    this.#file = file
    this.#now = typeof options.now === 'function' ? options.now : Date.now
    this.#newId = typeof options.idFactory === 'function' ? options.idFactory : randomUUID
  }

  get file() {
    return this.#file
  }

  #load() {
    if (this.#loaded) return
    if (!existsSync(this.#file)) {
      this.#items = []
      this.#loaded = true
      return
    }
    const raw = readFileSync(this.#file, 'utf8')
    try {
      const parsed = JSON.parse(raw)
      if (parsed === null || typeof parsed !== 'object' || parsed.version !== BOARD_VERSION || !Array.isArray(parsed.items)) {
        throw new Error('Unrecognized board file shape')
      }
      const items = parsed.items.map(normalizeStoredItem)
      if (items.length > MAX_ITEMS) throw new Error('Board file contains too many ideas')
      if (new Set(items.map((item) => item.id)).size !== items.length) throw new Error('Board file contains duplicate ids')
      // Files written before manual ordering existed follow the old newest-first
      // rule. Give those rows stable ranks once on read; the next write persists them.
      if (items.some((item) => item.order === null)) {
        const ranked = items.slice().sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id))
        ranked.forEach((item, index) => { item.order = index })
      }
      this.#items = items
      this.#loaded = true
    } catch (error) {
      // Never overwrite unreadable data silently. Keep a timestamped byte-for-byte copy
      // for recovery, then start with an empty in-memory board.
      const backup = `${this.#file}.corrupt-${Date.now()}`
      copyFileSync(this.#file, backup)
      this.recoveryBackup = backup
      this.#items = []
      this.#loaded = true
    }
  }

  #write(items) {
    mkdirSync(dirname(this.#file), { recursive: true })
    const temp = `${this.#file}.${process.pid}.${Date.now()}.tmp`
    const body = `${JSON.stringify({ version: BOARD_VERSION, items }, null, 2)}\n`
    try {
      writeFileSync(temp, body, 'utf8')
      try {
        renameSync(temp, this.#file)
      } catch (error) {
        if (process.platform !== 'win32') throw error
        // Windows can refuse to replace an existing file held briefly by another reader.
        // Retry once after a short pause; never leave the temp file behind on failure.
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 15)
        renameSync(temp, this.#file)
      }
    } finally {
      try {
        if (existsSync(temp)) unlinkSync(temp)
      } catch {
        // Best-effort cleanup only; the original error is more useful.
      }
    }
  }

  #commit(items) {
    this.#write(items)
    this.#items = items
  }

  snapshot() {
    this.#load()
    return {
      version: BOARD_VERSION,
      items: this.#items
        .map(cloneItem)
        .sort(compareOrder),
    }
  }

  /**
   * Apply one validated board action and return the canonical snapshot.
   * The caller never supplies the authoritative clock or a new id.
   */
  apply(action) {
    this.#load()
    if (action === null || typeof action !== 'object' || Array.isArray(action)) {
      throw invalid('INVALID_ACTION', 'Action must be an object')
    }
    const now = Math.trunc(this.#now())
    const next = this.#items.map(cloneItem)

    switch (action.type) {
      case 'add': {
        if (next.length >= MAX_ITEMS) {
          throw new IdeaBoardError('BOARD_FULL', `The board is limited to ${MAX_ITEMS} ideas`, 409)
        }
        const text = textOf(action.text)
        const workspaceId = workspaceIdOf(action.workspaceId)
        const workspaceTitle = workspaceTitleOf(action.workspaceTitle)
        const workspacePath = workspacePathOf(action.workspacePath)
        let id = this.#newId()
        if (typeof id !== 'string' || !ID_PATTERN.test(id) || id.length > MAX_ID_LENGTH) {
          throw new Error('IdeaBoardStore idFactory returned an invalid id')
        }
        while (next.some((item) => item.id === id)) id = this.#newId()
        next.push({
          id,
          workspaceId,
          workspaceTitle,
          workspacePath,
          text,
          done: false,
          createdAt: now,
          updatedAt: now,
          completedAt: null,
          reminder: null,
          source: sourceOf(action.source),
          chatSessionIds: [],
          notes: [],
          order: nextOrder(next),
        })
        this.#commit(next)
        return this.snapshot()
      }

      case 'setDone': {
        const id = idOf(action.id)
        const item = next.find((entry) => entry.id === id)
        if (!item) throw new IdeaBoardError('NOT_FOUND', 'Idea not found', 404)
        const done = action.done === true
        if (item.done !== done) {
          item.done = done
          item.updatedAt = now
          item.completedAt = done ? now : null
          this.#commit(next)
        }
        return this.snapshot()
      }

      case 'edit': {
        const id = idOf(action.id)
        const item = next.find((entry) => entry.id === id)
        if (!item) throw new IdeaBoardError('NOT_FOUND', 'Idea not found', 404)
        const text = textOf(action.text)
        if (item.text !== text) {
          item.text = text
          item.updatedAt = now
          this.#commit(next)
        }
        return this.snapshot()
      }

      case 'linkChat': {
        const id = idOf(action.id)
        const item = next.find((entry) => entry.id === id)
        if (!item) throw new IdeaBoardError('NOT_FOUND', 'Idea not found', 404)
        const sessionId = typeof action.sessionId === 'string' ? action.sessionId.trim() : ''
        if (sessionId.length === 0 || sessionId.length > 512) throw invalid('INVALID_SESSION', 'sessionId is required')
        if (!item.chatSessionIds.includes(sessionId)) {
          if (item.chatSessionIds.length >= 100) throw invalid('CHAT_LINKS_FULL', 'This idea has too many linked chats')
          item.chatSessionIds.push(sessionId)
          item.updatedAt = now
          this.#commit(next)
        }
        return this.snapshot()
      }

      case 'addNote': {
        const id = idOf(action.id)
        const item = next.find((entry) => entry.id === id)
        if (!item) throw new IdeaBoardError('NOT_FOUND', 'Idea not found', 404)
        if (item.notes.length >= MAX_NOTES) {
          throw new IdeaBoardError('NOTES_FULL', `An idea can keep at most ${MAX_NOTES} notes`, 409)
        }
        const text = textOf(action.text)
        let noteId = this.#newId()
        if (typeof noteId !== 'string' || !ID_PATTERN.test(noteId) || noteId.length > MAX_ID_LENGTH) {
          throw new Error('IdeaBoardStore idFactory returned an invalid id')
        }
        while (item.notes.some((note) => note.id === noteId)) noteId = this.#newId()
        item.notes.push({ id: noteId, text, createdAt: now, source: sourceOf(action.source) })
        item.updatedAt = now
        this.#commit(next)
        return this.snapshot()
      }

      case 'removeNote': {
        const id = idOf(action.id)
        const item = next.find((entry) => entry.id === id)
        if (!item) throw new IdeaBoardError('NOT_FOUND', 'Idea not found', 404)
        const noteId = idOf(action.noteId)
        const index = item.notes.findIndex((note) => note.id === noteId)
        if (index === -1) throw new IdeaBoardError('NOT_FOUND', 'Note not found', 404)
        item.notes.splice(index, 1)
        item.updatedAt = now
        this.#commit(next)
        return this.snapshot()
      }

      case 'remove': {
        const id = idOf(action.id)
        const index = next.findIndex((entry) => entry.id === id)
        if (index === -1) throw new IdeaBoardError('NOT_FOUND', 'Idea not found', 404)
        next.splice(index, 1)
        this.#commit(next)
        return this.snapshot()
      }

      case 'restore': {
        const raw = action.item
        if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
          throw invalid('INVALID_ACTION', 'restore.item must be an object')
        }
        let item
        try {
          item = normalizeStoredItem(raw)
        } catch {
          throw invalid('INVALID_ACTION', 'restore.item is not a valid idea')
        }
        if (next.some((entry) => entry.id === item.id)) return this.snapshot()
        if (next.length >= MAX_ITEMS) {
          throw new IdeaBoardError('BOARD_FULL', `The board is limited to ${MAX_ITEMS} ideas`, 409)
        }
        if (!Number.isFinite(item.order)) item.order = nextOrder(next)
        next.push({ ...item, reminder: null, updatedAt: now })
        this.#commit(next)
        return this.snapshot()
      }

      case 'clearDone': {
        const workspaceId = action.workspaceId === undefined ? null : workspaceIdOf(action.workspaceId)
        const remaining = next.filter((item) => !(item.done === true && (workspaceId === null || item.workspaceId === workspaceId)))
        if (remaining.length !== next.length) this.#commit(remaining)
        return this.snapshot()
      }

      case 'setReminder': {
        const id = idOf(action.id)
        const item = next.find((entry) => entry.id === id)
        if (!item) throw new IdeaBoardError('NOT_FOUND', 'Idea not found', 404)
        let reminder = null
        if (action.reminder !== null && action.reminder !== undefined) {
          reminder = reminderOf(action.reminder)
          if (reminder === null) throw invalid('INVALID_REMINDER', 'reminder is not valid')
        }
        const previous = item.reminder ? JSON.stringify(item.reminder) : 'null'
        if (JSON.stringify(reminder) !== previous) {
          item.reminder = reminder
          item.updatedAt = now
          this.#commit(next)
        }
        return this.snapshot()
      }

      case 'reorder': {
        const workspaceId = workspaceIdOf(action.workspaceId)
        if (!Array.isArray(action.ids)) throw invalid('INVALID_ORDER', 'ids must be an array')
        const ids = action.ids.map(idOf)
        if (new Set(ids).size !== ids.length) throw invalid('INVALID_ORDER', 'ids must not contain duplicates')
        const pending = next
          .filter((entry) => entry.workspaceId === workspaceId && !entry.done)
          .sort(compareOrder)
        if (pending.length !== ids.length || pending.some((entry) => !ids.includes(entry.id))) {
          throw invalid('INVALID_ORDER', 'ids must list every open idea in this workspace exactly once')
        }
        const slots = pending.map((entry) => entry.order).sort((a, b) => a - b)
        let changed = false
        ids.forEach((id, index) => {
          const entry = pending.find((candidate) => candidate.id === id)
          if (entry.order !== slots[index]) {
            entry.order = slots[index]
            changed = true
          }
        })
        if (changed) this.#commit(next)
        return this.snapshot()
      }

      case 'move': {
        const id = idOf(action.id)
        const item = next.find((entry) => entry.id === id)
        if (!item) throw new IdeaBoardError('NOT_FOUND', 'Idea not found', 404)
        if (item.done) throw new IdeaBoardError('IDEA_DONE', 'Completed ideas cannot be moved', 409)
        const workspaceId = workspaceIdOf(action.workspaceId)
        if (workspaceId === item.workspaceId) throw invalid('INVALID_MOVE', 'Idea already belongs to this workspace')
        let order
        if (action.order === undefined || action.order === null) {
          order = nextOrder(next)
        } else {
          if (!Number.isFinite(action.order)) throw invalid('INVALID_ORDER', 'order must be a finite number')
          order = action.order
        }
        item.workspaceId = workspaceId
        item.workspaceTitle = workspaceTitleOf(action.workspaceTitle)
        item.workspacePath = workspacePathOf(action.workspacePath)
        item.order = order
        item.updatedAt = now
        this.#commit(next)
        return this.snapshot()
      }

      default:
        throw invalid('INVALID_ACTION', 'Unknown action type')
    }
  }
}
