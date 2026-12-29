import { IdeaBoardError } from './store.js'

const TITLE_LIMIT = 120
const MAX_SESSION_ID_LENGTH = 512

function excerpt(text, max) {
  const flat = String(text).replace(/\s+/g, ' ').trim()
  if (flat.length <= max) return flat
  return `${flat.slice(0, Math.max(0, max - 1))}…`
}

function reminderTitle(item) {
  return excerpt(`定时发送 · ${item.text}`, TITLE_LIMIT)
}

function reminderPrompt(item, workspace) {
  const title = workspace && typeof workspace.title === 'string' ? workspace.title.trim() : ''
  const project = title || item.workspaceTitle || item.workspacePath || '项目'
  return [
    '⏰ 定时发送的灵感待办',
    '',
    '这条灵感待办已按计划发送到本会话，请帮我处理：',
    '',
    item.text,
    '',
    `（来自项目「${project}」）`,
  ].join('\n')
}

function scheduleInputError(error) {
  if (error && typeof error === 'object' && error.name === 'ScheduleInputError') {
    return new IdeaBoardError('SCHEDULE_INPUT_INVALID', error.message || 'The scheduled send settings are not valid', 400)
  }
  return null
}

/**
 * Bridges idea-board items to the Host `schedule` service. Every timed delivery
 * runs through DSH's own scheduler; the board only remembers which task belongs
 * to which idea so the UI can show and edit it.
 */
