import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import vm from 'node:vm'

const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')

// Pull the dependency-free search helpers out of the client module so their
// ranking and normalization can be tested without a browser or React runtime.
const searchHelpers = (() => {
  const start = source.indexOf('    function normalizeSearchText')
  const end = source.indexOf('    function hasSelectedText')
  assert.ok(start > 0 && end > start, 'search helpers are present in client.js')
  return vm.runInNewContext(
    source.slice(start, end) + '; ({ normalizeSearchText, filterProjectChoices })',
    {},
    { filename: 'client.search-helpers.js' },
  )
})()

const workspaceHelpers = (() => {
  const start = source.indexOf('    function workspaceForSession(')
  const end = source.indexOf('    function projectDisplayName')
  assert.ok(start > 0 && end > start, 'workspace helpers are present in client.js')
  return vm.runInNewContext(
    source.slice(start, end) + '; ({ workspaceForSession, workspaceForSessionLineage })',
    {},
    { filename: 'client.workspace-helpers.js' },
  )
})()

const chatTitleHelpers = (() => {
  const start = source.indexOf('    const CHAT_TITLE_SUMMARY_LIMIT')
  const end = source.indexOf('    async function openSidechatWithIdea')
  assert.ok(start > 0 && end > start, 'side-chat title helpers are present in client.js')
  return vm.runInNewContext(
    source.slice(start, end) + '; ({ chatTitleSummary })',
    {},
    { filename: 'client.chat-title-helpers.js' },
  )
})()

function loadClient() {
  let definition
  const sandbox = {
    window: { __ModuleLoader__: { load(value) { definition = value } } },
    navigator: {},
    fetch: async () => { throw new Error('fetch should not run in this smoke test') },
    setTimeout,
    clearTimeout,
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
  }
  vm.runInNewContext(source, sandbox, { filename: 'client.js' })
  assert.ok(definition, 'module definition is captured')
  let React
  const react = {
    createElement: () => null,
    Fragment: 'Fragment',
    useEffect() {},
    useId: () => ':r0:',
    useMemo: (fn) => fn(),
    useRef: (value) => ({ current: value }),
    useState: (value) => [value, () => {}],
    useSyncExternalStore: () => undefined,
  }
  const plugin = definition.factory((name) => {
    assert.equal(name, 'react')
    return react
  })
  const registrations = { dictionaries: null, tabs: [], slots: [] }
  const ctx = {
    effect(fn) {
      const dispose = fn()
      assert.equal(typeof dispose, 'function')
      return dispose
    },
    locale: {
      register(ns, dictionaries) { registrations.dictionaries = { ns, ...dictionaries }; return () => {} },
      bind() { return () => '' },
    },
    sidebarRight: { openTab() {} },
    sidebarRightTabs: { register(value) { registrations.tabs.push(value); return () => {} } },
    slots: {
      inject(name, fn) { assert.ok(name); return fn() },
      register(descriptor, component) {
        registrations.slots.push({ ...descriptor, component })
        return () => {}
      },
    },
  }
  return { definition, plugin, registrations, react, ctx }
}

test('client loads and registers the header button and right-sidebar board tab', () => {
  const { definition, plugin, registrations, ctx } = loadClient()
  assert.equal(definition.id, 'dsh-idea-board')
  assert.deepEqual(Array.from(plugin.inject), ['slots', 'sidebarRight', 'sidebarRightTabs', 'locale'])
  plugin.apply(ctx)
  assert.deepEqual(registrations.tabs.map((tab) => [tab.id, tab.kind]),
    [['dsh-idea-board.main', 'idea-board']])
  assert.equal(registrations.tabs[0].guide[0].id, 'idea-board')
  assert.deepEqual(registrations.slots.map((slot) => [slot.name, slot.id ?? slot.key]),
    [['sidebar.right.pane.tab', 'dsh-idea-board.main'], ['conversation.session.header.utilities', 'dsh-idea-board.entry'], ['conversation.chat.selection-actions', 'dsh-idea-board.selection']])
  assert.ok(registrations.slots.every((slot) => typeof slot.component === 'function'))
})

