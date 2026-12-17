import { IdeaBoardStore, resolveBoardFile } from './lib/store.js'
import { BOARD_ROUTE, createBoardHandler } from './lib/http.js'

export const inject = ['webServer']

/**
 * Host half of the idea board: expose the authenticated board route and own
 * the on-disk store. All UI rendering lives in client.js.
 */
export function apply(ctx) {
  const store = new IdeaBoardStore(resolveBoardFile())
  const handler = createBoardHandler(store, {
    log: (error) => console.error('[dsh-idea-board]', error),
  })
  ctx.effect(
    () => ctx.webServer.register({ kind: 'exact', path: BOARD_ROUTE, handler }),
    'dsh-idea-board: authenticated board route',
  )
}
