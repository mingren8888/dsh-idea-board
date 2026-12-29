window.__ModuleLoader__.load({
  id: 'dsh-idea-board',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } = React

    const NS = 'dsh-idea-board'
    const API = '/api/dsh-idea-board'
    const MAX_TEXT_LENGTH = 2000
    const EMPTY_WORKSPACES = Object.freeze([])
    const UNDO_TIMEOUT_MS = 7000
    const COPY_FEEDBACK_MS = 1800
    const COPY_FAIL_FEEDBACK_MS = 4000
    const COPY_SHORTCUT = (() => {
      try {
        const platform = typeof navigator !== 'undefined' ? String(navigator.platform || '') : ''
        return /Mac|iPhone|iPad|iPod/i.test(platform) ? '⌘C' : 'Ctrl+C'
      } catch {
        return 'Ctrl+C'
      }
    })()

    const zh = {
      'title': '灵感待办',
      'subtitle': '随手记下项目里的想法',
      'refresh': '刷新',
      'saving': '保存中…',
      'loading': '正在读取灵感待办…',
      'loading.context': '正在识别当前项目…',
      'tabs.aria': '灵感待办视图',
      'tabs.project': '本项目',
      'tabs.global': '全局',
      'capture.toProject': '记到',
      'capture.placeholder': '写下此刻的想法…',
      'capture.targetAria': '切换记录目标，当前：{project}',
      'capture.searchPlaceholder': '搜索项目名称或路径…',
      'capture.searchAria': '搜索要记到的项目',
      'capture.clearSearch': '清空搜索',
      'capture.noMatches': '没有匹配的项目',
      'capture.matchCount': '匹配到 {n} 个项目',
      'capture.projectListAria': '选择记录目标项目',
      'capture.ariaFor': '写下要记到「{project}」的灵感',
      'capture.hint': 'Enter 记下 · Shift+Enter 换行',
      'capture.add': '记下',
      'project.unknown': '未命名项目',
      'empty.project.title': '还没有记下灵感',
      'empty.project.body': '等待回复时冒出的念头，先放这里。不用切换任务，也不用马上想清楚。',
      'empty.done.title': '这里的灵感都完成了',
      'empty.done.body': '新的念头，随时记在上面的输入框。',
      'empty.global.title': '还没有待办中的灵感',
      'empty.global.body': '在任何项目里记下、还没完成的事项，会汇总到这里。',
      'empty.unbound.title': '这个会话还不属于任何项目',
      'empty.unbound.body': '请在属于项目工作区的会话中打开灵感待办，就可以把想法记到当前项目。',
      'empty.unbound.action': '先看看全局待办',
      'completed.label': '已完成',
      'completed.show': '展开已完成',
      'completed.hide': '收起已完成',
      'item.list.aria': '灵感待办列表',
      'item.doneList.aria': '已完成灵感列表',
      'item.markDone': '标为完成',
      'item.markUndone': '恢复为待办',
      'item.edit': '编辑灵感',
      'item.delete': '删除灵感',
      'item.copy': '复制灵感',
      'item.copyWithShortcut': '复制灵感（{shortcut}）',
      'item.copied': '已复制',
      'item.copySuccess': '已复制，可粘贴',
      'item.copyFailed': '复制失败，请选中文字后手动复制',
      'item.editAria': '编辑这条灵感',
      'item.editPlaceholder': '修改这条灵感…',
      'item.editHint': 'Enter 保存 · Shift+Enter 换行 · Esc 取消 · 点击空白保存',
      'item.named': '{action}：{text}',
      'item.untitled': '未命名灵感',
      'item.save': '保存',
      'item.cancel': '取消',
      'item.expand': '展开',
      'item.collapse': '收起',
      'item.clickToEdit': '双击编辑这条灵感',
      'item.chat': '聊一聊',
      'item.chatBusy': '正在打开侧边对话…',
      'chat.titlePrefix': '聊灵感 · {summary}',
      'chat.failed': '没能打开侧边对话，请稍后再试。',
      'chat.noTurn': '这条对话还没有可复用的消息，先聊一轮再试。',
      'chat.dismiss': '关闭提示',
      'selection.action': '记到灵感',
      'selection.working': '正在记下…',
      'selection.failed': '没能记到灵感，请再试一次。',
      'selection.saved': '已记到灵感待办',
      'selection.tooLong': '选中的文字超过 2000 字，请缩短后再记。',
      'selection.actionTitle': '把选中的文字记到「{project}」的灵感待办',
      'selection.toOrigin': '记到原灵感',
      'selection.toOriginBusy': '正在追加…',
      'selection.toOriginFailed': '没能追加到原灵感，请再试一次。',
      'selection.toOriginTitle': '把选中的文字追加到原灵感「{text}」',
      'selection.notesFull': '这条灵感的补充已达到 200 条上限。',
      'source.fromIdea': '延伸自灵感「{text}」',
      'source.fromSession': '来自会话「{title}」',
      'source.turn': '第 {turn} 轮',
      'linked.count': '延伸 {count} 条',
      'linked.toggle': '展开或收起由这条灵感延伸出的灵感',
      'linked.open': '跳到延伸灵感：{text}',
      'linked.done': '已完成',
      'linked.originalGone': '原灵感已删除',
      'linked.originalOpen': '跳到原灵感：{text}',
      'notes.count': '补充 {count} 条',
      'notes.toggle': '展开或收起追加到这条灵感的补充',
      'notes.remove': '删除这条补充',
      'notes.removeTitle': '删除补充：{text}',
      'drag.reorder': '拖动调整顺序',
      'drag.move': '拖到其他项目',
      'drag.blocked': '先取消定时发送，才能移到其他项目',
      'group.current': '当前',
      'group.aria': '项目待办分组',
      'group.addTitle': '给「{project}」记下想法',
      'group.closeTitle': '收起给「{project}」记下的输入框',
      'group.quickPlaceholder': '给「{project}」记下此刻的想法…',
      'group.quickHint': 'Enter 记下 · Esc 收起',
      'time.justNow': '刚刚',
      'time.minutesAgo': '{n} 分钟前',
      'time.hoursAgo': '{n} 小时前',
      'time.daysAgo': '{n} 天前',
      'error.loadTitle': '没能读取灵感待办',
      'error.loadBody': '请确认 DSH 正在运行，然后重试。',
      'error.loadBanner': '刷新失败，当前显示的是上次读取的内容。',
      'error.save': '没能保存这次修改，请稍后重试。',
      'error.retry': '重试',
      'undo.message': '已删除这条灵感',
      'undo.reorderMessage': '已调整顺序',
      'undo.moveMessage': '已移到「{project}」',
      'undo.action': '撤销',
      'header.button': '灵感',
      'header.aria': '打开灵感待办',
      'header.ariaProject': '打开灵感待办：{project}，{n} 条待办',
      'header.tooltip': '打开灵感待办',
      'header.tooltipProject': '打开灵感待办 · {project}',
      'reminder.action': '定时发送',
      'reminder.edit': '修改定时发送',
      'reminder.title': '定时发送',
      'reminder.timeLabel': '发送时间',
      'reminder.targetLabel': '发送到',
      'reminder.targetNew': '新会话',
      'reminder.targetNewHint': '到时间后，会在这个项目里新建一个会话并发送这条待办。',
      'reminder.targetSession': '已有会话',
      'reminder.sessionSelectLabel': '选择要发送到的会话',
      'reminder.sessionLoading': '正在读取会话…',
      'reminder.sessionEmpty': '这个项目还没有可选的会话，先发送到新会话吧。',
      'reminder.sessionLoadFailed': '没能读取这个项目的会话。',
      'reminder.untitledSession': '未命名会话',
      'reminder.submit': '定时发送',
      'reminder.remove': '取消定时发送',
      'reminder.sent': '已发送',
      'reminder.ended': '已结束',
      'reminder.missing': '定时发送已失效',
      'reminder.paused': '已暂停',
      'reminder.errorTime': '请选择一个有效的发送时间。',
      'reminder.errorPast': '发送时间需要晚于现在。',
      'reminder.errorDone': '已完成的灵感不能再定时发送。',
      'reminder.errorWorkspace': '找不到这条灵感所属的项目。',
      'reminder.errorTarget': '请选择一个要发送到的会话。',
      'reminder.errorConflict': '定时发送在别处被修改了，请刷新后重试。',
      'reminder.errorGeneric': '没能设置这次定时发送，请稍后重试。',
      'reminder.unavailable': '当前 DSH 没有提供定时任务服务。',
      'reminder.sendToSession': '会话「{title}」',
    }

    const en = {
      'title': 'Idea inbox',
      'subtitle': 'Capture thoughts for this project as they come',
      'refresh': 'Refresh',
      'saving': 'Saving…',
      'loading': 'Loading your idea inbox…',
      'loading.context': 'Finding the current project…',
      'tabs.aria': 'Idea inbox views',
      'tabs.project': 'This project',
      'tabs.global': 'All projects',
      'capture.toProject': 'Save to',
      'capture.placeholder': 'Write down the thought while it is fresh…',
      'capture.targetAria': 'Change capture target, currently {project}',
      'capture.searchPlaceholder': 'Search projects by name or path…',
      'capture.searchAria': 'Search projects to save to',
      'capture.clearSearch': 'Clear search',
      'capture.noMatches': 'No matching projects',
      'capture.matchCount': '{n} matching projects',
      'capture.projectListAria': 'Choose a target project',
      'capture.ariaFor': 'Write an idea for {project}',
      'capture.hint': 'Enter to save · Shift+Enter for a new line',
      'capture.add': 'Save',
      'project.unknown': 'Untitled project',
      'empty.project.title': 'No ideas captured yet',
      'empty.project.body': 'While you wait for a reply, park the thought here. No task switch, and no need to figure it out yet.',
      'empty.done.title': 'You have finished every idea here',
      'empty.done.body': 'Whenever a new thought arrives, jot it down above.',
      'empty.global.title': 'No open ideas yet',
      'empty.global.body': 'Unfinished ideas from every project will be gathered here.',
      'empty.unbound.title': 'This session is not in a project yet',
      'empty.unbound.body': 'Open Idea inbox from a session in a project workspace to save thoughts to that project.',
      'empty.unbound.action': 'Browse all projects instead',
      'completed.label': 'Completed',
      'completed.show': 'Show completed',
      'completed.hide': 'Hide completed',
      'item.list.aria': 'Open ideas',
      'item.doneList.aria': 'Completed ideas',
      'item.markDone': 'Mark as done',
      'item.markUndone': 'Move back to open ideas',
      'item.edit': 'Edit idea',
      'item.delete': 'Delete idea',
      'item.copy': 'Copy idea',
      'item.copyWithShortcut': 'Copy idea ({shortcut})',
      'item.copied': 'Copied',
      'item.copySuccess': 'Copied — ready to paste',
      'item.copyFailed': 'Copy failed — select the text and copy it manually',
      'item.editAria': 'Edit this idea',
      'item.editPlaceholder': 'Edit this idea…',
      'item.editHint': 'Enter to save · Shift+Enter for a new line · Esc to cancel · click outside to save',
      'item.named': '{action}: {text}',
      'item.untitled': 'Untitled idea',
      'item.save': 'Save',
      'item.cancel': 'Cancel',
      'item.expand': 'Show more',
      'item.collapse': 'Show less',
      'item.clickToEdit': 'Double-click to edit this idea',
      'item.chat': 'Chat about it',
      'item.chatBusy': 'Opening side chat…',
      'chat.titlePrefix': 'Chat about idea · {summary}',
      'chat.failed': 'Could not open a side chat. Please try again.',
      'chat.noTurn': 'This conversation has no messages to branch from yet. Chat a little, then try again.',
      'chat.dismiss': 'Dismiss',
      'selection.action': 'Save as idea',
      'selection.working': 'Saving…',
      'selection.failed': 'Could not save this idea. Please try again.',
      'selection.saved': 'Saved to Idea inbox',
      'selection.tooLong': 'The selection is longer than 2,000 characters. Shorten it and try again.',
      'selection.actionTitle': 'Save the selected text to the idea inbox for “{project}”',
      'selection.toOrigin': 'Add to original idea',
      'selection.toOriginBusy': 'Adding…',
      'selection.toOriginFailed': 'Could not add this to the original idea. Please try again.',
      'selection.toOriginTitle': 'Add the selection to the original idea “{text}”',
      'selection.notesFull': 'This idea already has 200 notes.',
      'source.fromIdea': 'Extended from idea “{text}”',
      'source.fromSession': 'From session “{title}”',
      'source.turn': 'turn {turn}',
      'linked.count': 'Linked: {count}',
      'linked.toggle': 'Show or hide ideas extended from this one',
      'linked.open': 'Go to extended idea: {text}',
      'linked.done': 'Done',
      'linked.originalGone': 'Original idea was deleted',
      'linked.originalOpen': 'Go to the original idea: {text}',
      'notes.count': 'Notes: {count}',
      'notes.toggle': 'Show or hide notes added to this idea',
      'notes.remove': 'Remove this note',
      'notes.removeTitle': 'Remove note: {text}',
      'drag.reorder': 'Drag to reorder',
      'drag.move': 'Drag to another project',
      'drag.blocked': 'Cancel the scheduled send before moving to another project',
      'group.current': 'Current',
      'group.aria': 'Project idea groups',
      'group.addTitle': 'Add an idea to {project}',
      'group.closeTitle': 'Close the idea box for {project}',
      'group.quickPlaceholder': 'Jot down a thought for {project}…',
      'group.quickHint': 'Enter to save · Esc to close',
      'time.justNow': 'just now',
      'time.minutesAgo': '{n} min ago',
      'time.hoursAgo': '{n} hr ago',
      'time.daysAgo': '{n} d ago',
      'error.loadTitle': 'Could not load your idea inbox',
      'error.loadBody': 'Make sure DSH is running, then try again.',
      'error.loadBanner': 'Refresh failed. Showing the last loaded ideas.',
      'error.save': 'Could not save that change. Please try again.',
      'error.retry': 'Try again',
      'undo.message': 'Idea deleted',
      'undo.reorderMessage': 'Order updated',
      'undo.moveMessage': 'Moved to {project}',
      'undo.action': 'Undo',
      'header.button': 'Ideas',
      'header.aria': 'Open Idea inbox',
      'header.ariaProject': 'Open Idea inbox: {project}, {n} open',
      'header.tooltip': 'Open Idea inbox',
      'header.tooltipProject': 'Open Idea inbox · {project}',
      'reminder.action': 'Scheduled send',
      'reminder.edit': 'Edit scheduled send',
      'reminder.title': 'Scheduled send',
      'reminder.timeLabel': 'Send at',
      'reminder.targetLabel': 'Send to',
      'reminder.targetNew': 'New session',
      'reminder.targetNewHint': 'At that time a new session is created in this project and receives this idea.',
      'reminder.targetSession': 'Existing session',
      'reminder.sessionSelectLabel': 'Choose a session to send to',
      'reminder.sessionLoading': 'Loading sessions…',
      'reminder.sessionEmpty': 'This project has no sessions yet — send to a new session instead.',
      'reminder.sessionLoadFailed': 'Could not load sessions for this project.',
      'reminder.untitledSession': 'Untitled session',
      'reminder.submit': 'Schedule send',
      'reminder.remove': 'Cancel scheduled send',
      'reminder.sent': 'Sent',
      'reminder.ended': 'Ended',
      'reminder.missing': 'Scheduled send expired',
      'reminder.paused': 'Paused',
      'reminder.errorTime': 'Choose a valid send time.',
      'reminder.errorPast': 'The send time needs to be in the future.',
      'reminder.errorDone': 'Completed ideas cannot be scheduled.',
      'reminder.errorWorkspace': 'The project for this idea could not be found.',
      'reminder.errorTarget': 'Choose a session to send to.',
      'reminder.errorConflict': 'The scheduled send was changed elsewhere. Refresh and try again.',
      'reminder.errorGeneric': 'Could not schedule this send. Please try again.',
      'reminder.unavailable': 'This DSH Host does not provide scheduled tasks.',
      'reminder.sendToSession': 'Session “{title}”',
    }

    function cx() {
      return Array.from(arguments).filter(Boolean).join(' ')
    }

    function fill(template, values) {
      return template.replace(/\{(\w+)\}/g, (match, key) => Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : match)
    }

    function normalizeSearchText(value) {
      return String(value == null ? '' : value)
        .normalize('NFKC')
        .replace(/\\/g, '/')
        .toLocaleLowerCase()
        .replace(/\s+/g, ' ')
        .trim()
    }

    function filterProjectChoices(choices, query) {
      const needle = normalizeSearchText(query)
      if (!needle) return choices
      const tokens = needle.split(' ')
      const ranked = []
      choices.forEach((choice, index) => {
        const name = normalizeSearchText(choice.name)
        const path = normalizeSearchText(choice.path)
        const haystack = name + ' ' + path
        if (!tokens.every((token) => haystack.includes(token))) return
        let score = 2
        if (name === needle) score = 0
        else if (tokens.every((token) => name.includes(token))) score = 1
        ranked.push({ choice, index, score })
      })
      ranked.sort((a, b) => a.score - b.score || a.index - b.index)
      return ranked.map((entry) => entry.choice)
    }

    function hasSelectedText() {
      try {
        if (typeof window === 'undefined' || typeof window.getSelection !== 'function') return false
        const selection = window.getSelection()
        return !!selection && selection.rangeCount > 0 && !selection.isCollapsed && selection.toString().length > 0
      } catch {
        return false
      }
    }

    function itemExcerpt(text) {
      const singleLine = String(text).replace(/\s+/g, ' ').trim()
      return singleLine.length > 48 ? singleLine.slice(0, 48) + '…' : singleLine
    }

    // Clipboard writes run one after another so a slow earlier write cannot
    // overwrite the item a user copied most recently.
    let clipboardWriteQueue = Promise.resolve()
    let latestCopyClick = 0

    /**
     * Copy through the async Clipboard API first. Some embedded/older WebViews
     * only expose the legacy execCommand path; both are local browser APIs.
     */
    async function writeToClipboard(text) {
      const clipboard = typeof navigator !== 'undefined' ? navigator.clipboard : null
      if (clipboard && typeof clipboard.writeText === 'function') {
        try {
          await clipboard.writeText(text)
          return true
        } catch {
          // Fall through to the selection-based fallback.
        }
      }
      if (typeof document === 'undefined' || !document.body || typeof document.execCommand !== 'function') return false
      const activeElement = document.activeElement
      const area = document.createElement('textarea')
      area.value = text
      area.setAttribute('readonly', '')
      area.setAttribute('aria-hidden', 'true')
      area.style.position = 'fixed'
      area.style.top = '0'
      area.style.left = '-9999px'
      area.style.opacity = '0'
      let ok = false
      try {
        document.body.appendChild(area)
        area.focus()
        area.select()
        try { area.setSelectionRange(0, area.value.length) } catch {}
        ok = document.execCommand('copy') === true
      } catch {
        ok = false
      } finally {
        if (area.parentNode) area.parentNode.removeChild(area)
        if (activeElement && typeof activeElement.focus === 'function') {
          try { activeElement.focus({ preventScroll: true }) } catch {}
        }
      }
      return ok
    }

    function copyToClipboard(text) {
      const write = clipboardWriteQueue.then(
        () => writeToClipboard(text),
        () => writeToClipboard(text),
      )
      clipboardWriteQueue = write.then(() => undefined, () => undefined)
      return write
    }

    function Icon({ name, size = 16, strokeWidth = 1.8, className }) {
      const base = {
        xmlns: 'http://www.w3.org/2000/svg',
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        focusable: 'false',
        className,
      }
      if (name === 'bulb') {
        return h('svg', base,
          h('path', { d: 'M8.5 14.6C7.2 13.5 6.4 12 6.4 10.3a5.6 5.6 0 0 1 11.2 0c0 1.7-.8 3.2-2.1 4.3-.8.7-1.2 1.4-1.3 2.4h-4.4c-.1-1-.5-1.7-1.3-2.4Z' }),
          h('path', { d: 'M9.5 20.2h5M10.3 17h3.4' }),
        )
      }
      if (name === 'plus') return h('svg', base, h('path', { d: 'M12 5.5v13M5.5 12h13' }))
      if (name === 'check') return h('svg', base, h('path', { d: 'm5.2 12.4 4.4 4.4L18.8 7.6' }))
      if (name === 'pencil') {
        return h('svg', base,
          h('path', { d: 'M4.2 19.8h4L19.4 8.6a1.6 1.6 0 0 0 0-2.2l-1.8-1.8a1.6 1.6 0 0 0-2.2 0L4.2 15.8v4Z' }),
          h('path', { d: 'm13.6 6.4 4 4M4.2 15.8l4 4' }),
        )
      }
      if (name === 'trash') {
        return h('svg', base,
          h('path', { d: 'M4.2 7h15.6M9.2 7V4.2h5.6V7M6.4 7l.8 12.3a.9.9 0 0 0 .9.8h7.8a.9.9 0 0 0 .9-.8L17.6 7M10 11v5M14 11v5' }),
        )
      }
      if (name === 'copy') {
        return h('svg', base,
          h('rect', { x: 8.4, y: 8.4, width: 11.2, height: 11.2, rx: 2 }),
          h('path', { d: 'M15.8 8.4V6.6a2 2 0 0 0-2-2H6.6a2 2 0 0 0-2 2v7.2a2 2 0 0 0 2 2h1.8' }),
        )
      }
      if (name === 'refresh') {
        return h('svg', base,
          h('path', { d: 'M20 11a8 8 0 0 0-14.8-3.6L3.8 9.5M4 4.5v5h5M4 13a8 8 0 0 0 14.8 3.6l1.4-2.1M20 19.5v-5h-5' }),
        )
      }
      if (name === 'folder') {
        return h('svg', base,
          h('path', { d: 'M3.4 7.3a2 2 0 0 1 2-2h4.1l2 2.4h7.1a2 2 0 0 1 2 2v7.7a2 2 0 0 1-2 2H5.4a2 2 0 0 1-2-2V7.3Z' }),
        )
      }
      if (name === 'chevron') return h('svg', base, h('path', { d: 'm6 9.2 6 6 6-6' }))
      if (name === 'search') {
        return h('svg', base,
          h('circle', { cx: 10.8, cy: 10.8, r: 6.6 }),
          h('path', { d: 'm15.7 15.7 4.3 4.3' }),
        )
      }
      if (name === 'close') return h('svg', base, h('path', { d: 'm6.2 6.2 11.6 11.6M17.8 6.2 6.2 17.8' }))
      if (name === 'alert') {
        return h('svg', base,
          h('circle', { cx: 12, cy: 12, r: 8.8 }),
          h('path', { d: 'M12 7.4v5.3' }),
          h('circle', { cx: 12, cy: 16.2, r: 0.9, fill: 'currentColor', stroke: 'none' }),
        )
      }
      if (name === 'clock') {
        return h('svg', base,
          h('circle', { cx: 12, cy: 12, r: 8.6 }),
          h('path', { d: 'M12 7.4v5l3.1 1.9' }),
        )
      }
      if (name === 'grip') {
        return h('svg', base,
          h('circle', { cx: 9, cy: 7, r: 1.25, fill: 'currentColor', stroke: 'none' }),
          h('circle', { cx: 15, cy: 7, r: 1.25, fill: 'currentColor', stroke: 'none' }),
          h('circle', { cx: 9, cy: 12, r: 1.25, fill: 'currentColor', stroke: 'none' }),
          h('circle', { cx: 15, cy: 12, r: 1.25, fill: 'currentColor', stroke: 'none' }),
          h('circle', { cx: 9, cy: 17, r: 1.25, fill: 'currentColor', stroke: 'none' }),
          h('circle', { cx: 15, cy: 17, r: 1.25, fill: 'currentColor', stroke: 'none' }),
        )
      }
      if (name === 'chat') {
        return h('svg', base,
          h('path', { d: 'M5 5.6h14a2 2 0 0 1 2 2v7.2a2 2 0 0 1-2 2h-6.6L7.6 20.4v-3.6H5a2 2 0 0 1-2-2V7.6a2 2 0 0 1 2-2Z' }),
          h('path', { d: 'M7.6 9.6h8.8M7.6 12.8h5.6' }),
        )
      }
      if (name === 'quote') {
        return h('svg', base,
          h('path', { d: 'M10.2 6.8c-3 1.5-4.7 4-4.7 7.1V18h5.2v-5.2H7.5c.3-1.7 1.4-3 3.2-4.1l-.5-1.9ZM19.8 6.8c-3 1.5-4.7 4-4.7 7.1V18h5.2v-5.2h-3.2c.3-1.7 1.4-3 3.2-4.1l-.5-1.9Z' }),
        )
      }
      return null
    }

    const HEADER_CSS = `
.dib-quick-btn{display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 8px 0 7px;border:0.5px solid transparent;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;font-weight:500;line-height:18px;white-space:nowrap;cursor:pointer;transition:background-color 120ms ease,color 120ms ease}
.dib-quick-btn:active{background:var(--dsw-alias-interactive-bg-active)}
.dib-quick-btn:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}
.dib-quick-icon{display:inline-grid;place-items:center;flex:none;color:var(--dsw-alias-state-warn-primary)}
.dib-quick-count{display:inline-grid;place-items:center;min-width:17px;height:17px;padding:0 5px;border-radius:999px;background:var(--dsw-alias-button-primary-dimmed);color:var(--dsw-alias-label-secondary);font-size:10px;font-weight:600;line-height:1;font-variant-numeric:tabular-nums}
@media(hover:hover){.dib-quick-btn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
@media(prefers-reduced-motion:reduce){.dib-quick-btn{transition:none}}
`

    const PANEL_CSS = `
.dib-root{position:relative;box-sizing:border-box;display:flex;flex-direction:column;width:100%;height:100%;min-width:0;min-height:0;padding:16px 14px 0;color:var(--dsw-alias-label-primary);font-size:13px;line-height:1.5;text-align:left}
.dib-root *,.dib-root *::before,.dib-root *::after{box-sizing:border-box}
.dib-head{display:flex;flex:none;align-items:flex-start;justify-content:space-between;gap:10px}
.dib-heading{display:flex;align-items:center;gap:10px;min-width:0}
.dib-logo{display:grid;place-items:center;flex:none;width:34px;height:34px;border-radius:10px;background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-on-color)}
.dib-title{margin:0;color:var(--dsw-alias-label-primary);font-size:16px;font-weight:600;line-height:22px;letter-spacing:.01em}
.dib-subtitle{margin-top:1px;overflow:hidden;color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:16px;text-overflow:ellipsis;white-space:nowrap}
.dib-head-tools{display:flex;flex:none;align-items:center;gap:5px;padding-top:2px}
.dib-saving{color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:16px;white-space:nowrap}
.dib-icon-btn{display:inline-grid;place-items:center;flex:none;width:28px;height:28px;padding:0;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;cursor:pointer;transition:background-color 120ms ease,color 120ms ease}
.dib-icon-btn:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}
.dib-icon-btn:disabled{opacity:.45;cursor:default}
.dib-spin{animation:dib-spin 800ms linear infinite}
@keyframes dib-spin{to{transform:rotate(360deg)}}
.dib-tabs{display:grid;flex:none;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:3px;margin-top:14px;padding:3px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-2)}
.dib-tab{display:flex;align-items:center;justify-content:center;gap:6px;min-width:0;height:30px;padding:0 8px;border:0.5px solid transparent;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;font-weight:500;line-height:18px;white-space:nowrap;cursor:pointer;transition:background-color 120ms ease,color 120ms ease}
.dib-tab:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.dib-tab[aria-selected="true"]{border-color:var(--dsw-alias-border-l2);background:var(--dsw-alias-card-fill);color:var(--dsw-alias-label-primary)}
.dib-count{display:inline-grid;place-items:center;min-width:18px;height:18px;padding:0 5px;border-radius:999px;background:var(--dsw-alias-button-primary-dimmed);color:var(--dsw-alias-label-secondary);font-size:10px;font-weight:600;line-height:1;font-variant-numeric:tabular-nums}
.dib-composer{position:relative;flex:none;margin-top:12px;padding:10px 10px 9px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-card-fill);transition:border-color 120ms ease,background-color 120ms ease}
.dib-composer:focus-within{border-color:var(--dsw-alias-brand-primary)}
.dib-composer-head{display:flex;align-items:center;gap:5px;min-width:0;margin-bottom:6px;color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:16px}
.dib-composer-head-icon{display:inline-grid;place-items:center;flex:none}
.dib-composer-label{flex:none;white-space:nowrap}
.dib-composer-project{overflow:hidden;color:var(--dsw-alias-label-secondary);font-weight:500;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.dib-target-picker{display:inline-flex;align-items:center;flex:0 1 auto;min-width:0;max-width:100%}
.dib-target-trigger{-webkit-appearance:none;appearance:none;display:inline-flex;align-items:center;gap:4px;min-width:0;max-width:100%;height:24px;margin:0;padding:0 5px 0 7px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:11.5px;font-weight:500;line-height:22px;text-align:left;cursor:pointer;transition:border-color 120ms ease,background-color 120ms ease,color 120ms ease}
.dib-target-trigger-label{overflow:hidden;min-width:0;text-overflow:ellipsis;white-space:nowrap}
.dib-target-trigger[aria-expanded="true"]{border-color:var(--dsw-alias-state-business-primary)}
.dib-target-trigger.is-other{border-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-state-business-tertiary);color:var(--dsw-alias-label-primary)}
.dib-target-trigger:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.dib-target-trigger:disabled{opacity:.55;cursor:default}
.dib-target-chevron{display:inline-grid;place-items:center;flex:none;color:var(--dsw-alias-label-tertiary);transition:transform 140ms ease}
.dib-target-trigger[aria-expanded="true"] .dib-target-chevron{transform:rotate(180deg)}
.dib-target-menu{position:absolute;top:38px;right:10px;left:10px;z-index:20;padding:6px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-overlay);color:var(--dsw-alias-label-primary);box-shadow:0 4px 12px var(--dsw-alias-bg-mask-2);font:inherit;font-size:11.5px;font-weight:400;line-height:16px}
.dib-target-search{display:flex;align-items:center;gap:6px;height:28px;padding:0 5px 0 7px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-layer-1);transition:border-color 120ms ease}
.dib-target-search:focus-within{border-color:var(--dsw-alias-state-business-primary)}
.dib-target-search-icon{display:inline-grid;place-items:center;flex:none;color:var(--dsw-alias-label-tertiary)}
.dib-target-input{-webkit-appearance:none;appearance:none;flex:1 1 auto;min-width:0;height:26px;margin:0;padding:0;border:0;outline:0;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:11.5px;font-weight:400;line-height:18px}
.dib-target-input::placeholder{color:var(--dsw-alias-label-tertiary);opacity:1}
.dib-target-clear{display:inline-grid;place-items:center;flex:none;width:20px;height:20px;padding:0;border:0;border-radius:var(--dsw-radius-xs);background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer}
.dib-target-clear:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.dib-target-results{display:flex;flex-direction:column;gap:1px;max-height:214px;margin-top:5px;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
.dib-target-option{display:flex;align-items:center;gap:7px;min-width:0;padding:5px 6px;border-radius:var(--dsw-radius-sm);color:var(--dsw-alias-label-primary);cursor:pointer}
.dib-target-option.is-active{background:var(--dsw-alias-interactive-bg-hover)}
.dib-target-option-text{display:flex;flex:1 1 auto;flex-direction:column;gap:1px;min-width:0}
.dib-target-option-line{display:flex;align-items:center;gap:5px;min-width:0}
.dib-target-option-name{overflow:hidden;min-width:0;font-size:11.5px;font-weight:500;line-height:16px;text-overflow:ellipsis;white-space:nowrap}
.dib-target-option[aria-selected="true"] .dib-target-option-name{font-weight:600}
.dib-target-current{flex:none;padding:0 5px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:999px;color:var(--dsw-alias-label-tertiary);font-size:9.5px;font-weight:500;line-height:14px}
.dib-target-option-path{overflow:hidden;color:var(--dsw-alias-label-tertiary);font-size:10px;line-height:14px;text-overflow:ellipsis;white-space:nowrap}
.dib-target-option-check{display:inline-grid;place-items:center;flex:none;color:var(--dsw-alias-state-business-primary)}
.dib-target-empty{padding:12px 6px;color:var(--dsw-alias-label-tertiary);font-size:11.5px;line-height:18px;text-align:center}
.dib-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.dib-textarea{display:block;width:100%;min-width:0;margin:0;padding:0;border:0;outline:0;resize:none;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;caret-color:var(--dsw-alias-brand-primary)}
.dib-textarea::placeholder{color:var(--dsw-alias-label-tertiary);opacity:1}
.dib-composer-foot{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-top:7px}
.dib-hint{flex:1 1 120px;min-width:0;color:var(--dsw-alias-label-tertiary);font-size:10.5px;line-height:16px}
.dib-add-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;flex:none;height:28px;margin-left:auto;padding:0 10px 0 8px;border:1px solid transparent;border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-on-color);font:inherit;font-size:12px;font-weight:500;line-height:18px;white-space:nowrap;cursor:pointer;transition:background-color 120ms ease,opacity 120ms ease}
.dib-add-btn:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}
.dib-add-btn:disabled{opacity:.5;cursor:default}
.dib-add-btn:active:not(:disabled){background:var(--dsw-alias-button-primary-hover)}
.dib-alert{display:flex;flex:none;align-items:flex-start;gap:8px;margin-top:10px;padding:8px 9px;border:0.5px solid var(--dsw-alias-state-error-primary);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font-size:12px;line-height:18px}
.dib-alert-icon{display:inline-grid;place-items:center;flex:none;margin-top:1px;color:var(--dsw-alias-state-error-primary)}
.dib-alert-text{flex:1;min-width:0;overflow-wrap:anywhere}
.dib-text-btn{flex:none;padding:0;border:0;border-radius:var(--dsw-radius-xs);background:transparent;color:var(--dsw-alias-brand-primary);font:inherit;font-size:12px;font-weight:500;line-height:18px;cursor:pointer}
.dib-text-btn:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}
.dib-scroll{flex:1 1 auto;min-height:0;overflow-x:hidden;overflow-y:auto;margin-top:11px;padding:0 2px 26px 0;scrollbar-width:thin}
.dib-list{display:flex;flex-direction:column;gap:8px;margin:0;padding:0;list-style:none}
.dib-card{display:flex;align-items:flex-start;gap:8px;min-width:0;padding:9px 7px 8px 9px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-card-fill);transition:background-color 120ms ease,border-color 120ms ease}
.dib-card:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.dib-card.is-done{padding-top:6px;padding-bottom:6px;border-color:transparent;background:transparent}
.dib-check{display:inline-grid;place-items:center;flex:none;width:18px;height:18px;margin:1px 0 0;padding:0;border:1.5px solid var(--dsw-alias-border-l3);border-radius:6px;background:transparent;color:transparent;font:inherit;cursor:pointer;transition:background-color 120ms ease,border-color 120ms ease,color 120ms ease}
.dib-check:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}
.dib-check[aria-checked="true"]{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-on-color)}
.dib-check:disabled{opacity:.55;cursor:default}
.dib-item-main{display:flex;flex:1 1 auto;flex-direction:column;gap:2px;min-width:0}
.dib-item-text{color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word}
.dib-item-text.is-collapsed{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.dib-item-text.is-editable{cursor:text}
.dib-card.is-done .dib-item-text{color:var(--dsw-alias-label-tertiary);text-decoration:line-through;text-decoration-thickness:1px}
.dib-expand-btn{display:inline-flex;align-self:flex-start;margin-top:1px;padding:0 2px;border:0;border-radius:var(--dsw-radius-xs);background:transparent;color:var(--dsw-alias-brand-primary);font:inherit;font-size:11px;font-weight:500;line-height:16px;cursor:pointer}
.dib-expand-btn:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}
.dib-drag-handle{display:inline-grid;place-items:center;flex:none;width:16px;height:22px;margin:0 0 0 -5px;padding:0;border:0;border-radius:var(--dsw-radius-xs);background:transparent;color:var(--dsw-alias-label-tertiary);cursor:grab;opacity:0;transition:opacity 120ms ease,color 120ms ease}
.dib-drag-handle:active{cursor:grabbing}
.dib-drag-handle:focus-visible{opacity:1;outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.dib-drag-handle.is-blocked{cursor:not-allowed}
.dib-card:hover .dib-drag-handle,.dib-card:focus-within .dib-drag-handle{opacity:.75}
.dib-card:hover .dib-drag-handle.is-blocked,.dib-card:focus-within .dib-drag-handle.is-blocked{opacity:.4}
.dib-card.is-dragging{opacity:.45}
.dib-card.is-drop-before{box-shadow:0 -2px 0 0 var(--dsw-alias-state-business-primary)}
.dib-card.is-drop-after{box-shadow:0 2px 0 0 var(--dsw-alias-state-business-primary)}
.dib-group{min-width:0}
.dib-group.is-drop-target{outline:1.5px dashed var(--dsw-alias-state-business-primary);outline-offset:4px;border-radius:var(--dsw-radius-md);background:var(--dsw-alias-state-business-tertiary)}
.dib-drag-hint{flex:none;margin-top:8px;padding:7px 9px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
.dib-item-meta{display:flex;align-items:center;flex-wrap:wrap;gap:5px;min-width:0;color:var(--dsw-alias-label-tertiary);font-size:10.5px;line-height:15px}
.dib-item-time{white-space:nowrap}
.dib-copy-status{color:var(--dsw-alias-brand-primary);font-weight:500}
.dib-copy-status.is-error{color:var(--dsw-alias-state-error-primary)}
.dib-item-source{display:flex;align-items:center;flex-wrap:wrap;gap:4px;min-width:0;color:var(--dsw-alias-label-tertiary);font-size:10.5px;line-height:15px}
.dib-source-icon{display:inline-grid;place-items:center;flex:none}
.dib-source-text{overflow:hidden;min-width:0;text-overflow:ellipsis;white-space:nowrap}
.dib-source-turn{flex:none;white-space:nowrap}
.dib-source-link{appearance:none;margin:0;padding:0;border:0;border-radius:4px;background:transparent;font:inherit;color:inherit;text-align:left;cursor:pointer;max-width:100%}
.dib-source-link:hover{color:var(--dsw-alias-label-primary);text-decoration:underline}
.dib-source-link:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}
.dib-linked,.dib-notes{display:flex;flex-direction:column;gap:2px;min-width:0;color:var(--dsw-alias-label-tertiary);font-size:10.5px;line-height:15px}
.dib-linked-toggle,.dib-notes-toggle{display:inline-flex;align-items:center;gap:4px;align-self:flex-start;max-width:100%;margin:0;padding:0 2px;border:0;border-radius:4px;background:transparent;font:inherit;color:inherit;line-height:15px;text-align:left;cursor:pointer}
.dib-linked-toggle:hover,.dib-notes-toggle:hover{color:var(--dsw-alias-label-primary)}
.dib-linked-toggle:focus-visible,.dib-notes-toggle:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.dib-linked-chevron{display:inline-grid;place-items:center;flex:none;transition:transform 140ms ease}
.dib-linked-toggle[aria-expanded="true"] .dib-linked-chevron,.dib-notes-toggle[aria-expanded="true"] .dib-linked-chevron{transform:rotate(180deg)}
.dib-linked-list,.dib-notes-list{display:flex;flex-direction:column;gap:2px;min-width:0;margin:1px 0 0 4px;padding:0 0 0 7px;border-inline-start:1px solid var(--dsw-alias-border-l2);list-style:none}
.dib-linked-item{display:flex;align-items:center;gap:5px;min-width:0;max-width:100%;padding:1px 3px;border:0;border-radius:4px;background:transparent;font:inherit;color:var(--dsw-alias-label-secondary);line-height:16px;text-align:left;cursor:pointer}
.dib-linked-item:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.dib-linked-item:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.dib-linked-text{overflow:hidden;min-width:0;text-overflow:ellipsis;white-space:nowrap}
.dib-linked-done{flex:none;padding:0 4px;border-radius:999px;background:var(--dsw-alias-button-primary-dimmed);color:var(--dsw-alias-label-tertiary);font-size:9.5px;line-height:14px}
.dib-note{display:flex;align-items:flex-start;gap:4px;min-width:0;padding:1px 0}
.dib-note-mark{flex:none;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:17px}
.dib-note-text{flex:1 1 auto;min-width:0;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:17px;white-space:pre-wrap;overflow-wrap:anywhere}
.dib-note .dib-icon-btn{flex:none;width:20px;height:20px;margin-top:-1px;opacity:.6}
.dib-note .dib-icon-btn:hover,.dib-note .dib-icon-btn:focus-visible{opacity:1}
.dib-item-actions{display:flex;flex:none;align-items:center;gap:1px;margin:-1px -2px 0 0}
.dib-item-actions .dib-icon-btn{width:24px;height:24px}
.dib-item-actions .dib-chat-btn{display:inline-flex;width:auto;gap:4px;padding:0 6px;font-size:11.5px;font-weight:500;line-height:18px;white-space:nowrap}
.dib-icon-btn.is-copied{color:var(--dsw-alias-brand-primary)}
.dib-card.is-done .dib-item-actions{opacity:.72}
.dib-card.is-done .dib-item-actions:hover{opacity:1}
.dib-danger:focus-visible{color:var(--dsw-alias-state-error-primary)}
.dib-edit-box{display:flex;flex-direction:column;gap:5px;min-width:0}
.dib-edit-textarea{display:block;width:100%;min-width:0;margin:0;padding:0;border:0;border-radius:0;outline:0;resize:none;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;overflow:hidden;overflow-y:auto;max-height:280px}
.dib-edit-foot{display:flex;align-items:center;flex-wrap:wrap;gap:6px}
.dib-edit-hint{flex:1 1 100px;min-width:0;color:var(--dsw-alias-label-tertiary);font-size:10.5px;line-height:16px}
.dib-small-btn{display:inline-flex;align-items:center;justify-content:center;flex:none;height:25px;padding:0 8px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11.5px;font-weight:500;line-height:18px;white-space:nowrap;cursor:pointer}
.dib-small-btn.primary{border-color:transparent;background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-on-color)}
.dib-small-btn:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}
.dib-small-btn:disabled{opacity:.5;cursor:default}
.dib-done-toggle{display:flex;align-items:center;gap:6px;width:100%;margin-top:10px;padding:7px 4px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:11.5px;font-weight:500;line-height:18px;text-align:left;cursor:pointer}
.dib-done-toggle:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}
.dib-done-toggle .dib-chevron{flex:none;transition:transform 160ms ease}
.dib-done-toggle[aria-expanded="true"] .dib-chevron{transform:rotate(180deg)}
.dib-done-list{margin-top:7px}
.dib-groups{display:flex;flex-direction:column;gap:16px}
.dib-group-head{display:flex;align-items:center;gap:6px;min-width:0;margin-bottom:7px;padding:0 2px;color:var(--dsw-alias-label-secondary);font-size:12px;font-weight:600;line-height:18px}
.dib-group-folder{display:inline-grid;place-items:center;flex:none;color:var(--dsw-alias-label-tertiary)}
.dib-group-name{overflow:hidden;min-width:0;text-overflow:ellipsis;white-space:nowrap}
.dib-group-count{display:inline-grid;place-items:center;flex:none;min-width:17px;height:17px;padding:0 5px;border-radius:999px;background:var(--dsw-alias-button-primary-dimmed);color:var(--dsw-alias-label-secondary);font-size:10px;font-weight:600;line-height:1;font-variant-numeric:tabular-nums}
.dib-group-actions{display:flex;align-items:center;gap:4px;flex:none;min-width:0;margin-left:auto}
.dib-current-tag{flex:none;padding:1px 6px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:999px;background:var(--dsw-alias-card-tile-fill);color:var(--dsw-alias-label-secondary);font-size:10px;font-weight:500;line-height:16px}
.dib-group-add{display:inline-grid;place-items:center;flex:none;width:24px;height:24px;margin:-2px -2px -2px 0;padding:0;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;cursor:pointer;transition:background-color 120ms ease,color 120ms ease}
.dib-group-add[aria-expanded="true"]{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-state-business-primary)}
.dib-group-add:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.dib-group-add:disabled{opacity:.45;cursor:default}
.dib-group-quick{margin-bottom:8px;padding:8px 9px 7px;border:0.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-1);transition:border-color 120ms ease}
.dib-group-quick:focus-within{border-color:var(--dsw-alias-state-business-primary)}
.dib-quick-textarea{font-size:12.5px;line-height:19px}
.dib-quick-foot{display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin-top:5px}
.dib-quick-hint{flex:1 1 100px;min-width:0;color:var(--dsw-alias-label-tertiary);font-size:10.5px;line-height:16px}
.dib-empty{display:flex;flex-direction:column;align-items:center;gap:6px;padding:28px 12px 20px;text-align:center}
.dib-empty-art{display:grid;place-items:center;width:48px;height:48px;margin-bottom:4px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:16px;background:var(--dsw-alias-card-tile-fill);color:var(--dsw-alias-brand-primary)}
.dib-empty.title{font-size:13px;font-weight:600;line-height:20px;color:var(--dsw-alias-label-primary)}
.dib-empty.body{max-width:270px;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:19px;overflow-wrap:anywhere}
.dib-empty .dib-text-btn{margin-top:4px}
.dib-center{display:flex;flex:1 1 auto;align-items:center;justify-content:center;gap:8px;min-height:120px;padding:24px 8px;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px;text-align:center}
.dib-center-icon{display:inline-grid;place-items:center;flex:none;color:var(--dsw-alias-label-tertiary)}
.dib-center-stack{display:flex;flex-direction:column;align-items:center;gap:8px;max-width:270px}
.dib-center-title{color:var(--dsw-alias-label-primary);font-size:13px;font-weight:600;line-height:20px}
.dib-undo{position:absolute;right:12px;bottom:12px;left:12px;z-index:4;display:flex;align-items:center;gap:10px;padding:8px 10px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-toast-bg);color:var(--dsw-alias-toast-label);font-size:12px;line-height:18px}
.dib-undo-text{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dib-undo-btn{flex:none;padding:1px 4px;border:0;border-radius:var(--dsw-radius-xs);background:transparent;color:var(--dsw-alias-toast-action);font:inherit;font-size:12px;font-weight:600;line-height:18px;cursor:pointer}
.dib-undo-btn:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}
@media(hover:hover){
  .dib-icon-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
  .dib-icon-btn.dib-danger:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--dsw-alias-state-error-primary)}
  .dib-target-trigger:hover:not(:disabled){border-color:var(--dsw-alias-border-l3);background:var(--dsw-alias-interactive-bg-hover)}
  .dib-target-trigger.is-other:hover:not(:disabled){border-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-state-business-tertiary)}
  .dib-target-trigger[aria-expanded="true"]:hover:not(:disabled){border-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-bg-layer-2)}
  .dib-target-trigger.is-other[aria-expanded="true"]:hover:not(:disabled){background:var(--dsw-alias-state-business-tertiary)}
  .dib-target-clear:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
  .dib-group-add:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
  .dib-group-add[aria-expanded="true"]:hover:not(:disabled){color:var(--dsw-alias-state-business-primary)}
  .dib-tab:hover:not([aria-selected="true"]){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
  .dib-add-btn:hover:not(:disabled){background:var(--dsw-alias-button-primary-hover)}
  .dib-card:hover{border-color:var(--dsw-alias-border-l2);background:var(--dsw-alias-card-fill-hover)}
  .dib-card.is-done:hover{border-color:transparent;background:var(--dsw-alias-interactive-bg-hover)}
  .dib-check:hover:not(:disabled):not([aria-checked="true"]){border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-interactive-bg-hover)}
  .dib-small-btn:hover:not(:disabled),.dib-text-btn:hover{background:var(--dsw-alias-interactive-bg-hover)}
  .dib-small-btn.primary:hover:not(:disabled){background:var(--dsw-alias-button-primary-hover)}
  .dib-done-toggle:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}
  .dib-undo-btn:hover{text-decoration:underline}
  .dib-expand-btn:hover{text-decoration:underline}
  .dib-drag-handle:hover{color:var(--dsw-alias-label-primary)}
}
.dib-reminder{display:flex;align-items:flex-start;flex-wrap:wrap;gap:4px 6px;margin-top:5px;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px}
.dib-reminder-icon{display:inline-grid;place-items:center;flex:none;color:var(--dsw-alias-state-warn-primary)}
.dib-reminder-main{display:flex;align-items:center;flex-wrap:wrap;gap:2px 6px;flex:1 1 120px;min-width:0}
.dib-reminder-when{font-variant-numeric:tabular-nums;white-space:nowrap}
.dib-reminder-target{overflow:hidden;max-width:100%;color:var(--dsw-alias-label-tertiary);text-overflow:ellipsis;white-space:nowrap}
.dib-reminder-state{flex:none;padding:0 5px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:999px;color:var(--dsw-alias-label-tertiary);font-size:10px;line-height:15px}
.dib-reminder.is-ended,.dib-reminder.is-missing{opacity:.75}
.dib-reminder-actions{display:flex;align-items:center;gap:2px;flex:none;margin-left:auto}
.dib-reminder-actions .dib-text-btn{font-size:11px;line-height:16px}
.dib-reminder-editor{display:flex;flex-direction:column;gap:7px;margin-top:8px;padding:9px;border:0.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-1)}
.dib-reminder-editor-title{color:var(--dsw-alias-label-primary);font-size:12px;font-weight:600;line-height:18px}
.dib-reminder-field{display:flex;flex-direction:column;gap:3px;min-width:0}
.dib-reminder-field-label{color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px}
.dib-reminder-input,.dib-reminder-select{box-sizing:border-box;width:100%;min-width:0;height:28px;padding:0 6px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:18px}
.dib-reminder-input:focus-visible,.dib-reminder-select:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.dib-reminder-targets{display:flex;align-items:center;flex-wrap:wrap;gap:4px 12px}
.dib-reminder-radio{display:inline-flex;align-items:center;gap:4px;color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:18px;cursor:pointer}
.dib-reminder-radio input{margin:0;accent-color:var(--dsw-alias-brand-primary)}
.dib-reminder-hint{margin:0;color:var(--dsw-alias-label-tertiary);font-size:10.5px;line-height:16px}
.dib-reminder-error{color:var(--dsw-alias-state-error-primary);font-size:11px;line-height:16px}
.dib-reminder-editor-foot{display:flex;align-items:center;justify-content:flex-end;gap:6px}
    @media(prefers-reduced-motion:reduce){
      .dib-root *{transition:none!important}
      .dib-spin{animation:none}
    }
`

    function normalizeItems(payload) {
      if (!payload || !Array.isArray(payload.items)) throw new Error('Invalid board response')
      return payload.items
        .filter((item) => item !== null && typeof item === 'object' && typeof item.id === 'string' && typeof item.workspaceId === 'string' && typeof item.text === 'string')
        .map((item) => ({
          ...item,
          reminder: item.reminder && typeof item.reminder === 'object' && !Array.isArray(item.reminder) ? item.reminder : null,
          source: item.source && typeof item.source === 'object' && !Array.isArray(item.source) && typeof item.source.sessionId === 'string' ? item.source : null,
          chatSessionIds: Array.isArray(item.chatSessionIds) ? item.chatSessionIds.filter((id) => typeof id === 'string') : [],
          order: Number.isFinite(item.order) ? item.order : 0,
        }))
    }

    function compareOrder(a, b) {
      if (a.order !== b.order) return a.order - b.order
      return (b.createdAt || 0) - (a.createdAt || 0) || String(a.id).localeCompare(String(b.id))
    }

    /**
     * One shared reactive store for every mounted header button and panel.
     * Reads are latest-wins against queued mutations; writes run in order and
     * every successful response replaces the snapshot with the Host's truth.
     */
    function createBoardStore() {
      let snapshot = { phase: 'idle', items: [], scheduleAvailable: false, saving: false, refreshing: false, error: null }
      const listeners = new Set()
      let loadPromise = null
      let writeTail = Promise.resolve()
      let revision = 0
      let pendingOps = 0
      let lastLoadedAt = 0
      let started = false

      function emit(patch) {
        snapshot = Object.assign({}, snapshot, patch)
        for (const listener of Array.from(listeners)) listener()
      }

      async function request(method, body) {
        let response
        try {
          response = await fetch(API, {
            method,
            credentials: 'same-origin',
            cache: 'no-store',
            headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
            body: body === undefined ? undefined : JSON.stringify(body),
          })
        } catch (error) {
          throw new Error(error && error.message ? error.message : 'Network error')
        }
        let payload = null
        try {
          payload = await response.json()
        } catch {
          throw new Error('HTTP ' + response.status)
        }
        if (!response.ok || !payload || payload.ok !== true) {
          const message = payload && payload.error && typeof payload.error.message === 'string' ? payload.error.message : 'HTTP ' + response.status
          const error = new Error(message)
          error.status = response.status
          error.code = payload && payload.error && typeof payload.error.code === 'string' ? payload.error.code : ''
          throw error
        }
        return payload
      }

      function load(force) {
        if (loadPromise) return loadPromise
        if (!force && snapshot.phase === 'ready' && Date.now() - lastLoadedAt < 1500) return Promise.resolve()
        const startedWithRevision = revision
        const hadItems = snapshot.items.length > 0
        emit({
          phase: hadItems ? snapshot.phase : 'loading',
          refreshing: true,
          error: snapshot.error && snapshot.error.kind === 'load' ? null : snapshot.error,
        })
        loadPromise = (async () => {
          try {
            const payload = await request('GET')
            const items = normalizeItems(payload)
            if (revision !== startedWithRevision) {
              emit({ refreshing: false })
              return
            }
            lastLoadedAt = Date.now()
            emit({ phase: 'ready', items, scheduleAvailable: payload.scheduleAvailable === true, refreshing: false, error: null })
          } catch (error) {
            if (revision !== startedWithRevision) {
              emit({ refreshing: false })
              return
            }
            emit({
              phase: snapshot.items.length > 0 ? 'ready' : 'error',
              refreshing: false,
              error: { kind: 'load', message: error instanceof Error ? error.message : 'Load failed' },
            })
          } finally {
            loadPromise = null
          }
        })()
        return loadPromise
      }

      function refreshIfStale(maxAgeMs) {
        if (snapshot.phase === 'idle') return load(true)
        if (Date.now() - lastLoadedAt > maxAgeMs) return load(true)
        return Promise.resolve()
      }

      function dispatch(action) {
        revision += 1
        pendingOps += 1
        emit({ saving: true, error: null })
        const run = async () => {
          try {
            const payload = await request('POST', action)
            const items = normalizeItems(payload)
            revision += 1
            lastLoadedAt = Date.now()
            emit({ phase: 'ready', items, scheduleAvailable: payload.scheduleAvailable === true, error: null })
            return { ok: true }
          } catch (error) {
            const message = error instanceof Error ? error.message : 'Save failed'
            emit({ error: { kind: 'save', message } })
            return { ok: false, error: message, code: error && typeof error.code === 'string' ? error.code : '' }
          } finally {
            pendingOps -= 1
            emit({ saving: pendingOps > 0, error: snapshot.error || null })
          }
        }
        const result = writeTail.then(run, run)
        writeTail = result.then(() => undefined, () => undefined)
        return result
      }

      function subscribe(listener) {
        listeners.add(listener)
        if (!started) {
          started = true
          load(false)
        }
        return () => {
          listeners.delete(listener)
        }
      }

      return {
        getSnapshot() {
          return snapshot
        },
        subscribe,
        load,
        refreshIfStale,
        dispatch,
      }
    }

    const boardStore = createBoardStore()

    function useBoardState() {
      return useSyncExternalStore(boardStore.subscribe, boardStore.getSnapshot, boardStore.getSnapshot)
    }

    function useWorkspaceSnapshot(useWorkspaces) {
      return useWorkspaces((state) => state)
    }

    function workspacesOf(wsSnapshot) {
      return wsSnapshot && Array.isArray(wsSnapshot.items) ? wsSnapshot.items : EMPTY_WORKSPACES
    }

    function workspaceForSession(workspaces, sessionId) {
      if (typeof sessionId !== 'string') return undefined
      return workspaces.find((workspace) => Array.isArray(workspace.sessionIds) && workspace.sessionIds.includes(sessionId))
    }

    // Side chats are attached to their source's workspace. If the client list
    // has not caught up with that attachment, walk parentId back to the
    // project that owns the source conversation.
    function workspaceForSessionLineage(workspaces, sessionsById, sessionId) {
      let current = sessionId
      const seen = new Set()
      while (typeof current === 'string' && current.length > 0 && !seen.has(current)) {
        seen.add(current)
        const direct = workspaceForSession(workspaces, current)
        if (direct) return direct
        const entry = sessionsById && typeof sessionsById === 'object' ? sessionsById[current] : null
        current = entry && typeof entry.parentId === 'string' ? entry.parentId : ''
      }
      return undefined
    }

    function projectDisplayName(workspace) {
      if (!workspace) return ''
      const title = typeof workspace.title === 'string' ? workspace.title.trim() : ''
      if (title) return title
      const path = typeof workspace.path === 'string' ? workspace.path.trim() : ''
      if (!path) return ''
      const withoutTrailing = path.replace(/[\\/]+$/, '')
      const parts = withoutTrailing.split(/[\\/]/)
      return parts[parts.length - 1] || withoutTrailing
    }

    function itemProjectName(item, byId, t) {
      const workspace = byId.get(item.workspaceId)
      const current = projectDisplayName(workspace)
      if (current) return current
      if (typeof item.workspaceTitle === 'string' && item.workspaceTitle.trim()) return item.workspaceTitle.trim()
      const fromPath = projectDisplayName({ path: item.workspacePath })
      return fromPath || t('project.unknown')
    }

    function countPending(items, workspaceId) {
      let count = 0
      for (const item of items) {
        if (!item.done && item.workspaceId === workspaceId) count += 1
      }
      return count
    }

    function relativeTime(stamp, t, now) {
      const diff = Math.max(0, now - stamp)
      if (diff < 60 * 1000) return t('time.justNow')
      const minutes = Math.floor(diff / (60 * 1000))
      if (minutes < 60) return fill(t('time.minutesAgo'), { n: minutes })
      const hours = Math.floor(minutes / 60)
      if (hours < 24) return fill(t('time.hoursAgo'), { n: hours })
      const days = Math.floor(hours / 24)
      if (days < 7) return fill(t('time.daysAgo'), { n: days })
      try {
        const date = new Date(stamp)
        const options = { month: 'short', day: 'numeric' }
        if (date.getFullYear() !== new Date(now).getFullYear()) options.year = 'numeric'
        return new Intl.DateTimeFormat(undefined, options).format(date)
      } catch {
        return new Date(stamp).toLocaleDateString()
      }
    }

    function pad2(value) {
      return String(value).padStart(2, '0')
    }

    function toLocalDateTimeInput(stamp) {
      const date = new Date(stamp)
      return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate()) + 'T' + pad2(date.getHours()) + ':' + pad2(date.getMinutes())
    }

    function formatReminderWhen(stamp, t, now) {
      const ms = Date.parse(stamp)
      if (!Number.isFinite(ms)) return ''
      try {
        const date = new Date(ms)
        const options = { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }
        if (date.getFullYear() !== new Date(now).getFullYear()) options.year = 'numeric'
        return new Intl.DateTimeFormat(undefined, options).format(date)
      } catch {
        return new Date(ms).toLocaleString()
      }
    }

    function reminderErrorText(code, t) {
      if (code === 'INVALID_TIME') return t('reminder.errorTime')
      if (code === 'IDEA_DONE') return t('reminder.errorDone')
      if (code === 'WORKSPACE_NOT_FOUND') return t('reminder.errorWorkspace')
      if (code === 'INVALID_TARGET') return t('reminder.errorTarget')
      if (code === 'SCHEDULE_CONFLICT') return t('reminder.errorConflict')
      if (code === 'SCHEDULE_UNAVAILABLE') return t('reminder.unavailable')
      return t('reminder.errorGeneric')
    }

    function ReminderEditor({ item, t, saving, onClose, onSchedule, onUnschedule, currentSessionId }) {
      const existing = item.reminder || null
      const [targetKind, setTargetKind] = useState(existing && existing.targetKind === 'session' ? 'session' : 'new')
      const [sessionId, setSessionId] = useState(existing && existing.sessionId ? existing.sessionId : '')
      const [at, setAt] = useState(() => {
        const ms = existing && existing.at ? Date.parse(existing.at) : NaN
        return toLocalDateTimeInput(Number.isFinite(ms) && ms > Date.now() ? ms : Date.now() + 60 * 60 * 1000)
      })
      const [sessions, setSessions] = useState([])
      const [sessionsPhase, setSessionsPhase] = useState('idle')
      const [error, setError] = useState('')
      const [busy, setBusy] = useState(false)
      const inputRef = useRef(null)
      const radioName = useId()

      useEffect(() => {
        if (inputRef.current) inputRef.current.focus()
      }, [])

      useEffect(() => {
        if (targetKind !== 'session') return undefined
        let cancelled = false
        setSessionsPhase('loading')
        fetch(API + '/sessions?workspaceId=' + encodeURIComponent(item.workspaceId), { credentials: 'same-origin', cache: 'no-store' })
          .then(async (response) => {
            const payload = await response.json().catch(() => null)
            if (!response.ok || !payload || payload.ok !== true) throw new Error('Sessions unavailable')
            return Array.isArray(payload.sessions) ? payload.sessions : []
          })
          .then((list) => {
            if (cancelled) return
            setSessions(list.filter((entry) => entry && typeof entry.sessionId === 'string'))
            setSessionsPhase('ready')
          })
          .catch(() => {
            if (cancelled) return
            setSessionsPhase('error')
          })
        return () => { cancelled = true }
      }, [targetKind, item.workspaceId])

      const options = sessions.slice()
      if (sessionId && !options.some((entry) => entry.sessionId === sessionId)) {
        options.unshift({ sessionId, title: existing && existing.sessionId === sessionId && existing.sessionTitle ? existing.sessionTitle : '' })
      }

      useEffect(() => {
        if (targetKind !== 'session' || sessionsPhase !== 'ready') return
        if (sessionId && options.some((entry) => entry.sessionId === sessionId)) return
        const preferred = currentSessionId && options.some((entry) => entry.sessionId === currentSessionId)
          ? currentSessionId
          : (options.length > 0 ? options[0].sessionId : '')
        if (preferred && preferred !== sessionId) setSessionId(preferred)
      }, [targetKind, sessionsPhase, sessions, sessionId, currentSessionId])

      async function submit() {
        if (busy || saving) return
        const atMs = at ? new Date(at).getTime() : NaN
        if (!Number.isFinite(atMs)) {
          setError(t('reminder.errorTime'))
          return
        }
        if (atMs <= Date.now()) {
          setError(t('reminder.errorPast'))
          return
        }
        if (targetKind === 'session' && !sessionId) {
          setError(t('reminder.errorTarget'))
          return
        }
        setBusy(true)
        setError('')
        try {
          const selected = options.find((entry) => entry.sessionId === sessionId)
          const result = await onSchedule(item, {
            at: new Date(atMs).toISOString(),
            targetKind: targetKind === 'session' ? 'session' : 'new',
            sessionId: targetKind === 'session' ? sessionId : '',
            sessionTitle: targetKind === 'session' && selected && typeof selected.title === 'string' ? selected.title : '',
          })
          if (result && result.ok) onClose()
          else setError(reminderErrorText(result && result.code, t))
        } finally {
          setBusy(false)
        }
      }

      async function remove() {
        if (busy || saving) return
        setBusy(true)
        setError('')
        try {
          const result = await onUnschedule(item)
          if (result && result.ok) onClose()
          else setError(reminderErrorText(result && result.code, t))
        } finally {
          setBusy(false)
        }
      }

      const disabled = busy || saving
      return h('div', { className: 'dib-reminder-editor', role: 'group', 'aria-label': t('reminder.title') },
        h('div', { className: 'dib-reminder-editor-title' }, existing ? t('reminder.edit') : t('reminder.action')),
        h('label', { className: 'dib-reminder-field' },
          h('span', { className: 'dib-reminder-field-label' }, t('reminder.timeLabel')),
          h('input', {
            ref: inputRef, type: 'datetime-local', className: 'dib-reminder-input', value: at, disabled, required: true, step: 60,
            onChange: (event) => { setAt(event.target.value); setError('') },
          }),
        ),
        h('div', { className: 'dib-reminder-field' },
          h('span', { className: 'dib-reminder-field-label' }, t('reminder.targetLabel')),
          h('div', { className: 'dib-reminder-targets', role: 'radiogroup', 'aria-label': t('reminder.targetLabel') },
            h('label', { className: 'dib-reminder-radio' },
              h('input', { type: 'radio', name: radioName, checked: targetKind === 'new', disabled, onChange: () => { setTargetKind('new'); setError('') } }),
              h('span', null, t('reminder.targetNew')),
            ),
            h('label', { className: 'dib-reminder-radio' },
              h('input', { type: 'radio', name: radioName, checked: targetKind === 'session', disabled, onChange: () => { setTargetKind('session'); setError('') } }),
              h('span', null, t('reminder.targetSession')),
            ),
          ),
          targetKind === 'new'
            ? h('p', { className: 'dib-reminder-hint' }, t('reminder.targetNewHint'))
            : sessionsPhase === 'loading'
              ? h('p', { className: 'dib-reminder-hint', role: 'status' }, t('reminder.sessionLoading'))
              : sessionsPhase === 'error'
                ? h('p', { className: 'dib-reminder-error', role: 'alert' }, t('reminder.sessionLoadFailed'))
                : options.length === 0
                  ? h('p', { className: 'dib-reminder-hint' }, t('reminder.sessionEmpty'))
                  : h('select', {
                      className: 'dib-reminder-select', 'aria-label': t('reminder.sessionSelectLabel'), value: sessionId, disabled,
                      onChange: (event) => { setSessionId(event.target.value); setError('') },
                    }, options.map((entry) => h('option', { key: entry.sessionId, value: entry.sessionId }, (typeof entry.title === 'string' && entry.title.trim()) || t('reminder.untitledSession')))),
        ),
        error ? h('div', { className: 'dib-reminder-error', role: 'alert' }, error) : null,
        h('div', { className: 'dib-reminder-editor-foot' },
          existing ? h('button', { type: 'button', className: 'dib-text-btn', disabled, onClick: remove }, t('reminder.remove')) : null,
          h('button', { type: 'button', className: 'dib-text-btn', disabled, onClick: onClose }, t('item.cancel')),
          h('button', { type: 'button', className: 'dib-small-btn primary', disabled: disabled || !at, onClick: submit }, t('reminder.submit')),
        ),
      )
    }

    function IdeaItem({ item, t, now, saving, scheduleAvailable, currentSessionId, onToggle, onEdit, onDelete, onSchedule, onUnschedule, onMoveByOffset, onDragStart, onDragEnd, dragLabel, dragBlocked, onDragBlockedClick, onDragOverCard, dropIndicator, dragging, onChat, chatBusy, linkedIdeas, originExists, onJumpToIdea, onRemoveNote }) {
      const [editing, setEditing] = useState(false)
      const [expanded, setExpanded] = useState(false)
      const [overflowing, setOverflowing] = useState(false)
      const [value, setValue] = useState(item.text)
      const editRef = useRef(null)
      const editSavingRef = useRef(false)
      const itemRef = useRef(null)
      const textRef = useRef(null)
      const restoreEditFocus = useRef(false)
      const editComposing = useRef(false)
      const [copyFeedback, setCopyFeedback] = useState('')
      const [reminderOpen, setReminderOpen] = useState(false)
      const [linksOpen, setLinksOpen] = useState(false)
      const [notesOpen, setNotesOpen] = useState(false)
      const copyTimerRef = useRef(null)
      const copyRequestRef = useRef(0)
      const textId = useId()

      useEffect(() => () => {
        copyRequestRef.current += 1
        if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
      }, [])

      useEffect(() => {
        if (!editing) {
          if (restoreEditFocus.current) {
            restoreEditFocus.current = false
            if (itemRef.current) itemRef.current.focus()
          }
          return
        }
        const element = editRef.current
        if (element) {
          element.focus()
          const end = element.value.length
          try { element.setSelectionRange(end, end) } catch {}
        }
      }, [editing])

      useEffect(() => {
        if (!editing) return
        const element = editRef.current
        if (!element) return
        element.style.height = 'auto'
        if (element.scrollHeight > 0) element.style.height = element.scrollHeight + 'px'
      }, [editing, value])

      // Capture the click before focus moves. Clicking any part of the board
      // outside the editor is a "finish" gesture: save the draft and leave edit
      // mode, even when the clicked surface is not focusable and would not
      // reliably fire a textarea blur.
      useEffect(() => {
        if (!editing) return undefined
        function onDocumentPointerDown(event) {
          const box = editRef.current && editRef.current.parentElement
          if (!box) return
          const target = event.target
          if (target && typeof box.contains === 'function' && box.contains(target)) return
          void saveEdit(false)
        }
        document.addEventListener('pointerdown', onDocumentPointerDown, true)
        return () => document.removeEventListener('pointerdown', onDocumentPointerDown, true)
      }, [editing, value, saving])

      useEffect(() => {
        if (editing || expanded) return undefined
        const element = textRef.current
        if (!element) return undefined
        function measure() {
          if (textRef.current) setOverflowing(textRef.current.scrollHeight > textRef.current.clientHeight + 1)
        }
        measure()
        if (typeof ResizeObserver === 'function') {
          const observer = new ResizeObserver(measure)
          observer.observe(element)
          return () => observer.disconnect()
        }
        return undefined
      }, [editing, expanded, item.text])

      function beginEdit() {
        if (saving) return
        setValue(item.text)
        setExpanded(false)
        setEditing(true)
      }

      function cancelEdit(restoreFocus = true) {
        if (saving) return
        restoreEditFocus.current = restoreFocus
        setEditing(false)
        setValue(item.text)
      }

      async function saveEdit(restoreFocus = true) {
        if (saving || editSavingRef.current) return
        const next = value.trim()
        if (!next) return
        if (next === item.text) {
          restoreEditFocus.current = restoreFocus
          setExpanded(false)
          setEditing(false)
          return
        }
        editSavingRef.current = true
        let ok = false
        try {
          ok = await onEdit(item, next)
        } finally {
          editSavingRef.current = false
        }
        if (ok) {
          restoreEditFocus.current = restoreFocus
          setExpanded(false)
          setEditing(false)
        }
      }

      // Leaving the textarea by clicking the surrounding UI saves the draft by
      // default, just like Enter does. Moving focus to a button inside the
      // editor is not a save/close gesture; those buttons handle their own click.
      function onEditBlur(event) {
        if (saving || editSavingRef.current) return
        const box = event.currentTarget.parentElement
        if (event.relatedTarget && box && box.contains(event.relatedTarget)) return
        if (!value.trim()) {
          cancelEdit(false)
          return
        }
        void saveEdit(false)
      }

      function onEditKeyDown(event) {
        if (event.key === 'Escape') {
          event.preventDefault()
          cancelEdit()
          return
        }
        if (event.key !== 'Enter' || event.shiftKey) return
        if (editComposing.current || (event.nativeEvent && event.nativeEvent.isComposing) || event.keyCode === 229) return
        event.preventDefault()
        saveEdit()
      }

      async function copyIdea() {
        const request = ++copyRequestRef.current
        const click = ++latestCopyClick
        const ok = await copyToClipboard(item.text)
        if (request !== copyRequestRef.current || click !== latestCopyClick) return
        if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
        setCopyFeedback(ok ? 'ok' : 'fail')
        copyTimerRef.current = setTimeout(() => {
          copyTimerRef.current = null
          setCopyFeedback('')
        }, ok ? COPY_FEEDBACK_MS : COPY_FAIL_FEEDBACK_MS)
      }

      function onItemKeyDown(event) {
        if (event.defaultPrevented) return
        if ((event.key === 'Enter' || event.key === 'F2') && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
          if (event.target !== event.currentTarget) return
          event.preventDefault()
          beginEdit()
          return
        }
        if (event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
          if (event.target !== event.currentTarget || typeof onMoveByOffset !== 'function') return
          event.preventDefault()
          onMoveByOffset(item, event.key === 'ArrowUp' ? -1 : 1)
          return
        }
        if (event.altKey || event.shiftKey) return
        if (!event.ctrlKey && !event.metaKey) return
        if (String(event.key).toLowerCase() !== 'c') return
        const target = event.target
        if (target && typeof target.closest === 'function' && target.closest('textarea,input,button')) return
        if (hasSelectedText()) return
        event.preventDefault()
        copyIdea()
      }

      function onTextDoubleClick() {
        if (saving || editing) return
        beginEdit()
      }

      const itemClass = cx('dib-card', item.done && 'is-done', dragging && 'is-dragging', dropIndicator === 'before' && 'is-drop-before', dropIndicator === 'after' && 'is-drop-after')
      const controlText = itemExcerpt(item.text) || t('item.untitled')
      const named = (action) => fill(t('item.named'), { action, text: controlText })
      const doneLabel = named(item.done ? t('item.markUndone') : t('item.markDone'))
      const copyTitle = copyFeedback === 'ok' ? t('item.copied') : copyFeedback === 'fail' ? t('item.copyFailed') : fill(t('item.copyWithShortcut'), { shortcut: COPY_SHORTCUT })
      const copyAction = copyFeedback === 'ok' ? t('item.copied') : t('item.copy')
      const reminder = item.reminder || null
      const reminderSummary = reminder ? h('div', { className: cx('dib-reminder', reminder.state && 'is-' + reminder.state) },
        h('span', { className: 'dib-reminder-icon' }, h(Icon, { name: 'clock', size: 13 })),
        h('div', { className: 'dib-reminder-main' },
          h('span', { className: 'dib-reminder-when', title: reminder.at || '' }, formatReminderWhen(reminder.at, t, now)),
          h('span', { className: 'dib-reminder-target' }, reminder.targetKind === 'session'
            ? fill(t('reminder.sendToSession'), { title: reminder.sessionTitle || t('reminder.untitledSession') })
            : t('reminder.targetNew')),
          reminder.state === 'sent' ? h('span', { className: 'dib-reminder-state' }, t('reminder.sent')) : null,
          reminder.state === 'paused' ? h('span', { className: 'dib-reminder-state' }, t('reminder.paused')) : null,
          reminder.state === 'ended' ? h('span', { className: 'dib-reminder-state' }, t('reminder.ended')) : null,
          reminder.state === 'missing' ? h('span', { className: 'dib-reminder-state' }, t('reminder.missing')) : null,
        ),
      ) : null
      const source = item.source && typeof item.source === 'object' ? item.source : null
      const sourceTitle = source
        ? [source.fromIdeaText ? fill(t('source.fromIdea'), { text: source.fromIdeaText }) : '', source.sessionTitle, source.sessionId, source.turn ? fill(t('source.turn'), { turn: source.turn }) : '', source.messageKind, source.messageKey].filter(Boolean).join(' · ')
        : ''
      const originText = source && source.fromIdeaId ? source.fromIdeaText || source.fromIdeaId : ''
      const originChildren = source && source.fromIdeaId
        ? [
            h('span', { className: 'dib-source-icon' }, h(Icon, { name: 'bulb', size: 11 })),
            h('span', { className: 'dib-source-text' }, fill(t('source.fromIdea'), { text: chatTitleSummary(originText) || t('item.untitled') })),
          ]
        : []
      const originSummary = source && source.fromIdeaId
        ? (originExists !== false && typeof onJumpToIdea === 'function'
            ? h('button', {
                type: 'button', className: 'dib-item-source dib-source-link',
                title: fill(t('linked.originalOpen'), { text: originText }),
                onClick: () => onJumpToIdea(source.fromIdeaId),
              }, ...originChildren)
            : h('div', {
                className: 'dib-item-source',
                title: [originText, originExists === false ? t('linked.originalGone') : ''].filter(Boolean).join(' · '),
              }, ...originChildren, originExists === false ? h('span', { className: 'dib-source-turn' }, t('linked.originalGone')) : null))
        : null
      const sourceSummary = source ? h('div', { className: 'dib-item-source', title: sourceTitle },
        h('span', { className: 'dib-source-icon' }, h(Icon, { name: 'chat', size: 11 })),
        h('span', { className: 'dib-source-text' }, fill(t('source.fromSession'), { title: source.sessionTitle || t('reminder.untitledSession') })),
        source.turn ? h('span', { className: 'dib-source-turn' }, fill(t('source.turn'), { turn: source.turn })) : null,
      ) : null
      const linked = Array.isArray(linkedIdeas) ? linkedIdeas : []
      const linkedSummary = linked.length > 0 && typeof onJumpToIdea === 'function'
        ? h('div', { className: 'dib-linked' },
            h('button', {
              type: 'button', className: 'dib-linked-toggle', 'aria-expanded': linksOpen ? 'true' : 'false',
              title: t('linked.toggle'), onClick: () => setLinksOpen((open) => !open),
            },
              h(Icon, { name: 'bulb', size: 11 }),
              h('span', null, fill(t('linked.count'), { count: linked.length })),
              h('span', { className: 'dib-linked-chevron', 'aria-hidden': 'true' }, h(Icon, { name: 'chevron', size: 10 })),
            ),
            linksOpen ? h('ul', { className: 'dib-linked-list' },
              linked.map((idea) => h('li', { key: idea.id },
                h('button', {
                  type: 'button', className: 'dib-linked-item', title: idea.text,
                  'aria-label': fill(t('linked.open'), { text: chatTitleSummary(idea.text) || t('item.untitled') }),
                  onClick: () => onJumpToIdea(idea.id),
                },
                  h('span', { className: 'dib-linked-text' }, chatTitleSummary(idea.text) || t('item.untitled')),
                  idea.done ? h('span', { className: 'dib-linked-done' }, t('linked.done')) : null,
                ),
              )),
            ) : null,
          )
        : null
      const notes = Array.isArray(item.notes) ? item.notes : []
      const notesSummary = notes.length > 0
        ? h('div', { className: 'dib-notes' },
            h('button', {
              type: 'button', className: 'dib-notes-toggle', 'aria-expanded': notesOpen ? 'true' : 'false',
              title: t('notes.toggle'), onClick: () => setNotesOpen((open) => !open),
            },
              h(Icon, { name: 'quote', size: 11 }),
              h('span', null, fill(t('notes.count'), { count: notes.length })),
              h('span', { className: 'dib-linked-chevron', 'aria-hidden': 'true' }, h(Icon, { name: 'chevron', size: 10 })),
            ),
            notesOpen ? h('ul', { className: 'dib-notes-list' },
              notes.map((note) => h('li', { key: note.id, className: 'dib-note' },
                h('span', { className: 'dib-note-mark', 'aria-hidden': 'true' }, '“'),
                h('span', { className: 'dib-note-text' }, note.text),
                typeof onRemoveNote === 'function'
                  ? h('button', {
                      type: 'button', className: 'dib-icon-btn', title: t('notes.remove'),
                      'aria-label': fill(t('notes.removeTitle'), { text: chatTitleSummary(note.text) || t('item.untitled') }),
                      disabled: saving, onClick: () => onRemoveNote(item, note),
                    }, h(Icon, { name: 'close', size: 11, strokeWidth: 2 }))
                  : null,
              )),
            ) : null,
          )
        : null

      if (editing) {
        return h('li', { ref: itemRef, className: itemClass, 'data-idea-id': item.id },
          h('button', {
            type: 'button', className: 'dib-check', role: 'checkbox', 'aria-checked': item.done ? 'true' : 'false',
            'aria-label': doneLabel, title: item.done ? t('item.markUndone') : t('item.markDone'),
            disabled: saving, onClick: () => onToggle(item),
          }, item.done ? h(Icon, { name: 'check', size: 12, strokeWidth: 2.6 }) : null),
          h('div', { className: 'dib-item-main' },
            h('div', { className: 'dib-edit-box' },
              h('textarea', {
                ref: editRef, className: 'dib-edit-textarea', rows: 1, value, maxLength: MAX_TEXT_LENGTH, disabled: saving,
                'aria-label': named(t('item.editAria')), placeholder: t('item.editPlaceholder'),
                onChange: (event) => setValue(event.target.value),
                onKeyDown: onEditKeyDown,
                onBlur: onEditBlur,
                onCompositionStart: () => { editComposing.current = true },
                onCompositionEnd: () => { editComposing.current = false },
              }),
              h('div', { className: 'dib-edit-foot' },
                h('span', { className: 'dib-edit-hint' }, t('item.editHint')),
              ),
            ),
          ),
        )
      }

      const stamp = new Date(item.createdAt)
      const dragHandle = !item.done && typeof onDragStart === 'function' ? h('button', {
        type: 'button', className: cx('dib-drag-handle', dragBlocked && 'is-blocked'),
        title: dragBlocked ? t('drag.blocked') : (dragLabel || t('drag.reorder')),
        'aria-label': dragBlocked ? t('drag.blocked') : (dragLabel || t('drag.reorder')),
        'aria-disabled': dragBlocked ? 'true' : undefined,
        draggable: !dragBlocked && !saving,
        onDragStart: (event) => onDragStart(event, item),
        onDragEnd,
        onClick: dragBlocked && typeof onDragBlockedClick === 'function' ? (event) => { event.stopPropagation(); onDragBlockedClick() } : undefined,
      }, h(Icon, { name: 'grip', size: 14 })) : null
      return h('li', {
        ref: itemRef, className: itemClass, 'data-idea-id': item.id,
        tabIndex: 0, 'aria-keyshortcuts': 'Control+C Meta+C', onKeyDown: onItemKeyDown, onDragOver: onDragOverCard,
      },
        dragHandle,
        h('button', {
          type: 'button', className: 'dib-check', role: 'checkbox', 'aria-checked': item.done ? 'true' : 'false',
          'aria-label': doneLabel, title: item.done ? t('item.markUndone') : t('item.markDone'),
          disabled: saving, onClick: () => onToggle(item),
        }, item.done ? h(Icon, { name: 'check', size: 12, strokeWidth: 2.6 }) : null),
        h('div', { className: 'dib-item-main' },
          h('div', {
            ref: textRef, id: textId, className: cx('dib-item-text', 'is-editable', !expanded && 'is-collapsed'),
            title: t('item.clickToEdit'), onDoubleClick: onTextDoubleClick,
          }, item.text),
          overflowing ? h('button', {
            type: 'button', className: 'dib-expand-btn', 'aria-expanded': expanded ? 'true' : 'false', 'aria-controls': textId,
            onClick: (event) => { event.stopPropagation(); setExpanded((open) => !open) },
          }, t(expanded ? 'item.collapse' : 'item.expand')) : null,
          h('div', { className: 'dib-item-meta' },
            h('time', { className: 'dib-item-time', dateTime: Number.isFinite(item.createdAt) ? stamp.toISOString() : undefined, title: Number.isFinite(item.createdAt) ? stamp.toLocaleString() : undefined },
              Number.isFinite(item.createdAt) ? relativeTime(item.createdAt, t, now) : '',
            ),
            h('span', { className: cx('dib-copy-status', copyFeedback === 'fail' && 'is-error'), role: 'status', 'aria-live': 'polite' },
              copyFeedback === 'ok' ? t('item.copySuccess') : copyFeedback === 'fail' ? t('item.copyFailed') : '',
            ),
          ),
          originSummary,
          sourceSummary,
          linkedSummary,
          notesSummary,
          reminder ? reminderSummary : null,
          reminderOpen ? h(ReminderEditor, {
            item, t, saving, currentSessionId,
            onClose: () => setReminderOpen(false),
            onSchedule, onUnschedule,
          }) : null,
        ),
        h('div', { className: 'dib-item-actions' },
          typeof onChat === 'function' ? h('button', {
            type: 'button', className: 'dib-icon-btn dib-chat-btn',
            title: chatBusy ? t('item.chatBusy') : t('item.chat'),
            'aria-label': named(chatBusy ? t('item.chatBusy') : t('item.chat')),
            disabled: saving || chatBusy,
            onClick: () => onChat(item),
          }, h(Icon, { name: 'chat', size: 13 }), h('span', null, t('item.chat'))) : null,
          h('button', {
            type: 'button', className: 'dib-icon-btn',
            title: reminder ? t('reminder.edit') : (scheduleAvailable ? t('reminder.action') : t('reminder.unavailable')),
            'aria-label': named(reminder ? t('reminder.edit') : t('reminder.action')),
            'aria-expanded': reminderOpen ? 'true' : 'false',
            disabled: saving || item.done || !scheduleAvailable,
            onClick: () => setReminderOpen((open) => !open),
          }, h(Icon, { name: 'clock', size: 14 })),
          h('button', { type: 'button', className: cx('dib-icon-btn', copyFeedback === 'ok' && 'is-copied'), title: copyTitle, 'aria-label': named(copyAction), onClick: copyIdea }, h(Icon, { name: copyFeedback === 'ok' ? 'check' : 'copy', size: 14 })),
          h('button', { type: 'button', className: 'dib-icon-btn dib-danger', title: t('item.delete'), 'aria-label': named(t('item.delete')), disabled: saving, onClick: () => onDelete(item) }, h(Icon, { name: 'trash', size: 14 })),
        ),
      )
    }

    function EmptyState({ icon, title, body, actionLabel, onAction }) {
      return h('div', { className: 'dib-empty' },
        h('span', { className: 'dib-empty-art' }, h(Icon, { name: icon, size: 24, strokeWidth: 1.7 })),
        h('div', { className: 'dib-empty title' }, title),
        h('div', { className: 'dib-empty body' }, body),
        actionLabel && onAction ? h('button', { type: 'button', className: 'dib-text-btn', onClick: onAction }, actionLabel) : null,
      )
    }

    function ProjectPicker({ choices, value, currentId, label, disabled, t, onSelect }) {
      const [open, setOpen] = useState(false)
      const [query, setQuery] = useState('')
      const [activeIndex, setActiveIndex] = useState(0)
      const rootRef = useRef(null)
      const triggerRef = useRef(null)
      const inputRef = useRef(null)
      const listRef = useRef(null)
      const baseId = useId()
      const resultsId = baseId + '-project-options'
      const optionId = (index) => baseId + '-project-option-' + index
      const filtered = useMemo(() => filterProjectChoices(choices, query), [choices, query])
      const active = filtered.length > 0 ? Math.min(Math.max(activeIndex, 0), filtered.length - 1) : -1
      const activeChoice = active >= 0 ? filtered[active] : null
      const selected = choices.find((choice) => choice.id === value)
      const triggerName = selected ? selected.name : label
      const isOther = !!currentId && !!selected && selected.id !== currentId
      const triggerTitle = selected && selected.path ? selected.path : triggerName

      useEffect(() => {
        if (!open) return undefined
        const input = inputRef.current
        if (input) {
          input.focus()
          input.select()
        }
        return undefined
      }, [open])

      useEffect(() => {
        if (!open || typeof document === 'undefined') return undefined
        function onPointerDown(event) {
          const root = rootRef.current
          if (root && !root.contains(event.target)) {
            setOpen(false)
            setQuery('')
            setActiveIndex(0)
          }
        }
        document.addEventListener('pointerdown', onPointerDown, true)
        return () => document.removeEventListener('pointerdown', onPointerDown, true)
      }, [open])

      useEffect(() => {
        if (!disabled || !open) return
        setOpen(false)
        setQuery('')
        setActiveIndex(0)
      }, [disabled, open])

      useEffect(() => {
        if (!open) return
        const node = listRef.current
        if (!node) return
        const current = node.querySelector('[data-active="true"]')
        if (current && typeof current.scrollIntoView === 'function') {
          current.scrollIntoView({ block: 'nearest' })
        }
      }, [open, active, filtered.length])

      function resetMenu() {
        setQuery('')
        setActiveIndex(0)
      }

      function toggleMenu() {
        if (disabled) return
        if (open) {
          setOpen(false)
          resetMenu()
          return
        }
        const selectedIndex = choices.findIndex((choice) => choice.id === value)
        setQuery('')
        setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0)
        setOpen(true)
      }

      function closeToTrigger() {
        setOpen(false)
        resetMenu()
        requestAnimationFrame(() => {
          if (triggerRef.current) triggerRef.current.focus()
        })
      }

      function changeQuery(next) {
        setQuery(next)
        setActiveIndex(0)
      }

      function choose(choice) {
        if (!choice) return
        setOpen(false)
        resetMenu()
        onSelect(choice.id)
      }

      function clearQuery() {
        changeQuery('')
        requestAnimationFrame(() => {
          if (inputRef.current) inputRef.current.focus()
        })
      }

      function onSearchKeyDown(event) {
        if ((event.nativeEvent && event.nativeEvent.isComposing) || event.keyCode === 229) return
        const key = event.key
        if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Home' || key === 'End') {
          if (filtered.length === 0) return
          event.preventDefault()
          if (key === 'Home') setActiveIndex(0)
          else if (key === 'End') setActiveIndex(filtered.length - 1)
          else if (key === 'ArrowDown') setActiveIndex((active + 1) % filtered.length)
          else setActiveIndex(active <= 0 ? filtered.length - 1 : active - 1)
          return
        }
        if (key === 'Enter' && activeChoice) {
          event.preventDefault()
          choose(activeChoice)
        }
      }

      function onPickerKeyDown(event) {
        if (event.key !== 'Escape' || !open) return
        if ((event.nativeEvent && event.nativeEvent.isComposing) || event.keyCode === 229) return
        event.preventDefault()
        event.stopPropagation()
        closeToTrigger()
      }

      function onPickerBlur(event) {
        const next = event.relatedTarget
        if (next && event.currentTarget.contains(next)) return
        if (open) {
          setOpen(false)
          resetMenu()
        }
      }

      return h('div', { className: 'dib-target-picker', ref: rootRef, onBlur: onPickerBlur, onKeyDown: onPickerKeyDown },
        h('button', {
          type: 'button', ref: triggerRef, className: cx('dib-target-trigger', isOther && 'is-other'),
          'aria-haspopup': 'listbox', 'aria-expanded': open ? 'true' : 'false', 'aria-controls': open ? resultsId : undefined,
          'aria-label': fill(t('capture.targetAria'), { project: triggerName }),
          title: triggerTitle, disabled,
          onClick: toggleMenu,
        },
          h('span', { className: 'dib-target-trigger-label' }, triggerName),
          h('span', { className: 'dib-target-chevron', 'aria-hidden': 'true' }, h(Icon, { name: 'chevron', size: 12, strokeWidth: 2 })),
        ),
        open ? h('div', { className: 'dib-target-menu' },
          h('div', { className: 'dib-target-search' },
            h('span', { className: 'dib-target-search-icon', 'aria-hidden': 'true' }, h(Icon, { name: 'search', size: 13 })),
            h('input', {
              ref: inputRef, type: 'text', className: 'dib-target-input', value: query, maxLength: 200,
              placeholder: t('capture.searchPlaceholder'), 'aria-label': t('capture.searchAria'),
              role: 'combobox', 'aria-expanded': 'true', 'aria-controls': resultsId, 'aria-autocomplete': 'list',
              'aria-activedescendant': activeChoice ? optionId(active) : undefined,
              autoComplete: 'off', spellCheck: false,
              onChange: (event) => changeQuery(event.target.value), onKeyDown: onSearchKeyDown,
            }),
            query ? h('button', {
              type: 'button', className: 'dib-target-clear', title: t('capture.clearSearch'),
              'aria-label': t('capture.clearSearch'), onClick: clearQuery,
            }, h(Icon, { name: 'close', size: 12, strokeWidth: 2 })) : null,
          ),
          h('span', { className: 'dib-sr-only', role: 'status', 'aria-live': 'polite' },
            query ? (filtered.length > 0 ? fill(t('capture.matchCount'), { n: filtered.length }) : t('capture.noMatches')) : '',
          ),
          h('div', {
            className: 'dib-target-results', ref: listRef, role: 'listbox', id: resultsId,
            'aria-label': t('capture.projectListAria'),
          },
            filtered.length === 0
              ? h('div', { className: 'dib-target-empty' }, t('capture.noMatches'))
              : filtered.map((choice, index) => {
                const isActive = index === active
                const isSelected = choice.id === value
                return h('div', {
                  key: choice.id, id: optionId(index), role: 'option', 'aria-selected': isSelected ? 'true' : 'false',
                  'data-active': isActive ? 'true' : 'false', className: cx('dib-target-option', isActive && 'is-active'),
                  onMouseEnter: () => setActiveIndex(index),
                  onMouseDown: (event) => event.preventDefault(),
                  onClick: () => choose(choice),
                },
                  h('span', { className: 'dib-target-option-text' },
                    h('span', { className: 'dib-target-option-line' },
                      h('span', { className: 'dib-target-option-name' }, choice.name),
                      choice.id === currentId ? h('span', { className: 'dib-target-current' }, t('group.current')) : null,
                    ),
                    choice.path ? h('span', { className: 'dib-target-option-path' }, choice.path) : null,
                  ),
                  isSelected ? h('span', { className: 'dib-target-option-check', 'aria-hidden': 'true' }, h(Icon, { name: 'check', size: 13, strokeWidth: 2.4 })) : null,
                )
              }),
          ),
        ) : null,
      )
    }

    function HeaderButton({ sessionId, t, useWorkspaces }) {
      const state = useBoardState()
      const wsSnapshot = useWorkspaceSnapshot(useWorkspaces)
      const workspace = workspaceForSession(workspacesOf(wsSnapshot), sessionId)
      const project = projectDisplayName(workspace)
      const count = workspace ? countPending(state.items, workspace.workspaceId) : 0
      const aria = project
        ? fill(t('header.ariaProject'), { project, n: count })
        : t('header.aria')
      const title = project
        ? fill(t('header.tooltipProject'), { project })
        : t('header.tooltip')

      function openBoard() {
        try {
          // Let the sidebar service open (and expand to) our registered page.
          const opened = sidebarOpen
          if (opened) opened()
        } catch (error) {
          console.error('[dsh-idea-board] could not open the panel', error)
        }
      }

      return h(React.Fragment, null,
        h('style', null, HEADER_CSS),
        h('button', { type: 'button', className: 'dib-quick-btn', title, 'aria-label': aria, onClick: openBoard },
          h('span', { className: 'dib-quick-icon' }, h(Icon, { name: 'bulb', size: 15, strokeWidth: 1.9 })),
          h('span', { className: 'dib-quick-label' }, t('header.button')),
          count > 0 ? h('span', { className: 'dib-quick-count', 'aria-hidden': 'true' }, count > 99 ? '99+' : String(count)) : null,
        ),
      )
    }

    const SELECTION_CSS = `
.dib-capture-action{display:inline-flex;align-items:center;gap:4px;height:28px;padding:0 10px;border:0;border-inline-start:0.5px solid var(--dsw-alias-border-l3);border-radius:0;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;font-weight:500;line-height:18px;white-space:nowrap;cursor:pointer}
.dib-capture-action:disabled{opacity:.6;cursor:default}
.dib-capture-action:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}
@media(hover:hover){.dib-capture-action:hover:not(:disabled){background:var(--dsw-alias-button-floating-hover)}}
.dib-capture-actions{display:inline-flex;align-items:center}
.dib-capture-origin{border-inline-start:0.5px solid var(--dsw-alias-border-l3)}
.dib-capture-error{margin-left:2px;color:var(--dsw-alias-state-error-primary);font:inherit;font-size:11px;line-height:16px}
`

    function selectionAnchorFromWindow() {
      try {
        if (typeof window === 'undefined' || typeof window.getSelection !== 'function') return null
        const selection = window.getSelection()
        if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null
        let node = selection.anchorNode
        if (!node && typeof selection.getRangeAt === 'function') node = selection.getRangeAt(0).startContainer
        if (!node) return null
        if (node.nodeType !== 1) node = node.parentElement
        if (!node || typeof node.closest !== 'function') return null
        const seat = node.closest('[data-chat-node-key]')
        const flow = node.closest('[data-chat-flow-kind]')
        const turn = node.closest('[data-chat-turn]')
        if (!seat && !turn) return null
        return {
          turn: turn ? (turn.getAttribute('data-chat-turn') || '') : '',
          messageKey: seat ? (seat.getAttribute('data-chat-node-key') || '') : '',
          messageKind: flow ? (flow.getAttribute('data-chat-flow-kind') || '') : '',
        }
      } catch {
        return null
      }
    }

    function SelectionCaptureAction({ sessionId, readText, clearSelection, dismiss, useSessions, useWorkspaces, t }) {
      const [status, setStatus] = useState('idle')
      const anchorRef = useRef(null)
      const busyRef = useRef(false)
      const board = useBoardState()
      const sessionsById = useSessions((list) => (list && list.byId ? list.byId : null))
      const eligible = useSessions((list) => {
        const entry = list && list.byId ? list.byId[sessionId] : null
        return !!entry && entry.origin !== 'subagent'
      })
      const sessionTitle = useSessions((list) => {
        const entry = list && list.byId ? list.byId[sessionId] : null
        return entry && typeof entry.displayTitle === 'string' ? entry.displayTitle : ''
      })
      const wsSnapshot = useWorkspaceSnapshot(useWorkspaces)
      const workspaces = useMemo(() => workspacesOf(wsSnapshot), [wsSnapshot])
      const workspace = workspaceForSessionLineage(workspaces, sessionsById, sessionId)
      const originIdea = useMemo(
        () => board.items.find((item) => Array.isArray(item.chatSessionIds) && item.chatSessionIds.includes(sessionId)) || null,
        [board.items, sessionId],
      )

      // The floating selection bar is only mounted while text is selected.
      // Keep the message coordinates from before the click can collapse it.
      useEffect(() => {
        const anchor = selectionAnchorFromWindow()
        if (anchor) anchorRef.current = anchor
      })

      if (!eligible || !workspace) return null

      async function capture() {
        if (busyRef.current) return
        let selected
        try { selected = readText() } catch { selected = null }
        if (selected === null || selected === undefined) { dismiss(); return }
        const text = String(selected).replace(/\r\n?/g, '\n').trim()
        if (!text) { dismiss(); return }
        if (text.length > MAX_TEXT_LENGTH) { setStatus('tooLong'); return }
        busyRef.current = true
        setStatus('busy')
        try {
          const anchor = anchorRef.current || {}
          const result = await boardStore.dispatch({
            type: 'add',
            workspaceId: workspace.workspaceId,
            workspaceTitle: projectDisplayName(workspace),
            workspacePath: typeof workspace.path === 'string' ? workspace.path : '',
            text,
            source: {
              sessionId,
              sessionTitle,
              turn: anchor.turn || '',
              messageKey: anchor.messageKey || '',
              messageKind: anchor.messageKind || '',
              fromIdeaId: originIdea ? originIdea.id : '',
              fromIdeaText: originIdea ? originIdea.text : '',
            },
          })
          if (result.ok) {
            busyRef.current = false
            clearSelection()
            dismiss()
            return
          }
          setStatus('failed')
        } finally {
          busyRef.current = false
        }
      }

      // Appending to the original idea keeps its context intact. The note
      // carries the same provenance snapshot as a new idea has: session id,
      // title, turn and message anchor from the moment the selection was made.
      async function captureToOrigin() {
        if (busyRef.current || !originIdea) return
        let selected
        try { selected = readText() } catch { selected = null }
        if (selected === null || selected === undefined) { dismiss(); return }
        const text = String(selected).replace(/\r\n?/g, '\n').trim()
        if (!text) { dismiss(); return }
        if (text.length > MAX_TEXT_LENGTH) { setStatus('tooLong'); return }
        busyRef.current = true
        setStatus('busyOrigin')
        try {
          const anchor = anchorRef.current || {}
          const result = await boardStore.dispatch({
            type: 'addNote',
            id: originIdea.id,
            text,
            source: {
              sessionId,
              sessionTitle,
              turn: anchor.turn || '',
              messageKey: anchor.messageKey || '',
              messageKind: anchor.messageKind || '',
              fromIdeaId: originIdea.id,
              fromIdeaText: originIdea.text,
            },
          })
          if (result.ok) {
            busyRef.current = false
            clearSelection()
            dismiss()
            return
          }
          setStatus(result.code === 'NOTES_FULL' ? 'notesFull' : 'originFailed')
        } finally {
          busyRef.current = false
        }
      }

      const titleText = fill(t('selection.actionTitle'), { project: projectDisplayName(workspace) || t('project.unknown') })
      const originTitle = originIdea
        ? fill(t('selection.toOriginTitle'), { text: chatTitleSummary(originIdea.text) || t('item.untitled') })
        : ''
      const failed = status === 'failed' || status === 'tooLong' || status === 'originFailed' || status === 'notesFull'
      const failedText = status === 'tooLong'
        ? t('selection.tooLong')
        : status === 'originFailed'
          ? t('selection.toOriginFailed')
          : status === 'notesFull'
            ? t('selection.notesFull')
            : t('selection.failed')
      const busy = status === 'busy' || status === 'busyOrigin'
      return h(React.Fragment, null,
        h('style', null, SELECTION_CSS),
        h('div', { className: 'dib-capture-actions' },
          h('button', {
            type: 'button', className: 'dib-capture-action', title: titleText, 'aria-label': titleText,
            disabled: busy, 'aria-busy': status === 'busy' ? 'true' : undefined,
            onPointerDown: (event) => event.preventDefault(),
            onClick: capture,
          }, status === 'busy' ? t('selection.working') : t('selection.action')),
          originIdea ? h('button', {
            type: 'button', className: 'dib-capture-action dib-capture-origin', title: originTitle, 'aria-label': originTitle,
            disabled: busy, 'aria-busy': status === 'busyOrigin' ? 'true' : undefined,
            onPointerDown: (event) => event.preventDefault(),
            onClick: captureToOrigin,
          }, status === 'busyOrigin' ? t('selection.toOriginBusy') : t('selection.toOrigin')) : null,
        ),
        failed ? h('span', { className: 'dib-capture-error', role: 'alert' }, failedText) : null,
      )
    }

    function createSidechatBridge() {
      const listeners = new Set()
      let scope = null
      return {
        getSnapshot() { return scope },
        subscribe(listener) {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
        setScope(next) {
          if (scope === next) return
          scope = next
          for (const listener of Array.from(listeners)) listener()
        },
      }
    }

    const sidechatBridge = createSidechatBridge()

    function waitForSessionListed(sessions, childId) {
      const list = sessions && sessions.list
      if (!list || typeof list.getSnapshot !== 'function' || typeof list.subscribe !== 'function') return Promise.resolve()
      if (list.getSnapshot().byId[childId] !== undefined) return Promise.resolve()
      return new Promise((resolve) => {
        let finished = false
        let timer = null
        let unsubscribe = () => {}
        const finish = () => {
          if (finished) return
          finished = true
          if (timer !== null) clearTimeout(timer)
          unsubscribe()
          resolve()
        }
        unsubscribe = list.subscribe(() => {
          if (list.getSnapshot().byId[childId] !== undefined) finish()
        })
        if (finished) { unsubscribe(); return }
        if (list.getSnapshot().byId[childId] !== undefined) { finish(); return }
        timer = setTimeout(finish, 15000)
      })
    }

    const CHAT_TITLE_SUMMARY_LIMIT = 20

    // A side-chat tab is narrow, so name it with a short, single-line idea
    // summary. The sidechat plugin appends its own (n) counter as needed.
    function chatTitleSummary(text) {
      const collapsed = String(text == null ? '' : text).replace(/\s+/g, ' ').trim()
      const chars = Array.from(collapsed)
      if (chars.length <= CHAT_TITLE_SUMMARY_LIMIT) return collapsed
      const cut = chars.slice(0, CHAT_TITLE_SUMMARY_LIMIT)
      const space = cut.lastIndexOf(' ')
      if (space >= Math.floor(CHAT_TITLE_SUMMARY_LIMIT / 2)) cut.splice(space)
      return cut.join('').trimEnd() + '…'
    }

    /**
     * Fork the on-screen conversation into a side chat and quote this idea in
     * its composer. This mirrors the sidechat plugin's own "fork with quote"
     * action, but is only offered while that plugin exposes its services.
     */
    async function openSidechatWithIdea(scope, ideaText, t) {
      let main = ''
      try { main = scope.sidebarRight.mounted.getSnapshot() } catch { main = '' }
      if (typeof main !== 'string' || !main) return { ok: false, key: 'chat.failed' }
      const titlePrefix = fill(t('chat.titlePrefix'), { summary: chatTitleSummary(ideaText) || t('item.untitled') })
      let result
      try {
        result = await scope.remote.sidechat.fork({ sessionId: main, titlePrefix })
      } catch {
        return { ok: false, key: 'chat.failed' }
      }
      let childId = ''
      if (result && result.ok) {
        childId = result.value && typeof result.value.sessionId === 'string' ? result.value.sessionId : ''
      } else {
        const error = result && result.error ? result.error : null
        if (error && error.code === 'session/workspace-attach-failed' && error.details && typeof error.details.sessionId === 'string') {
          childId = error.details.sessionId
        } else if (error && error.code === 'session/fork-unavailable') {
          return { ok: false, key: 'chat.noTurn' }
        }
      }
      if (!childId) return { ok: false, key: 'chat.failed' }
      try {
        await waitForSessionListed(scope.sessions, childId)
        let reference = null
        try {
          reference = scope.sessions.retain(childId, { source: 'sidechat', facets: { conversation: true }, connection: false })
          const inserted = scope.conversation.input.for(reference.binding.ctx).insertQuote(ideaText)
          if (inserted === false) return { ok: false, key: 'chat.failed' }
          scope.sidebarRight.openResourceIn(main, 'dsh-resource://sidechat/session/' + encodeURIComponent(childId), { kind: 'sidechat' })
        } finally {
          if (reference && typeof reference.release === 'function') reference.release()
        }
      } catch {
        return { ok: false, key: 'chat.failed' }
      }
      return { ok: true, sessionId: childId }
    }

    let sidebarOpen = null

    function BoardTab({ sessionId, t, useWorkspaces }) {
      const state = useBoardState()
      const wsSnapshot = useWorkspaceSnapshot(useWorkspaces)
      const workspaces = workspacesOf(wsSnapshot)
      const workspace = workspaceForSession(workspaces, sessionId)
      const workspaceId = workspace ? workspace.workspaceId : ''
      const projectTitle = projectDisplayName(workspace)
      const contextPending = !workspace && (!wsSnapshot || wsSnapshot.phase !== 'ready')
      const [view, setView] = useState('project')
      const [selectedTargetId, setSelectedTargetId] = useState('')
      const [drafts, setDrafts] = useState({})
      const [quickTargetId, setQuickTargetId] = useState('')
      const [quickDrafts, setQuickDrafts] = useState({})
      const [showDone, setShowDone] = useState(false)
      // Completed ideas from another project can still be the target of a
      // relationship link. Global normally hides done items; peek shows only
      // that one card until the view changes or another jump happens.
      const [peekDoneId, setPeekDoneId] = useState('')
      const [undoEntry, setUndoEntry] = useState(null)
      const [undoHover, setUndoHover] = useState(false)
      const [undoFocused, setUndoFocused] = useState(false)
      const [dragState, setDragState] = useState(null)
      const [projectDropIndex, setProjectDropIndex] = useState(null)
      const [groupDropId, setGroupDropId] = useState('')
      const [dragHint, setDragHint] = useState('')
      const [now, setNow] = useState(() => Date.now())
      const composerRef = useRef(null)
      const addButtonRef = useRef(null)
      const quickInputRef = useRef(null)
      const quickButtonRefs = useRef({})
      const panelRef = useRef(null)
      const undoRef = useRef(null)
      const projectTabRef = useRef(null)
      const globalTabRef = useRef(null)
      const composerComposing = useRef(false)
      const quickComposing = useRef(false)
      const addingRef = useRef(false)
      const [adding, setAdding] = useState(false)
      const [chatBusyId, setChatBusyId] = useState('')
      const [chatError, setChatError] = useState('')
      const sidechat = useSyncExternalStore(sidechatBridge.subscribe, sidechatBridge.getSnapshot, sidechatBridge.getSnapshot)
      const tabsBase = useId()
      const projectTabId = tabsBase + '-project-tab'
      const globalTabId = tabsBase + '-global-tab'
      const boardPanelId = tabsBase + '-panel'

      useEffect(() => {
        boardStore.refreshIfStale(12000)
        const timer = setInterval(() => {
          if (typeof document === 'undefined' || document.visibilityState === 'visible') {
            setNow(Date.now())
            if (boardStore.getSnapshot().items.some((item) => item.reminder)) boardStore.refreshIfStale(15000)
          }
        }, 30000)
        return () => clearInterval(timer)
      }, [])

      useEffect(() => {
        setUndoEntry(null)
        setUndoHover(false)
        setUndoFocused(false)
        setDragState(null)
        setProjectDropIndex(null)
        setGroupDropId('')
        setDragHint('')
        setSelectedTargetId('')
        setQuickTargetId('')
        setQuickDrafts({})
      }, [workspaceId])

      useEffect(() => {
        if (!undoEntry) return undefined
        const frame = requestAnimationFrame(() => {
          if (undoRef.current) undoRef.current.focus()
        })
        return () => cancelAnimationFrame(frame)
      }, [undoEntry])

      useEffect(() => {
        if (!undoEntry || undoHover || undoFocused) return undefined
        const timer = setTimeout(() => setUndoEntry(null), UNDO_TIMEOUT_MS)
        return () => clearTimeout(timer)
      }, [undoEntry, undoHover, undoFocused])

      useEffect(() => {
        if (!dragHint) return undefined
        const timer = setTimeout(() => setDragHint(''), 4000)
        return () => clearTimeout(timer)
      }, [dragHint])

      useEffect(() => {
        if (!quickTargetId) return undefined
        const frame = requestAnimationFrame(() => {
          if (quickInputRef.current) quickInputRef.current.focus()
        })
        return () => cancelAnimationFrame(frame)
      }, [quickTargetId])

      const byId = useMemo(() => new Map(workspaces.map((entry) => [entry.workspaceId, entry])), [workspaces])
      const projectItems = useMemo(() => workspaceId ? state.items.filter((item) => item.workspaceId === workspaceId) : [], [state.items, workspaceId])
      const projectPending = useMemo(() => projectItems.filter((item) => !item.done).sort(compareOrder), [projectItems])
      const projectDone = useMemo(() => projectItems.filter((item) => item.done).sort((a, b) => (b.completedAt || b.updatedAt) - (a.completedAt || a.updatedAt)), [projectItems])
      const totalPending = useMemo(() => state.items.filter((item) => !item.done).length, [state.items])
      const ideaIds = useMemo(() => new Set(state.items.map((item) => item.id)), [state.items])
      const linkedByIdea = useMemo(() => {
        const map = new Map()
        for (const entry of state.items) {
          const originId = entry.source && typeof entry.source === 'object' ? entry.source.fromIdeaId : ''
          if (!originId) continue
          if (!map.has(originId)) map.set(originId, [])
          map.get(originId).push(entry)
        }
        for (const list of map.values()) list.sort((a, b) => a.createdAt - b.createdAt)
        return map
      }, [state.items])
      const targetWorkspaces = useMemo(() => {
        const known = new Set(workspaces.map((entry) => entry.workspaceId))
        const extras = []
        for (const item of state.items) {
          if (known.has(item.workspaceId)) continue
          known.add(item.workspaceId)
          extras.push({ workspaceId: item.workspaceId, title: item.workspaceTitle || '', path: item.workspacePath || '' })
        }
        const list = workspaces.concat(extras)
        if (workspaceId) {
          const currentIndex = list.findIndex((entry) => entry.workspaceId === workspaceId)
          if (currentIndex > 0) list.unshift(list.splice(currentIndex, 1)[0])
        }
        return list
      }, [workspaces, state.items, workspaceId])
      const targetChoices = useMemo(() => targetWorkspaces.map((entry) => ({
        id: entry.workspaceId,
        name: projectDisplayName(entry) || t('project.unknown'),
        path: typeof entry.path === 'string' ? entry.path : '',
      })), [targetWorkspaces, t])
      const groups = useMemo(() => {
        const map = new Map()
        for (const item of state.items) {
          if (item.done && item.id !== peekDoneId) continue
          let group = map.get(item.workspaceId)
          if (!group) {
            group = { workspaceId: item.workspaceId, items: [], latest: 0, first: item }
            map.set(item.workspaceId, group)
          }
          group.items.push(item)
          group.latest = Math.max(group.latest, item.updatedAt || item.createdAt || 0)
        }
        const list = Array.from(map.values())
        for (const group of list) group.items.sort(compareOrder)
        list.sort((a, b) => {
          const aCurrent = workspaceId && a.workspaceId === workspaceId ? 0 : 1
          const bCurrent = workspaceId && b.workspaceId === workspaceId ? 0 : 1
          if (aCurrent !== bCurrent) return aCurrent - bCurrent
          return b.latest - a.latest
        })
        return list
      }, [state.items, workspaceId, peekDoneId])

      useEffect(() => {
        if (quickTargetId && !groups.some((group) => group.workspaceId === quickTargetId)) {
          setQuickTargetId('')
        }
      }, [groups, quickTargetId])

      const selectedTarget = view === 'global' && selectedTargetId
        ? targetWorkspaces.find((entry) => entry.workspaceId === selectedTargetId)
        : undefined
      const composerTarget = selectedTarget || workspace
      const composerTargetId = composerTarget ? composerTarget.workspaceId : ''
      const composerTargetTitle = projectDisplayName(composerTarget) || t('project.unknown')
      const draftKey = composerTarget ? composerTarget.workspaceId : '__unbound__'
      const draft = drafts[draftKey] || ''

      useEffect(() => {
        if (selectedTargetId && !targetWorkspaces.some((entry) => entry.workspaceId === selectedTargetId)) {
          setSelectedTargetId('')
        }
      }, [selectedTargetId, targetWorkspaces])

      function updateDraft(value) {
        setDrafts((previous) => {
          if ((previous[draftKey] || '') === value) return previous
          return Object.assign({}, previous, { [draftKey]: value })
        })
      }

      async function createIdea(target, raw) {
        if (!target || addingRef.current || boardStore.getSnapshot().saving) return false
        const text = raw.trim()
        if (!text) return false
        addingRef.current = true
        setAdding(true)
        try {
          const result = await boardStore.dispatch({
            type: 'add',
            workspaceId: target.workspaceId,
            workspaceTitle: projectDisplayName(target),
            workspacePath: typeof target.path === 'string' ? target.path : '',
            text,
          })
          if (result.ok) setNow(Date.now())
          return result.ok
        } finally {
          addingRef.current = false
          setAdding(false)
        }
      }

      async function addIdea() {
        if (!composerTarget || contextPending) return
        const targetKey = composerTarget.workspaceId
        const raw = drafts[targetKey] || ''
        if (!raw.trim()) return
        const ok = await createIdea(composerTarget, raw)
        if (!ok) return
        setDrafts((previous) => {
          if ((previous[targetKey] || '') !== raw) return previous
          return Object.assign({}, previous, { [targetKey]: '' })
        })
        requestAnimationFrame(() => {
          const input = composerRef.current
          if (!input) return
          const active = typeof document !== 'undefined' ? document.activeElement : null
          const addButton = addButtonRef.current
          const focusWasInComposer = !active || active === document.body || active === document.documentElement || active === input || (addButton && addButton.contains(active))
          if (focusWasInComposer) input.focus()
        })
      }

      function selectComposerTarget(workspaceIdToSelect) {
        setSelectedTargetId(workspaceIdToSelect)
        requestAnimationFrame(() => {
          if (composerRef.current) composerRef.current.focus()
        })
      }

      function toggleQuickBox(groupWorkspaceId) {
        if (quickTargetId === groupWorkspaceId) {
          setQuickTargetId('')
          requestAnimationFrame(() => {
            const button = quickButtonRefs.current[groupWorkspaceId]
            if (button && !button.disabled) button.focus()
          })
        } else {
          setQuickTargetId(groupWorkspaceId)
        }
      }

      function closeQuickBox() {
        const closing = quickTargetId
        if (!closing) return
        setQuickTargetId('')
        requestAnimationFrame(() => {
          const button = quickButtonRefs.current[closing]
          if (button && !button.disabled) button.focus()
        })
      }

      function updateQuickDraft(groupWorkspaceId, value) {
        setQuickDrafts((previous) => {
          if ((previous[groupWorkspaceId] || '') === value) return previous
          return Object.assign({}, previous, { [groupWorkspaceId]: value })
        })
      }

      async function addQuickIdea(groupWorkspaceId) {
        if (addingRef.current || boardStore.getSnapshot().saving) return
        const target = targetWorkspaces.find((entry) => entry.workspaceId === groupWorkspaceId)
        const raw = quickDrafts[groupWorkspaceId] || ''
        if (!target || !raw.trim()) return
        const ok = await createIdea(target, raw)
        if (!ok) return
        setQuickDrafts((previous) => {
          if ((previous[groupWorkspaceId] || '') !== raw) return previous
          return Object.assign({}, previous, { [groupWorkspaceId]: '' })
        })
        requestAnimationFrame(() => {
          const input = quickInputRef.current
          if (!input) return
          const active = typeof document !== 'undefined' ? document.activeElement : null
          const box = typeof input.closest === 'function' ? input.closest('.dib-group-quick') : null
          const focusWasInQuickBox = !active || active === document.body || active === document.documentElement || (box && box.contains(active))
          if (focusWasInQuickBox) input.focus()
        })
      }

      function onQuickKeyDown(event, groupWorkspaceId) {
        if (event.key === 'Escape') {
          if (quickComposing.current || (event.nativeEvent && event.nativeEvent.isComposing) || event.keyCode === 229) return
          event.preventDefault()
          event.stopPropagation()
          closeQuickBox()
          return
        }
        if (event.key !== 'Enter' || event.shiftKey) return
        if (quickComposing.current || (event.nativeEvent && event.nativeEvent.isComposing) || event.keyCode === 229) return
        event.preventDefault()
        addQuickIdea(groupWorkspaceId)
      }

      function onComposerKeyDown(event) {
        if (event.key !== 'Enter' || event.shiftKey) return
        if (composerComposing.current || (event.nativeEvent && event.nativeEvent.isComposing) || event.keyCode === 229) return
        event.preventDefault()
        addIdea()
      }

      async function toggleItem(item) {
        const result = await boardStore.dispatch({ type: 'setDone', id: item.id, done: !item.done })
        if (result.ok) {
          setNow(Date.now())
          // The toggled row moves between lists (or a project group
          // disappears in Global); keep keyboard focus inside the board.
          requestAnimationFrame(() => {
            const panel = panelRef.current
            const nextCheck = panel ? panel.querySelector('.dib-card .dib-check') : null
            if (nextCheck && !nextCheck.disabled) nextCheck.focus()
            else if (composerRef.current) composerRef.current.focus()
          })
        }
      }

      async function editItem(item, text) {
        const result = await boardStore.dispatch({ type: 'edit', id: item.id, text })
        return result.ok
      }

      async function chatWithIdea(item) {
        if (!sidechat || chatBusyId) return
        setChatError('')
        setChatBusyId(item.id)
        try {
          const result = await openSidechatWithIdea(sidechat, item.text, t)
          if (!result.ok) {
            setChatError(t(result.key || 'chat.failed'))
            return
          }
          // Remember which idea opened this side chat. A selection saved from
          // that chat can then link back to the idea it grew out of.
          if (result.sessionId) {
            await boardStore.dispatch({ type: 'linkChat', id: item.id, sessionId: result.sessionId })
          }
        } catch {
          setChatError(t('chat.failed'))
        } finally {
          setChatBusyId('')
        }
      }

      async function scheduleItem(item, payload) {
        const result = await boardStore.dispatch({ type: 'scheduleIdea', id: item.id, ...payload })
        if (result.ok) setNow(Date.now())
        return result
      }

      async function unscheduleItem(item) {
        const result = await boardStore.dispatch({ type: 'unscheduleIdea', id: item.id })
        if (result.ok) setNow(Date.now())
        return result
      }

      async function deleteItem(item) {
        const result = await boardStore.dispatch({ type: 'remove', id: item.id })
        if (result.ok) setUndoEntry({ kind: 'delete', item })
      }

      function focusCard(id) {
        requestAnimationFrame(() => {
          const panel = panelRef.current
          if (!panel) return
          const card = panel.querySelector('[data-idea-id="' + id + '"]')
          if (card) card.focus()
        })
      }

      function ideaLinkProps(item) {
        const originId = item.source && typeof item.source === 'object' ? item.source.fromIdeaId : ''
        return {
          linkedIdeas: linkedByIdea.get(item.id) || [],
          originExists: originId ? ideaIds.has(originId) : undefined,
          onJumpToIdea: jumpToIdea,
          onRemoveNote: removeIdeaNote,
        }
      }

      // Follow the relation in either direction: find the target across
      // project/global views, reveal a completed target, then focus and
      // scroll its card. Focus stays on a card so arrow/Ctrl+C shortcuts work.
      function jumpToIdea(id) {
        const target = state.items.find((entry) => entry.id === id)
        if (!target) return
        const targetView = workspaceId && target.workspaceId === workspaceId ? 'project' : 'global'
        if (targetView !== view) changeView(targetView)
        if (target.done) setShowDone(true)
        setPeekDoneId(targetView === 'global' && target.done ? target.id : '')
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            const panel = panelRef.current
            if (!panel) return
            const card = panel.querySelector('[data-idea-id="' + id + '"]')
            if (!card) return
            card.focus()
            if (typeof card.scrollIntoView === 'function') card.scrollIntoView({ block: 'nearest' })
          })
        })
      }

      async function removeIdeaNote(item, note) {
        await boardStore.dispatch({ type: 'removeNote', id: item.id, noteId: note.id })
      }

      async function applyReorder(targetWorkspaceId, nextIds, previousIds, focusId) {
        const result = await boardStore.dispatch({ type: 'reorder', workspaceId: targetWorkspaceId, ids: nextIds })
        if (result.ok) {
          setNow(Date.now())
          setUndoEntry({ kind: 'reorder', workspaceId: targetWorkspaceId, ids: previousIds })
          if (focusId) focusCard(focusId)
        }
        return result.ok
      }

      async function moveByOffset(item, delta) {
        if (!workspaceId || busy) return
        const ids = projectPending.map((entry) => entry.id)
        const index = ids.indexOf(item.id)
        const target = index + delta
        if (index < 0 || target < 0 || target >= ids.length) return
        const nextIds = ids.slice()
        nextIds.splice(index, 1)
        nextIds.splice(target, 0, item.id)
        await applyReorder(workspaceId, nextIds, ids, item.id)
      }

      function reminderBlocksMove(item) {
        const reminder = item.reminder
        if (!reminder) return false
        return reminder.state !== 'sent' && reminder.state !== 'ended' && reminder.state !== 'missing'
      }

      function endDrag() {
        setDragState(null)
        setProjectDropIndex(null)
        setGroupDropId('')
      }

      function beginDrag(event, item) {
        if (item.done || busy) {
          event.preventDefault()
          return
        }
        if (view === 'global' && reminderBlocksMove(item)) {
          event.preventDefault()
          setDragHint(t('drag.blocked'))
          return
        }
        const card = event.currentTarget && typeof event.currentTarget.closest === 'function' ? event.currentTarget.closest('li') : null
        try {
          if (event.dataTransfer) {
            event.dataTransfer.effectAllowed = 'move'
            event.dataTransfer.setData('text/plain', item.id)
            if (card && typeof event.dataTransfer.setDragImage === 'function') event.dataTransfer.setDragImage(card, 18, 18)
          }
        } catch {}
        setDragState({ id: item.id, workspaceId: item.workspaceId })
        setProjectDropIndex(null)
        setGroupDropId('')
      }

      function dragOverCard(event, index, item) {
        if (!dragState || dragState.workspaceId !== workspaceId || view !== 'project') return
        event.preventDefault()
        if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
        if (dragState.id === item.id) {
          setProjectDropIndex(null)
          return
        }
        const rect = event.currentTarget.getBoundingClientRect()
        const nextIndex = event.clientY > rect.top + rect.height / 2 ? index + 1 : index
        setProjectDropIndex((previous) => (previous === nextIndex ? previous : nextIndex))
      }

      function dragOverList(event) {
        if (!dragState || dragState.workspaceId !== workspaceId || view !== 'project') return
        event.preventDefault()
        if (event.target === event.currentTarget) setProjectDropIndex(projectPending.length)
      }

      async function dropOnProject(event) {
        if (!dragState || dragState.workspaceId !== workspaceId) return
        event.preventDefault()
        const draggedId = dragState.id
        const target = projectDropIndex
        const before = projectPending.map((entry) => entry.id)
        endDrag()
        if (target === null || target === undefined) return
        const fromIndex = before.indexOf(draggedId)
        if (fromIndex < 0) return
        const next = before.slice()
        next.splice(fromIndex, 1)
        const insertion = Math.max(0, Math.min(target > fromIndex ? target - 1 : target, next.length))
        next.splice(insertion, 0, draggedId)
        if (next.every((id, index) => id === before[index])) return
        await applyReorder(workspaceId, next, before, draggedId)
      }

      function dragOverGroup(event, groupWorkspaceId) {
        if (!dragState || dragState.workspaceId === groupWorkspaceId) return
        event.preventDefault()
        if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
        setGroupDropId((previous) => (previous === groupWorkspaceId ? previous : groupWorkspaceId))
      }

      async function dropOnGroup(event, groupWorkspaceId) {
        if (!dragState || dragState.workspaceId === groupWorkspaceId) return
        event.preventDefault()
        const draggedId = dragState.id
        const dragged = state.items.find((entry) => entry.id === draggedId)
        const destination = targetWorkspaces.find((entry) => entry.workspaceId === groupWorkspaceId)
        endDrag()
        if (!dragged || !destination) return
        const from = { workspaceId: dragged.workspaceId, workspaceTitle: dragged.workspaceTitle || '', workspacePath: dragged.workspacePath || '', order: dragged.order }
        const destinationName = projectDisplayName(destination) || t('project.unknown')
        const result = await boardStore.dispatch({
          type: 'move', id: dragged.id, workspaceId: destination.workspaceId,
          workspaceTitle: projectDisplayName(destination), workspacePath: typeof destination.path === 'string' ? destination.path : '',
        })
        if (result.ok) {
          setNow(Date.now())
          setUndoEntry({ kind: 'move', item: dragged, from, toName: destinationName })
          focusCard(dragged.id)
        }
      }

      async function undoLastAction() {
        if (!undoEntry || boardStore.getSnapshot().saving) return
        const entry = undoEntry
        let result
        if (entry.kind === 'delete') {
          result = await boardStore.dispatch({ type: 'restore', item: entry.item })
          if (result.ok) {
            if (entry.item.done) setShowDone(true)
            requestAnimationFrame(() => {
              if (composerRef.current) composerRef.current.focus()
            })
          }
        } else if (entry.kind === 'reorder') {
          result = await boardStore.dispatch({ type: 'reorder', workspaceId: entry.workspaceId, ids: entry.ids })
          if (result.ok) focusCard(entry.ids[0])
        } else if (entry.kind === 'move') {
          result = await boardStore.dispatch({
            type: 'move', id: entry.item.id, workspaceId: entry.from.workspaceId,
            workspaceTitle: entry.from.workspaceTitle, workspacePath: entry.from.workspacePath, order: entry.from.order,
          })
          if (result.ok) focusCard(entry.item.id)
        }
        if (result && result.ok) {
          setNow(Date.now())
          setUndoEntry(null)
          setUndoHover(false)
          setUndoFocused(false)
        }
      }

      function changeView(next) {
        if (next === view) return
        setView(next)
        setDragState(null)
        setProjectDropIndex(null)
        setGroupDropId('')
        setDragHint('')
        // Every visit to Global starts from the current project again.
        setSelectedTargetId('')
        setQuickTargetId('')
        setPeekDoneId('')
      }

      function onTabKeyDown(event, current) {
        let next = null
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft' || event.key === 'Home' || event.key === 'End') {
          if (event.key === 'Home') next = 'project'
          else if (event.key === 'End') next = 'global'
          else next = current === 'project' ? 'global' : 'project'
        }
        if (!next) return
        event.preventDefault()
        changeView(next)
        const targetRef = next === 'project' ? projectTabRef : globalTabRef
        requestAnimationFrame(() => {
          if (targetRef.current) targetRef.current.focus()
        })
      }

      const busy = state.saving || adding
      const refreshing = state.refreshing
      const error = state.error
      const errorBanner = error && (state.items.length > 0 || error.kind === 'save')
        ? h('div', { className: 'dib-alert', role: 'alert' },
          h('span', { className: 'dib-alert-icon' }, h(Icon, { name: 'alert', size: 15 })),
          h('span', { className: 'dib-alert-text' }, error.kind === 'load' ? t('error.loadBanner') : t('error.save')),
          error.kind === 'load' ? h('button', { type: 'button', className: 'dib-text-btn', disabled: refreshing || busy, onClick: () => boardStore.load(true) }, t('error.retry')) : null,
        )
        : null
      const undoMessage = undoEntry
        ? (undoEntry.kind === 'delete' ? t('undo.message') : undoEntry.kind === 'reorder' ? t('undo.reorderMessage') : fill(t('undo.moveMessage'), { project: undoEntry.toName }))
        : ''

      let body
      if (state.phase === 'idle' || state.phase === 'loading') {
        body = h('div', { className: 'dib-center', role: 'status' },
          h('span', { className: 'dib-center-icon dib-spin' }, h(Icon, { name: 'refresh', size: 17 })),
          h('span', null, t('loading')),
        )
      } else if (state.phase === 'error') {
        body = h('div', { className: 'dib-center' },
          h('div', { className: 'dib-center-stack' },
            h('span', { className: 'dib-center-icon' }, h(Icon, { name: 'alert', size: 24 })),
            h('div', { className: 'dib-center-title' }, t('error.loadTitle')),
            h('div', null, t('error.loadBody')),
            h('button', { type: 'button', className: 'dib-text-btn', disabled: refreshing, onClick: () => boardStore.load(true) }, t('error.retry')),
          ),
        )
      } else if (view === 'project') {
        if (contextPending) {
          body = h('div', { className: 'dib-center', role: 'status' },
            h('span', { className: 'dib-center-icon dib-spin' }, h(Icon, { name: 'refresh', size: 17 })),
            h('span', null, t('loading.context')),
          )
        } else if (!workspace) {
          body = h(EmptyState, {
            icon: 'folder', title: t('empty.unbound.title'), body: t('empty.unbound.body'),
            actionLabel: t('empty.unbound.action'), onAction: () => changeView('global'),
          })
        } else if (projectPending.length === 0) {
          if (projectDone.length > 0) {
            body = h(EmptyState, { icon: 'check', title: t('empty.done.title'), body: t('empty.done.body') })
          } else {
            body = h(EmptyState, { icon: 'bulb', title: t('empty.project.title'), body: t('empty.project.body') })
          }
        } else {
          body = h('ul', { className: 'dib-list', 'aria-label': t('item.list.aria'), onDragOver: dragOverList, onDrop: dropOnProject },
            projectPending.map((item, index) => {
              const dropIndicator = dragState && dragState.workspaceId === workspaceId && projectDropIndex !== null
                ? (projectDropIndex === index ? 'before' : projectDropIndex === index + 1 ? 'after' : '')
                : ''
              return h(IdeaItem, {
                key: item.id, item, t, now, saving: busy, scheduleAvailable: state.scheduleAvailable === true, currentSessionId: sessionId,
                onToggle: toggleItem, onEdit: editItem, onDelete: deleteItem, onSchedule: scheduleItem, onUnschedule: unscheduleItem,
                onMoveByOffset: moveByOffset,
                onDragStart: beginDrag, onDragEnd: endDrag, dragLabel: t('drag.reorder'), dragBlocked: false,
                dragging: !!dragState && dragState.id === item.id, dropIndicator,
                onDragOverCard: (event) => dragOverCard(event, index, item),
                onChat: sidechat ? chatWithIdea : undefined, chatBusy: chatBusyId === item.id,
                ...ideaLinkProps(item),
              })
            }),
          )
        }
      } else {
        if (groups.length === 0) {
          body = h(EmptyState, { icon: 'bulb', title: t('empty.global.title'), body: t('empty.global.body') })
        } else {
          body = h('div', { className: 'dib-groups', role: 'group', 'aria-label': t('group.aria') },
            groups.map((group, groupIndex) => {
              const groupWorkspace = byId.get(group.workspaceId)
              const name = itemProjectName(group.first, byId, t)
              const isCurrent = workspaceId && group.workspaceId === workspaceId
              const quickOpen = quickTargetId === group.workspaceId
              const quickDraft = quickDrafts[group.workspaceId] || ''
              const quickBoxId = tabsBase + '-quick-' + groupIndex
              const addTitle = fill(t('group.addTitle'), { project: name })
              const closeTitle = fill(t('group.closeTitle'), { project: name })
              return h('section', {
                key: group.workspaceId, 'aria-label': name,
                className: cx('dib-group', groupDropId === group.workspaceId && 'is-drop-target'),
                onDragOver: (event) => dragOverGroup(event, group.workspaceId),
                onDrop: (event) => dropOnGroup(event, group.workspaceId),
              },
                h('div', { className: 'dib-group-head', title: (groupWorkspace && groupWorkspace.path) || group.first.workspacePath || name },
                  h('span', { className: 'dib-group-folder' }, h(Icon, { name: 'folder', size: 14 })),
                  h('span', { className: 'dib-group-name' }, name),
                  h('span', { className: 'dib-group-count' }, String(group.items.length)),
                  h('div', { className: 'dib-group-actions' },
                    isCurrent ? h('span', { className: 'dib-current-tag' }, t('group.current')) : null,
                    h('button', {
                      type: 'button', className: 'dib-group-add',
                      ref: (node) => {
                        if (node) quickButtonRefs.current[group.workspaceId] = node
                        else delete quickButtonRefs.current[group.workspaceId]
                      },
                      'aria-expanded': quickOpen ? 'true' : 'false', 'aria-controls': quickOpen ? quickBoxId : undefined,
                      'aria-label': quickOpen ? closeTitle : addTitle, title: quickOpen ? closeTitle : addTitle,
                      disabled: busy, onClick: () => toggleQuickBox(group.workspaceId),
                    }, h(Icon, { name: quickOpen ? 'close' : 'plus', size: 14, strokeWidth: 2.1 })),
                  ),
                ),
                quickOpen ? h('div', { className: 'dib-group-quick', id: quickBoxId, role: 'group', 'aria-label': addTitle },
                  h('textarea', {
                    ref: quickInputRef, className: 'dib-textarea dib-quick-textarea', rows: 2, value: quickDraft, maxLength: MAX_TEXT_LENGTH,
                    readOnly: adding,
                    placeholder: fill(t('group.quickPlaceholder'), { project: name }),
                    'aria-label': fill(t('capture.ariaFor'), { project: name }),
                    onChange: (event) => updateQuickDraft(group.workspaceId, event.target.value),
                    onKeyDown: (event) => onQuickKeyDown(event, group.workspaceId),
                    onCompositionStart: () => { quickComposing.current = true },
                    onCompositionEnd: () => { quickComposing.current = false },
                  }),
                  h('div', { className: 'dib-quick-foot' },
                    h('span', { className: 'dib-quick-hint' }, t('group.quickHint')),
                    h('button', {
                      type: 'button', className: 'dib-small-btn primary', disabled: busy || !quickDraft.trim(),
                      onClick: () => addQuickIdea(group.workspaceId),
                    }, t('capture.add')),
                  ),
                ) : null,
                h('ul', { className: 'dib-list', 'aria-label': t('item.list.aria') + ' · ' + name },
                  group.items.map((item) => h(IdeaItem, {
                    key: item.id, item, t, now, saving: busy, scheduleAvailable: state.scheduleAvailable === true, currentSessionId: sessionId,
                    onToggle: toggleItem, onEdit: editItem, onDelete: deleteItem, onSchedule: scheduleItem, onUnschedule: unscheduleItem,
                    onDragStart: beginDrag, onDragEnd: endDrag, dragLabel: t('drag.move'),
                    dragBlocked: reminderBlocksMove(item),
                    onDragBlockedClick: () => setDragHint(t('drag.blocked')),
                    dragging: !!dragState && dragState.id === item.id,
                    onChat: sidechat ? chatWithIdea : undefined, chatBusy: chatBusyId === item.id,
                    ...ideaLinkProps(item),
                  })),
                ),
              )
            }),
          )
        }
      }

      // The completed section belongs to the current project view only.
      const doneSection = view === 'project' && workspace && state.phase === 'ready' && projectDone.length > 0
        ? h(React.Fragment, null,
          h('button', {
            type: 'button', className: 'dib-done-toggle', 'aria-expanded': showDone ? 'true' : 'false',
            title: showDone ? t('completed.hide') : t('completed.show'), onClick: () => setShowDone((open) => !open),
          },
            h('span', { className: 'dib-chevron' }, h(Icon, { name: 'chevron', size: 14 })),
            h('span', null, t('completed.label') + ' ' + projectDone.length),
          ),
          showDone ? h('ul', { className: 'dib-list dib-done-list', 'aria-label': t('item.doneList.aria') },
            projectDone.map((item) => h(IdeaItem, {
              key: item.id, item, t, now, saving: busy, scheduleAvailable: state.scheduleAvailable === true, currentSessionId: sessionId,
              onToggle: toggleItem, onEdit: editItem, onDelete: deleteItem, onSchedule: scheduleItem, onUnschedule: unscheduleItem,
              onChat: sidechat ? chatWithIdea : undefined, chatBusy: chatBusyId === item.id,
              ...ideaLinkProps(item),
            })),
          ) : null,
        )
        : null

      const canCompose = !!workspace && !contextPending
      const composer = canCompose ? h('div', { className: 'dib-composer' },
        h('div', { className: 'dib-composer-head' },
          h('span', { className: 'dib-composer-head-icon' }, h(Icon, { name: 'folder', size: 13 })),
          h('span', { className: 'dib-composer-label' }, t('capture.toProject')),
          view === 'global' ? h(ProjectPicker, {
            choices: targetChoices, value: composerTargetId, currentId: workspaceId || '', label: composerTargetTitle,
            disabled: busy, t, onSelect: selectComposerTarget,
          }) : h('span', { className: 'dib-composer-project', title: workspace.path || projectTitle }, projectTitle || t('project.unknown')),
        ),
        h('textarea', {
          ref: composerRef, className: 'dib-textarea', rows: 2, value: draft, maxLength: MAX_TEXT_LENGTH,
          readOnly: adding,
          placeholder: t('capture.placeholder'), 'aria-label': fill(t('capture.ariaFor'), { project: composerTargetTitle }),
          onChange: (event) => updateDraft(event.target.value), onKeyDown: onComposerKeyDown,
          onCompositionStart: () => { composerComposing.current = true },
          onCompositionEnd: () => { composerComposing.current = false },
        }),
        h('div', { className: 'dib-composer-foot' },
          h('span', { className: 'dib-hint' }, t('capture.hint')),
          h('button', { type: 'button', ref: addButtonRef, className: 'dib-add-btn', disabled: busy || !draft.trim(), onClick: addIdea },
            h(Icon, { name: 'plus', size: 14, strokeWidth: 2.1 }),
            h('span', null, t('capture.add')),
          ),
        ),
      ) : null

      return h('div', { className: 'dib-root' },
        h('style', null, PANEL_CSS),
        h('div', { className: 'dib-head' },
          h('div', { className: 'dib-heading' },
            h('span', { className: 'dib-logo' }, h(Icon, { name: 'bulb', size: 20, strokeWidth: 1.9 })),
            h('div', { style: { minWidth: 0 } },
              h('h2', { className: 'dib-title' }, t('title')),
              h('div', { className: 'dib-subtitle' }, t('subtitle')),
            ),
          ),
          h('div', { className: 'dib-head-tools' },
            state.saving ? h('span', { className: 'dib-saving', role: 'status' }, t('saving')) : null,
            h('button', {
              type: 'button', className: 'dib-icon-btn', title: t('refresh'), 'aria-label': t('refresh'),
              disabled: refreshing || state.phase === 'loading',
              onClick: () => boardStore.load(true),
            }, h(Icon, { name: 'refresh', size: 15, className: refreshing ? 'dib-spin' : undefined })),
          ),
        ),
        h('div', { className: 'dib-tabs', role: 'tablist', 'aria-label': t('tabs.aria') },
          h('button', {
            type: 'button', role: 'tab', id: projectTabId, ref: projectTabRef, className: 'dib-tab',
            'aria-selected': view === 'project' ? 'true' : 'false', 'aria-controls': boardPanelId,
            tabIndex: view === 'project' ? 0 : -1,
            onClick: () => changeView('project'),
            onKeyDown: (event) => onTabKeyDown(event, 'project'),
          },
            h('span', null, t('tabs.project')),
            h('span', { className: 'dib-count' }, String(workspace ? countPending(state.items, workspaceId) : 0)),
          ),
          h('button', {
            type: 'button', role: 'tab', id: globalTabId, ref: globalTabRef, className: 'dib-tab',
            'aria-selected': view === 'global' ? 'true' : 'false', 'aria-controls': boardPanelId,
            tabIndex: view === 'global' ? 0 : -1,
            onClick: () => changeView('global'),
            onKeyDown: (event) => onTabKeyDown(event, 'global'),
          },
            h('span', null, t('tabs.global')),
            h('span', { className: 'dib-count' }, String(totalPending)),
          ),
        ),
        composer,
        errorBanner,
        chatError ? h('div', { className: 'dib-alert', role: 'alert' },
          h('span', { className: 'dib-alert-icon' }, h(Icon, { name: 'alert', size: 15 })),
          h('span', { className: 'dib-alert-text' }, chatError),
          h('button', { type: 'button', className: 'dib-text-btn', onClick: () => setChatError('') }, t('chat.dismiss')),
        ) : null,
        dragHint ? h('div', { className: 'dib-drag-hint', role: 'status' }, dragHint) : null,
        h('div', {
          className: 'dib-scroll', role: 'tabpanel', id: boardPanelId, ref: panelRef, tabIndex: 0,
          'aria-labelledby': view === 'project' ? projectTabId : globalTabId,
        },
          body,
          doneSection,
        ),
        undoEntry ? h('div', {
          className: 'dib-undo', role: 'status', 'aria-live': 'polite',
          onMouseEnter: () => setUndoHover(true),
          onMouseLeave: () => setUndoHover(false),
          onFocusCapture: () => setUndoFocused(true),
          onBlurCapture: (event) => {
            const next = event.relatedTarget
            if (!next || !event.currentTarget.contains(next)) setUndoFocused(false)
          },
        },
          h('span', { className: 'dib-undo-text' }, undoMessage),
          h('button', { type: 'button', ref: undoRef, className: 'dib-undo-btn', disabled: busy, onClick: undoLastAction }, t('undo.action')),
        ) : null,
      )
    }

    return {
      inject: ['slots', 'sidebarRight', 'sidebarRightTabs', 'locale'],
      apply(ctx) {
        sidebarOpen = () => ctx.sidebarRight.openTab('idea-board')

        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'idea-board: dictionaries')

        ctx.effect(() => ctx.sidebarRightTabs.register({
          id: 'dsh-idea-board.main',
          kind: 'idea-board',
          title: () => ctx.locale.bind(NS)('title'),
          guide: [{
            id: 'idea-board',
            order: 60,
            title: () => ctx.locale.bind(NS)('title'),
            description: () => ctx.locale.bind(NS)('subtitle'),
          }],
        }), 'idea-board: page definition')

        ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
          name: 'sidebar.right.pane.tab', key: 'dsh-idea-board.main', locale: NS,
        }, BoardTab)), 'idea-board: board tab')

        ctx.effect(() => ctx.slots.inject('conversation.session.header.utilities', () => ctx.slots.register({
          name: 'conversation.session.header.utilities', id: 'dsh-idea-board.entry', order: 60, locale: NS,
        }, HeaderButton)), 'idea-board: header entry')

        ctx.effect(() => ctx.slots.inject('conversation.chat.selection-actions', () => ctx.slots.register({
          name: 'conversation.chat.selection-actions', id: 'dsh-idea-board.selection', order: 110, locale: NS,
        }, SelectionCaptureAction)), 'idea-board: selection capture')

        // The side-chat button is only offered while the optional sidechat
        // plugin exposes its services; without it the board stays unchanged.
        if (typeof ctx.inject === 'function') {
          const ui = ctx.inject(['remote', 'remote:sidechat', 'sessions', 'conversation', 'sidebarRight'], (scope) => {
            sidechatBridge.setScope(scope)
            scope.effect(() => () => {
              if (sidechatBridge.getSnapshot() === scope) sidechatBridge.setScope(null)
            }, 'idea-board: sidechat availability')
          })
          if (ui && typeof ui.catch === 'function') ui.catch(() => {})
        }
      },
    }
  },
})