test('both client dictionaries are complete and keep formatting placeholders aligned', () => {
  const { plugin, registrations, ctx } = loadClient()
  plugin.apply(ctx)
  const { ns, zh, en } = registrations.dictionaries
  assert.equal(ns, 'dsh-idea-board')
  assert.deepEqual(Object.keys(zh).sort(), Object.keys(en).sort())
  for (const key of Object.keys(zh)) {
    assert.equal(typeof zh[key], 'string', `${key} zh`)
    assert.equal(typeof en[key], 'string', `${key} en`)
    assert.ok(zh[key].length > 0, `${key} zh is not empty`)
    assert.ok(en[key].length > 0, `${key} en is not empty`)
    const placeholders = (value) => (value.match(/\{[a-zA-Z]+\}/g) || []).sort()
    assert.deepEqual(placeholders(en[key]), placeholders(zh[key]), `${key} placeholders`)
  }
  for (const key of [
    'item.copy', 'item.copyWithShortcut', 'item.copied', 'item.copySuccess', 'item.copyFailed',
    'capture.targetAria', 'capture.ariaFor', 'capture.searchPlaceholder', 'capture.searchAria',
    'capture.clearSearch', 'capture.noMatches', 'capture.matchCount', 'capture.projectListAria',
    'group.addTitle', 'group.closeTitle', 'group.quickPlaceholder', 'group.quickHint',
  ]) {
    assert.ok(key in zh, `new translation key ${key}`)
  }
  assert.equal('capture.aria' in zh, false)
  assert.equal(zh['capture.ariaFor'].includes('{project}'), true)
  assert.equal(zh['item.copyWithShortcut'].includes('{shortcut}'), true)
  for (const key of ['group.addTitle', 'group.closeTitle', 'group.quickPlaceholder']) {
    assert.equal(zh[key].includes('{project}'), true, `${key} includes the project`)
  }
  for (const [key, value] of Object.entries(zh)) {
    if (key.startsWith('reminder.')) assert.equal(value.includes('提醒'), false, `${key} uses the 定时发送 wording`)
  }
  assert.equal(zh['reminder.action'], '定时发送')
  assert.equal(zh['reminder.title'], '定时发送')
  assert.equal(zh['reminder.submit'], '定时发送')
})

test('project search matches name or path, ignores case and width, and ranks name matches first', () => {
  const { normalizeSearchText, filterProjectChoices } = searchHelpers
  const choices = [
    { id: 'shader', name: 'Shader Studio', path: 'I:\\3-DSH\\Shader' },
    { id: 'docs', name: '文档', path: 'I:\\3-DSH\\Docs\\shader-notes' },
    { id: 'full', name: 'ＡＢＣ研究', path: 'C:\\ABC' },
  ]
  assert.equal(filterProjectChoices(choices, ''), choices)
  assert.equal(filterProjectChoices(choices, '   '), choices)
  assert.equal(normalizeSearchText('  ＡＢＣ  '), 'abc')
  assert.equal(normalizeSearchText('I:\\Work\\Notes'), 'i:/work/notes')
  const ids = (query) => Array.from(filterProjectChoices(choices, query), (choice) => choice.id)
  assert.deepEqual(ids('shader'), ['shader', 'docs'])
  assert.deepEqual(ids('SHADER studio'), ['shader'])
  assert.deepEqual(ids('shader-notes'), ['docs'])
  assert.deepEqual(ids('i:/3-dsh/docs'), ['docs'])
  assert.deepEqual(ids('abc'), ['full'])
  assert.deepEqual(ids('missing'), [])
})

test('idea cards expose a keyboard copy shortcut without stealing native selections or controls', () => {
  const expectSource = (fragment) => assert.ok(source.includes(fragment), `client.js should include ${fragment}`)
  expectSource("tabIndex: 0, 'aria-keyshortcuts': 'Control+C Meta+C', onKeyDown: onItemKeyDown")
  expectSource('if (event.defaultPrevented) return')
  expectSource("event.key === 'Enter' || event.key === 'F2'")
  expectSource("event.key === 'ArrowUp' || event.key === 'ArrowDown'")
  expectSource("onMoveByOffset(item, event.key === 'ArrowUp' ? -1 : 1)")
  expectSource('if (event.altKey || event.shiftKey) return')
  expectSource('if (!event.ctrlKey && !event.metaKey) return')
  expectSource("if (String(event.key).toLowerCase() !== 'c') return")
  expectSource("target.closest('textarea,input,button')")
  expectSource('if (hasSelectedText()) return')
  expectSource("fill(t('item.copyWithShortcut'), { shortcut: COPY_SHORTCUT })")
})

