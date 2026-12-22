import { IdeaBoardStore, resolveBoardFile } from './lib/store.js'
import { BOARD_ROUTE, SESSIONS_ROUTE, createBoardHandler, createSessionsHandler } from './lib/http.js'
import { createReminderManager } from './lib/reminders.js'

export const inject = ['webServer']

function lookup(ctx, name) {
  try {
    if (typeof ctx.get === 'function') return ctx.get(name)
    return ctx[name]
  } catch {
    return undefined
  }
}

/**
 * Host half of the idea board: expose the authenticated board route and own
 * the on-disk store. All UI rendering lives in client.js. Timed reminders are
 * owned by the Host schedule service when it is available.
 */
export function apply(ctx) {
  const store = new IdeaBoardStore(resolveBoardFile())
  const log = (error) => console.error('[dsh-idea-board]', error)
  const reminders = createReminderManager({
    store,
    log,
    getSchedule: () => lookup(ctx, 'schedule'),
    getWorkspaceRegistry: () => lookup(ctx, 'workspaceRegistry'),
    getSessionQuery: () => lookup(ctx, 'sessionQuery'),
  })
  const handler = createBoardHandler(store, { log, reminders })
  const sessionsHandler = createSessionsHandler(reminders, { log })
  ctx.effect(
    () => ctx.webServer.register({ kind: 'exact', path: BOARD_ROUTE, handler }),
    'dsh-idea-board: authenticated board route',
  )
  ctx.effect(
    () => ctx.webServer.register({ kind: 'exact', path: SESSIONS_ROUTE, handler: sessionsHandler }),
    'dsh-idea-board: reminder session list route',
  )
}