export function createReminderManager(options = {}) {
  const store = options.store
  const log = typeof options.log === 'function' ? options.log : () => {}
  const now = typeof options.now === 'function' ? options.now : Date.now
  const getSchedule = typeof options.getSchedule === 'function' ? options.getSchedule : () => undefined
  const getWorkspaceRegistry = typeof options.getWorkspaceRegistry === 'function' ? options.getWorkspaceRegistry : () => undefined
  const getSessionQuery = typeof options.getSessionQuery === 'function' ? options.getSessionQuery : () => undefined

  function scheduleService() {
    const schedule = getSchedule()
    if (schedule && typeof schedule.create === 'function' && typeof schedule.edit === 'function' && typeof schedule.view === 'function') return schedule
    return null
  }

  function registryService() {
    const registry = getWorkspaceRegistry()
    if (registry && typeof registry.get === 'function') return registry
    return null
  }

  function available() {
    return Boolean(scheduleService() && registryService())
  }

  function workspaceFor(item) {
    const registry = registryService()
    if (!registry) return undefined
    try {
      return registry.get(item.workspaceId)
    } catch (error) {
      log(error)
      return undefined
    }
  }

  async function viewSchedule(schedule, id) {
    try {
      return await schedule.view({ id })
    } catch (error) {
      log(error)
      return null
    }
  }

  async function deleteSchedule(id) {
    const schedule = scheduleService()
    if (!schedule) throw new IdeaBoardError('SCHEDULE_UNAVAILABLE', 'Scheduled sending is not available in this Host', 503)
    let result
    try {
      result = await schedule.edit({ id, action: 'delete' })
    } catch (error) {
      log(error)
      throw scheduleInputError(error) || new IdeaBoardError('SCHEDULE_FAILED', 'The schedule service could not complete this request', 502)
    }
    if (result && result.code === 'schedule_conflict') {
      throw new IdeaBoardError('SCHEDULE_CONFLICT', 'The scheduled send changed elsewhere. Refresh and try again.', 409)
    }
    if (result && (result.deleted === true || result.code === 'schedule_not_found')) return true
    throw new IdeaBoardError('SCHEDULE_FAILED', 'The schedule service could not complete this request', 502)
  }

  async function decorate(snapshot) {
    const items = snapshot.items.map((item) => ({
      ...item,
      reminder: item.reminder ? { ...item.reminder } : null,
    }))
    const schedule = scheduleService()
    for (const item of items) {
      if (!item.reminder) continue
      if (!schedule) {
        item.reminder.state = 'unknown'
        continue
      }
      let entry
      try {
        entry = await schedule.view({ id: item.reminder.scheduleId })
      } catch (error) {
        log(error)
        item.reminder.state = 'unknown'
        continue
      }
      if (entry && typeof entry === 'object' && entry.code === 'schedule_not_found') {
        item.reminder.state = 'missing'
        continue
      }
      if (entry && typeof entry === 'object' && typeof entry.status === 'string') {
        item.reminder.state = entry.status
        if (typeof entry.scheduledAt === 'string' && Number.isFinite(Date.parse(entry.scheduledAt))) {
          item.reminder.at = entry.scheduledAt
        }
        if (entry.lastDelivery && typeof entry.lastDelivery === 'object') {
          item.reminder.lastDelivery = {
            deliveredAt: typeof entry.lastDelivery.deliveredAt === 'string' ? entry.lastDelivery.deliveredAt : null,
            targetSessionId: typeof entry.lastDelivery.targetSessionId === 'string' ? entry.lastDelivery.targetSessionId : null,
          }
          if (entry.status === 'ended') item.reminder.state = 'sent'
        }
      } else {
        item.reminder.state = 'unknown'
      }
    }
    return { ...snapshot, items, scheduleAvailable: available() }
  }

  async function sessionTitleOf(sessionId, fallback) {
    const sessionQuery = getSessionQuery()
    if (sessionQuery && typeof sessionQuery.readTitleSnapshots === 'function') {
      try {
        const results = await sessionQuery.readTitleSnapshots([sessionId])
        if (Array.isArray(results)) {
          for (const result of results) {
            if (result && result.status === 'fulfilled' && result.value && result.value.title && typeof result.value.title.title === 'string') {
              const id = result.sessionId || (result.value.session && result.value.session.id)
              if (id && id !== sessionId) continue
              return result.value.title.title.slice(0, 256)
            }
          }
        }
      } catch (error) {
        log(error)
      }
    }
    return typeof fallback === 'string' ? fallback.slice(0, 256) : ''
  }

  async function scheduleIdea(action) {
    const schedule = scheduleService()
    if (!schedule || !registryService()) {
      throw new IdeaBoardError('SCHEDULE_UNAVAILABLE', 'Scheduled sending is not available in this Host', 503)
    }
    const snapshot = store.snapshot()
    const item = typeof action.id === 'string' ? snapshot.items.find((entry) => entry.id === action.id) : undefined
    if (!item) throw new IdeaBoardError('NOT_FOUND', 'Idea not found', 404)
    if (item.done) throw new IdeaBoardError('IDEA_DONE', 'Completed ideas cannot be scheduled', 409)

    const atMs = typeof action.at === 'string' ? Date.parse(action.at) : NaN
    if (!Number.isFinite(atMs) || atMs <= now()) {
      throw new IdeaBoardError('INVALID_TIME', 'Choose a send time in the future', 400)
    }
    const at = new Date(atMs).toISOString()
    const workspace = workspaceFor(item)
    if (!workspace) throw new IdeaBoardError('WORKSPACE_NOT_FOUND', 'The idea project was not found', 404)

    const targetKind = action.targetKind === 'session' ? 'session' : action.targetKind === 'new' ? 'new' : null
    if (targetKind === null) throw new IdeaBoardError('INVALID_TARGET', 'Choose a session to send to', 400)

    let sessionId = ''
    let sessionTitle = ''
    let target
    if (targetKind === 'session') {
      sessionId = typeof action.sessionId === 'string' ? action.sessionId.trim() : ''
      if (sessionId.length === 0 || sessionId.length > MAX_SESSION_ID_LENGTH) {
        throw new IdeaBoardError('INVALID_TARGET', 'Choose a session to send to', 400)
      }
      const ids = Array.isArray(workspace.sessionIds) ? workspace.sessionIds : []
      if (!ids.includes(sessionId)) {
        throw new IdeaBoardError('INVALID_TARGET', 'That session does not belong to the idea project', 400)
      }
      target = { kind: 'session', sessionId }
      sessionTitle = await sessionTitleOf(sessionId, action.sessionTitle)
    } else {
      // Since DSH 0.4.0 a new-session target joins a workspace by id. Its
      // directory is derived from the workspace's default environment; a
      // `cwd` instead describes a session that belongs to no workspace.
      target = { kind: 'new_once', create: { workspaceId: workspace.id } }
    }

    const title = reminderTitle(item)
    const prompt = reminderPrompt(item, workspace)
    const timing = { kind: 'at', at }
    const existing = item.reminder && typeof item.reminder.scheduleId === 'string' ? item.reminder : null
    let entry = null

    if (existing) {
      try {
        const result = await schedule.edit({
          id: existing.scheduleId,
          action: 'update',
          patch: { title, prompt, timing, target },
        })
        if (result && typeof result.status === 'string') entry = result
        else if (result && result.code === 'schedule_conflict') {
          throw new IdeaBoardError('SCHEDULE_CONFLICT', 'The scheduled send changed elsewhere. Refresh and try again.', 409)
        } else if (result && result.code !== 'schedule_not_found') {
          throw new IdeaBoardError('SCHEDULE_FAILED', 'The schedule service could not complete this request', 502)
        }
      } catch (error) {
        if (error instanceof IdeaBoardError) throw error
        log(error)
        const mapped = scheduleInputError(error)
        if (mapped) throw mapped
        throw new IdeaBoardError('SCHEDULE_FAILED', 'The schedule service could not complete this request', 502)
      }
    }

    if (!entry) {
      try {
        entry = await schedule.create({ title, prompt, timing, target })
      } catch (error) {
        log(error)
        throw scheduleInputError(error) || new IdeaBoardError('SCHEDULE_FAILED', 'The schedule service could not complete this request', 502)
      }
    }

    const reminder = {
      scheduleId: entry.id,
      at: typeof entry.scheduledAt === 'string' ? entry.scheduledAt : at,
      targetKind,
      sessionId,
      sessionTitle,
    }
    let next
    try {
      next = store.apply({ type: 'setReminder', id: item.id, reminder })
    } catch (error) {
      // The schedule exists but could not be recorded on the idea. Drop it so it
      // cannot fire without any visible owner.
      try {
        await schedule.edit({ id: entry.id, action: 'delete' })
      } catch (cleanupError) {
        log(cleanupError)
      }
      throw error
    }
    return decorate(next)
  }

  async function unscheduleIdea(action) {
    const snapshot = store.snapshot()
    const item = typeof action.id === 'string' ? snapshot.items.find((entry) => entry.id === action.id) : undefined
    if (!item) throw new IdeaBoardError('NOT_FOUND', 'Idea not found', 404)
    if (item.reminder) {
      await deleteSchedule(item.reminder.scheduleId)
      const next = store.apply({ type: 'setReminder', id: item.id, reminder: null })
      return decorate(next)
    }
    return decorate(snapshot)
  }

  async function afterMutation(action, beforeSnapshot, nextSnapshot) {
    let current = nextSnapshot
    const beforeItem = typeof action.id === 'string' ? beforeSnapshot.items.find((item) => item.id === action.id) : null

    if (action.type === 'setDone' && action.done === true && beforeItem && beforeItem.reminder) {
      try {
        await deleteSchedule(beforeItem.reminder.scheduleId)
        current = store.apply({ type: 'setReminder', id: beforeItem.id, reminder: null })
      } catch (error) {
        log(error)
      }
    } else if (action.type === 'remove' && beforeItem && beforeItem.reminder) {
      try {
        await deleteSchedule(beforeItem.reminder.scheduleId)
      } catch (error) {
        log(error)
      }
    } else if (action.type === 'edit' && beforeItem && beforeItem.reminder) {
      const afterItem = current.items.find((item) => item.id === beforeItem.id)
      if (afterItem && afterItem.text !== beforeItem.text) {
        const schedule = scheduleService()
        if (schedule) {
          try {
            const result = await schedule.edit({
              id: beforeItem.reminder.scheduleId,
              action: 'update',
              patch: { title: reminderTitle(afterItem), prompt: reminderPrompt(afterItem, workspaceFor(afterItem)) },
            })
            if (result && result.code === 'schedule_not_found') {
              current = store.apply({ type: 'setReminder', id: afterItem.id, reminder: null })
            }
          } catch (error) {
            log(error)
          }
        }
      }
    }

    return decorate(current)
  }

  async function assertMoveAllowed(action) {
    if (typeof action.id !== 'string' || typeof action.workspaceId !== 'string') return
    const snapshot = store.snapshot()
    const item = snapshot.items.find((entry) => entry.id === action.id)
    if (!item || !item.reminder || action.workspaceId.trim() === item.workspaceId) return
    const schedule = scheduleService()
    let state = 'unknown'
    if (schedule) {
      try {
        const entry = await schedule.view({ id: item.reminder.scheduleId })
        if (entry && entry.code === 'schedule_not_found') return
        if (entry && typeof entry.status === 'string') state = entry.status
      } catch (error) {
        log(error)
      }
    }
    if (state === 'active' || state === 'paused' || state === 'unknown') {
      throw new IdeaBoardError('REMINDER_ACTIVE', 'Cancel the scheduled send before moving this idea to another project', 409)
    }
  }

  async function dispatch(action) {
    if (action === null || typeof action !== 'object' || Array.isArray(action)) return store.apply(action)
    if (action.type === 'scheduleIdea') return scheduleIdea(action)
    if (action.type === 'unscheduleIdea') return unscheduleIdea(action)
    if (action.type === 'setReminder') throw new IdeaBoardError('INVALID_ACTION', 'Unknown action type', 400)
    if (action.type === 'move') await assertMoveAllowed(action)
    const beforeSnapshot = store.snapshot()
    const nextSnapshot = store.apply(action)
    return afterMutation(action, beforeSnapshot, nextSnapshot)
  }

  async function listSessions(workspaceId) {
    if (typeof workspaceId !== 'string' || workspaceId.trim().length === 0 || workspaceId.length > 512) {
      throw new IdeaBoardError('INVALID_WORKSPACE', 'workspaceId is required', 400)
    }
    const registry = registryService()
    if (!registry) throw new IdeaBoardError('SCHEDULE_UNAVAILABLE', 'Sessions are not available in this Host', 503)
    const workspace = registry.get(workspaceId.trim())
    if (!workspace) throw new IdeaBoardError('WORKSPACE_NOT_FOUND', 'The idea project was not found', 404)

    const ids = Array.isArray(workspace.sessionIds) ? workspace.sessionIds.filter((id) => typeof id === 'string') : []
    let headers = []
    try {
      headers = typeof workspace.getSessionHeaders === 'function' ? await workspace.getSessionHeaders() : []
    } catch (error) {
      log(error)
    }
    const headerById = new Map((Array.isArray(headers) ? headers : []).map((header) => [header.id, header]))
    const eligibleIds = ids.filter((id) => {
      const header = headerById.get(id)
      if (!header) return true
      if ((header.delegationDepth ?? 0) > 0) return false
      if (header.origin === 'subagent') return false
      return true
    })

    const titles = new Map()
    const sessionQuery = getSessionQuery()
    if (sessionQuery && typeof sessionQuery.readTitleSnapshots === 'function' && eligibleIds.length > 0) {
      try {
        const results = await sessionQuery.readTitleSnapshots(eligibleIds)
        if (Array.isArray(results)) {
          for (const result of results) {
            if (result && result.status === 'fulfilled' && result.value && result.value.title && typeof result.value.title.title === 'string') {
              const id = result.sessionId || (result.value.session && result.value.session.id)
              if (typeof id === 'string') titles.set(id, result.value.title.title.slice(0, 256))
            }
          }
        }
      } catch (error) {
        log(error)
      }
    }

    return eligibleIds.map((id) => ({ sessionId: id, title: titles.get(id) || '' }))
  }

  return { available, decorate, dispatch, listSessions }
}