test('idea cards collapse long text, enter edit from the text, and expose drag handles', () => {
  const expectSource = (fragment) => assert.ok(source.includes(fragment), `client.js should include ${fragment}`)
  expectSource('const [expanded, setExpanded] = useState(false)')
  expectSource('const [overflowing, setOverflowing] = useState(false)')
  expectSource('textRef.current.scrollHeight > textRef.current.clientHeight + 1')
  expectSource("className: cx('dib-item-text', 'is-editable', !expanded && 'is-collapsed')")
  expectSource("title: t('item.clickToEdit'), onDoubleClick: onTextDoubleClick")
  expectSource("t(expanded ? 'item.collapse' : 'item.expand')")
  expectSource("name: 'grip'")
  expectSource('draggable: !dragBlocked && !saving')
  expectSource('onDragStart: (event) => onDragStart(event, item)')
  assert.match(source, /\.dib-item-text\.is-collapsed\{display:-webkit-box;-webkit-line-clamp:2/)
  assert.equal(source.includes('ref: editButtonRef'), false)
  assert.equal(source.includes("name: 'pencil', size: 14"), false)
})

test('project reorder and cross-project move wire drag handlers with undo', () => {
  const expectSource = (fragment) => assert.ok(source.includes(fragment), `client.js should include ${fragment}`)
  for (const name of ['applyReorder', 'moveByOffset', 'beginDrag', 'dragOverCard', 'dragOverList', 'dropOnProject', 'dragOverGroup', 'dropOnGroup', 'undoLastAction']) {
    expectSource('function ' + name)
  }
  expectSource("type: 'reorder', workspaceId: targetWorkspaceId, ids: nextIds")
  expectSource("type: 'move', id: dragged.id, workspaceId: destination.workspaceId")
  expectSource('dragBlocked: reminderBlocksMove(item)')
  expectSource("setUndoEntry({ kind: 'reorder', workspaceId: targetWorkspaceId, ids: previousIds })")
  expectSource("setUndoEntry({ kind: 'move', item: dragged, from, toName: destinationName })")
  expectSource('onDragOver: dragOverList, onDrop: dropOnProject')
  expectSource('onDragOver: (event) => dragOverGroup(event, group.workspaceId)')
  expectSource('onDrop: (event) => dropOnGroup(event, group.workspaceId)')
  expectSource("t('undo.reorderMessage')")
  expectSource("t('undo.moveMessage')")
})

test('Global view wires a searchable project picker and per-project quick capture', () => {
  const expectSource = (fragment) => assert.ok(source.includes(fragment), `client.js should include ${fragment}`)
  expectSource('function ProjectPicker({ choices, value, currentId, label, disabled, t, onSelect })')
  expectSource("role: 'combobox'")
  expectSource("role: 'listbox'")
  expectSource('filterProjectChoices(choices, query)')
  expectSource('onKeyDown: onSearchKeyDown')
  expectSource("view === 'global' ? h(ProjectPicker, {")
  expectSource('const quickOpen = quickTargetId === group.workspaceId')
  expectSource('onClick: () => addQuickIdea(group.workspaceId)')
  expectSource('onKeyDown: (event) => onQuickKeyDown(event, group.workspaceId)')
})

test('session selections capture source provenance and open an optional side chat', () => {
  const expectSource = (fragment) => assert.ok(source.includes(fragment), `client.js should include ${fragment}`)
  expectSource("name: 'conversation.chat.selection-actions', id: 'dsh-idea-board.selection', order: 110, locale: NS")
  // `remote` itself must be in the injected scope, not only `remote:sidechat`:
  // Cordis refuses `scope.remote` unless the scope declares the base service.
  expectSource("ctx.inject(['remote', 'remote:sidechat', 'sessions', 'conversation', 'sidebarRight'], (scope) => {")
  expectSource('const sidechat = useSyncExternalStore(sidechatBridge.subscribe, sidechatBridge.getSnapshot, sidechatBridge.getSnapshot)')
  expectSource("onChat: sidechat ? chatWithIdea : undefined, chatBusy: chatBusyId === item.id")
  assert.equal(source.includes("onTextClick"), false, 'single-click editing is gone')
  expectSource('onPointerDown: (event) => event.preventDefault()')
  expectSource('const anchor = selectionAnchorFromWindow()')
  expectSource("closest('[data-chat-node-key]')")
  expectSource("closest('[data-chat-flow-kind]')")
  expectSource("closest('[data-chat-turn]')")
  expectSource('workspaceId: workspace.workspaceId,')
  assert.match(source, /source: \{\s*sessionId,\s*sessionTitle,/)
  expectSource('turn: anchor.turn ||')
  expectSource('messageKey: anchor.messageKey ||')
  expectSource('messageKind: anchor.messageKind ||')
  expectSource('if (!eligible || !workspace) return null')
  expectSource("const titlePrefix = fill(t('chat.titlePrefix'), { summary: chatTitleSummary(ideaText) || t('item.untitled') })")
  expectSource('scope.remote.sidechat.fork({ sessionId: main, titlePrefix })')
  expectSource("return !!entry && entry.origin !== 'subagent'")
  assert.equal(source.includes("entry.origin !== 'side'"), false, 'side chats may also capture selections')
  expectSource('const workspace = workspaceForSessionLineage(workspaces, sessionsById, sessionId)')
  expectSource('scope.conversation.input.for(reference.binding.ctx).insertQuote(ideaText)')
  expectSource("'dsh-resource://sidechat/session/' + encodeURIComponent(childId)")
  expectSource('if (reference && typeof reference.release === \'function\') reference.release()')
})

test('side-chat titles start with a single-line, length-capped idea summary', () => {
  const { chatTitleSummary } = chatTitleHelpers
  assert.equal(chatTitleSummary('调研异常检测，寻找一个不容易误检测且能控制的模型'), '调研异常检测，寻找一个不容易误检测且能控…')
  assert.equal(chatTitleSummary('  第一行\n  第二行  '), '第一行 第二行')
  assert.equal(chatTitleSummary('a'.repeat(20)), 'a'.repeat(20))
  assert.equal(chatTitleSummary('a'.repeat(21)), 'a'.repeat(20) + '…')
  assert.equal(chatTitleSummary('Understand failure modes in rollout evaluation'), 'Understand failure…')
  assert.equal(chatTitleSummary('   \n '), '')
  assert.equal(chatTitleSummary(null), '')
})

test('side-chat selections resolve a project through their source conversation', () => {
  const { workspaceForSessionLineage } = workspaceHelpers
  const workspaces = [
    { workspaceId: 'work', sessionIds: ['main', 'other'] },
    { workspaceId: 'side-own', sessionIds: ['attached'] },
  ]
  const sessionsById = {
    main: { id: 'main' },
    child: { id: 'child', parentId: 'main', origin: 'side' },
    grandchild: { id: 'grandchild', parentId: 'child', origin: 'side' },
    attached: { id: 'attached', parentId: 'main', origin: 'side' },
    'other-child': { id: 'other-child', parentId: 'other', origin: 'side' },
    loopA: { id: 'loopA', parentId: 'loopB' },
    loopB: { id: 'loopB', parentId: 'loopA' },
  }
  assert.equal(workspaceForSessionLineage(workspaces, sessionsById, 'main').workspaceId, 'work')
  assert.equal(workspaceForSessionLineage(workspaces, sessionsById, 'grandchild').workspaceId, 'work')
  assert.equal(workspaceForSessionLineage(workspaces, sessionsById, 'attached').workspaceId, 'side-own')
  assert.equal(workspaceForSessionLineage(workspaces, sessionsById, 'other-child').workspaceId, 'work')
  assert.equal(workspaceForSessionLineage(workspaces, sessionsById, 'loopA'), undefined)
  assert.equal(workspaceForSessionLineage(workspaces, sessionsById, 'missing'), undefined)
  assert.equal(workspaceForSessionLineage(workspaces, null, 'grandchild'), undefined)
})

test('leaving the inline editor by clicking outside saves the draft and exits edit mode', () => {
  const expectSource = (fragment) => assert.ok(source.includes(fragment), `client.js should include ${fragment}`)
  expectSource('onBlur: onEditBlur')
  expectSource('function onEditBlur(event)')
  expectSource('if (event.relatedTarget && box && box.contains(event.relatedTarget)) return')
  expectSource('void saveEdit(false)')
  expectSource('restoreEditFocus.current = restoreFocus')
  expectSource("document.addEventListener('pointerdown', onDocumentPointerDown, true)")
  expectSource("document.removeEventListener('pointerdown', onDocumentPointerDown, true)")
  expectSource('if (target && typeof box.contains === \'function\' && box.contains(target)) return')
  expectSource('void saveEdit(false)')
  // Editing stays inline and uncluttered: no persistent Cancel/Save button
  // row. Enter, Shift+Enter, Escape and clicking elsewhere cover the flow.
  assert.equal(source.includes('onClick: () => cancelEdit()'), false, 'editing has no cancel button')
  assert.equal(source.includes('onClick: () => saveEdit()'), false, 'editing has no save button')
  expectSource("'item.editHint': 'Enter 保存 · Shift+Enter 换行 · Esc 取消 · 点击空白保存'")
  assert.match(source, /async function saveEdit\(restoreFocus = true\) \{\s*if \(saving \|\| editSavingRef\.current\) return/)
})

test('a side chat opened from an idea is linked back to that idea', () => {
  const expectSource = (fragment) => assert.ok(source.includes(fragment), `client.js should include ${fragment}`)
  expectSource('return { ok: true, sessionId: childId }')
  expectSource('await boardStore.dispatch({ type: \'linkChat\', id: item.id, sessionId: result.sessionId })')
  expectSource('board.items.find((item) => Array.isArray(item.chatSessionIds) && item.chatSessionIds.includes(sessionId))')
  expectSource('fromIdeaId: originIdea ? originIdea.id : \'\'')
  expectSource('fromIdeaText: originIdea ? originIdea.text : \'\'')
  expectSource("fill(t('source.fromIdea'), { text: chatTitleSummary(originText) || t('item.untitled') })")
})

test('ideas linked from a side chat are shown in both directions and can be followed', () => {
  const expectSource = (fragment) => assert.ok(source.includes(fragment), `client.js should include ${fragment}`)
  expectSource('const linkedByIdea = useMemo(() => {')
  expectSource('linkedIdeas: linkedByIdea.get(item.id) || []')
  expectSource('originExists: originId ? ideaIds.has(originId) : undefined')
  expectSource('function jumpToIdea(id)')
  expectSource("const targetView = workspaceId && target.workspaceId === workspaceId ? 'project' : 'global'")
  expectSource('if (target.done) setShowDone(true)')
  expectSource("setPeekDoneId(targetView === 'global' && target.done ? target.id : '')")
  expectSource('if (item.done && item.id !== peekDoneId) continue')
  expectSource('}, [state.items, workspaceId, peekDoneId])')
  expectSource('card.scrollIntoView({ block: \'nearest\' })')
  expectSource('title: fill(t(\'linked.originalOpen\'), { text: originText })')
  expectSource('onClick: () => onJumpToIdea(source.fromIdeaId)')
  expectSource("h('span', { className: 'dib-linked-text' }, chatTitleSummary(idea.text) || t('item.untitled'))")
  expectSource('await boardStore.dispatch({ type: \'removeNote\', id: item.id, noteId: note.id })')
  assert.equal((source.match(/\.\.\.ideaLinkProps\(item\)/g) || []).length, 3, 'all three IdeaItem renders receive the link props')
  assert.equal(source.includes("t('linked.originalGone')"), true)
})

test('a selection from a linked side chat can be appended to its original idea', () => {
  const expectSource = (fragment) => assert.ok(source.includes(fragment), `client.js should include ${fragment}`)
  expectSource('async function captureToOrigin()')
  expectSource("type: 'addNote'")
  expectSource('id: originIdea.id,')
  expectSource("setStatus(result.code === 'NOTES_FULL' ? 'notesFull' : 'originFailed')")
  expectSource("t('selection.toOrigin')")
  expectSource("t('selection.toOriginBusy')")
  expectSource("t('selection.toOriginTitle')")
  expectSource("status === 'busyOrigin' ? t('selection.toOriginBusy') : t('selection.toOrigin')")
  expectSource("className: 'dib-capture-action dib-capture-origin'")
})

test('quick capture guards focus ownership and Escape during composition', () => {
  assert.match(source, /async function addQuickIdea\(groupWorkspaceId\) \{[\s\S]*?const focusWasInQuickBox = !active \|\| active === document\.body[\s\S]*?if \(focusWasInQuickBox\) input\.focus\(\)/)
  assert.match(source, /function onQuickKeyDown\(event, groupWorkspaceId\) \{\s*if \(event\.key === 'Escape'\) \{\s*if \(quickComposing\.current \|\| \(event\.nativeEvent && event\.nativeEvent\.isComposing\) \|\| event\.keyCode === 229\) return/)
})
