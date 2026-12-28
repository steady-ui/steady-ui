import { useSteadyText } from '../../tokens/locale'
import { Component, useCallback, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { AgentIcon as SteadyIcon } from './agent-icon'
import { SteadyButton } from '../../primitives/button'
import { SteadyEmptyState, SteadySkeleton } from '../../primitives/feedback'
import { SteadyAgentMessageNav } from './message-nav'
import { SteadyAgentMessageRow } from './message-row'
import type { AgentChatMessage, AgentEmptySuggestion, SteadyAgentMessageListProps } from './types'
import './messages.css'

const BOTTOM_GAP = 4
const NAV_TOP_GAP = 12
const WAITING_MESSAGE: AgentChatMessage = { id: '', role: 'assistant', content: '' }
const zhDEFAULT_SUGGESTIONS: readonly AgentEmptySuggestion[] = [
  { label: '了解这个项目', prompt: '帮我梳理这个项目的结构和主要入口。' },
  { label: '检查最近改动', prompt: '帮我检查最近的改动，指出可能的风险。' },
  { label: '排查一个问题', prompt: '帮我排查一个问题，先确认现象和可能的原因。' },
  { label: '拟定实现计划', prompt: '帮我把接下来的需求拆成可以验证的实现步骤。' },
]
const enDEFAULT_SUGGESTIONS: readonly AgentEmptySuggestion[] = [
  { label: 'Explore this project', prompt: 'Explain the structure and main entry points.' },
  { label: 'Review recent changes', prompt: 'Check recent changes for risks.' },
  { label: 'Debug an issue', prompt: 'Help me reproduce and diagnose an issue.' },
  { label: 'Plan implementation', prompt: 'Break the request into verifiable steps.' },
]

export function AgentEmptySuggestions({ suggestions, onSelect }: {
  suggestions: readonly AgentEmptySuggestion[]
  onSelect: (prompt: string) => void
}) {
  return <div className="cx-agent-message-suggestions">
    {suggestions.map(suggestion => (
      <SteadyButton key={suggestion.id ?? suggestion.prompt} className="cx-agent-message-suggestion"
        tone="outline" size="compact" title={suggestion.description} onClick={() => onSelect(suggestion.prompt)}>
        {suggestion.label}
      </SteadyButton>
    ))}
  </div>
}

function distanceFromBottom(scroller: HTMLDivElement) {
  return scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight
}

type TranscriptProps = {
  firstId?: string
  historyControl: boolean
  children: ReactNode
}
type ReadingAnchor = { node: HTMLElement; top: number }

class Transcript extends Component<TranscriptProps, Record<string, never>, ReadingAnchor | null> {
  private contentRef = { current: null as HTMLDivElement | null }

  // Read the old DOM before React inserts or removes the history controls and rows.
  getSnapshotBeforeUpdate(previous: TranscriptProps): ReadingAnchor | null {
    if (previous.firstId === this.props.firstId && previous.historyControl === this.props.historyControl) return null
    const content = this.contentRef.current
    const scroller = content?.parentElement
    if (!content || !scroller) return null
    const top = scroller.getBoundingClientRect().top
    const rows = content.querySelectorAll<HTMLElement>('[data-msg-idx]')
    let first = 0
    let last = rows.length
    while (first < last) {
      const middle = Math.floor((first + last) / 2)
      if (rows[middle].getBoundingClientRect().bottom <= top) first = middle + 1
      else last = middle
    }
    const node = rows[first]
    return node ? { node, top: node.getBoundingClientRect().top } : null
  }

  componentDidUpdate(_: TranscriptProps, __: Record<string, never>, anchor: ReadingAnchor | null) {
    const content = this.contentRef.current
    const scroller = content?.parentElement
    if (!scroller || !anchor || !content?.contains(anchor.node)) return
    const delta = anchor.node.getBoundingClientRect().top - anchor.top
    if (Math.abs(delta) > 0.5) scroller.scrollTop += delta
  }

  render() {
    return <div ref={this.contentRef} className="cx-agent-transcript">{this.props.children}</div>
  }
}

function HistoryControl({ loadingOlder, olderError, onLoadOlder }: Pick<SteadyAgentMessageListProps, 'loadingOlder' | 'olderError' | 'onLoadOlder'>) {
  const translate = useSteadyText()
  const pending = useRef(false)
  const [requesting, setRequesting] = useState(false)
  const [failed, setFailed] = useState(false)
  const busy = loadingOlder || requesting

  async function load() {
    if (!onLoadOlder || loadingOlder || pending.current) return
    pending.current = true
    setFailed(false)
    setRequesting(true)
    try {
      await onLoadOlder()
    } catch {
      setFailed(true)
    } finally {
      pending.current = false
      setRequesting(false)
    }
  }

  const error = olderError || (failed ? translate('Could not load earlier messages.', '加载更早记录失败。') : null)
  return (
    <div className="cx-agent-history">
      {onLoadOlder && <SteadyButton tone="ghost" size="compact" loading={busy} aria-busy={busy || undefined}
        onClick={() => void load()}>
        {!busy && <SteadyIcon name="chevronUp" size={14} />}
        {busy ? translate('Loading', '正在加载') : error ? translate('Retry loading', '加载失败，重试') : translate('Load earlier messages', '加载更早记录')}
      </SteadyButton>}
      {!busy && error && <span className="cx-agent-history-error" role="alert">{error}</span>}
      {busy && !onLoadOlder && <span role="status">{translate('Loading earlier messages…', '正在加载更早记录…')}</span>}
    </div>
  )
}

export function SteadyAgentMessageList(inputProps: SteadyAgentMessageListProps) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const DEFAULT_SUGGESTIONS = isEnglish ? enDEFAULT_SUGGESTIONS : zhDEFAULT_SUGGESTIONS
  const {
  messages, streaming = false, loading = false, density = 'full', scrollKey, hasOlder, loadingOlder, olderError,
  onLoadOlder, emptyTitle = translate('Start a new chat', '开始新的对话'), emptyDescription = translate('Ask a question, explore ideas or give the agent a task.', '提问、讨论思路，或让 Agent 帮你处理一项任务。'),
  emptyIcon, suggestions = DEFAULT_SUGGESTIONS, onSelectSuggestion, showMessageNav = true, messageNavPresentation = 'turn-rail',
  messageNavMinEntries = messageNavPresentation === 'turn-rail' ? 1 : 3, onEdit, ...rowProps
} = inputProps
  const scrollerRef = useRef<HTMLDivElement>(null)
  const pinned = useRef(true)
  const readPrevious = useRef<{ messages: readonly AgentChatMessage[]; loading: boolean; user?: AgentChatMessage }>(undefined)
  const [showReturn, setShowReturn] = useState(false)
  const hasHistoryControl = !!(hasOlder || loadingOlder || olderError)
  let latestUserIndex = -1
  let latestAssistantIndex = -1
  for (let index = messages.length - 1; index >= 0; index--) {
    const { role } = messages[index]
    if (role === 'user') {
      latestUserIndex = index
      break
    }
    if (role === 'assistant' && latestAssistantIndex < 0) latestAssistantIndex = index
  }
  const lastUser = messages[latestUserIndex]
  const showWaiting = streaming && latestAssistantIndex < 0
  const visibleNav = !loading && showMessageNav && latestUserIndex >= 0
  const isEmpty = !loading && !messages.length && !streaming && !hasHistoryControl

  const syncLayout = useCallback(() => {
    const scroller = scrollerRef.current
    if (!scroller) return
    if (pinned.current) scroller.scrollTop = scroller.scrollHeight
    setShowReturn(!pinned.current && distanceFromBottom(scroller) > BOTTOM_GAP)
  }, [])

  const toBottom = useCallback(() => {
    pinned.current = true
    syncLayout()
  }, [syncLayout])

  useLayoutEffect(() => {
    const scroller = scrollerRef.current
    const transcript = scroller?.firstElementChild
    if (!scroller || !transcript) return
    readPrevious.current = undefined
    pinned.current = true
    let scrollTop = scroller.scrollTop
    let scrollHeight = scroller.scrollHeight
    let clientHeight = scroller.clientHeight
    let touchY: number | undefined
    let draggingScrollbar = false

    function remember() {
      scrollTop = scroller!.scrollTop
      scrollHeight = scroller!.scrollHeight
      clientHeight = scroller!.clientHeight
    }

    function onScroll() {
      const el = scroller!
      const layoutChanged = el.scrollHeight !== scrollHeight || el.clientHeight !== clientHeight
      const distance = distanceFromBottom(el)
      if ((!layoutChanged || draggingScrollbar) && el.scrollTop !== scrollTop) {
        pinned.current = el.scrollTop > scrollTop && distance <= BOTTOM_GAP
      }
      remember()
      setShowReturn(!pinned.current && distance > BOTTOM_GAP)
    }

    function onWheel(event: WheelEvent) {
      if (event.deltaY < 0 && !event.ctrlKey && scroller!.scrollTop > 0) pinned.current = false
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || (event.target instanceof Element &&
        event.target.closest('input, textarea, select, [contenteditable], button, a'))) return
      if (scroller!.scrollTop > 0 && (['ArrowUp', 'PageUp', 'Home'].includes(event.key) || (event.key === ' ' && event.shiftKey))) {
        pinned.current = false
      }
    }

    function onTouchStart(event: TouchEvent) {
      touchY = event.touches.length === 1 ? event.touches[0].clientY : undefined
    }

    function onTouchMove(event: TouchEvent) {
      const nextY = event.touches.length === 1 ? event.touches[0].clientY : undefined
      if (touchY !== undefined && nextY !== undefined && nextY > touchY && scroller!.scrollTop > 0) pinned.current = false
      touchY = nextY
    }

    function onPointerDown(event: PointerEvent) {
      const el = scroller!
      if (event.button !== 0 || event.target !== el || el.scrollHeight <= el.clientHeight) return
      const left = el.getBoundingClientRect().left + el.clientLeft
      if (event.clientX >= left + el.clientWidth || event.clientX < left) draggingScrollbar = true
    }

    function endDrag() {
      draggingScrollbar = false
    }

    function resized() {
      if (!draggingScrollbar) syncLayout()
      remember()
    }

    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resized)
    observer?.observe(scroller)
    observer?.observe(transcript)
    scroller.addEventListener('scroll', onScroll, { passive: true })
    scroller.addEventListener('wheel', onWheel, { passive: true })
    scroller.addEventListener('touchstart', onTouchStart, { passive: true })
    scroller.addEventListener('touchmove', onTouchMove, { passive: true })
    scroller.addEventListener('keydown', onKeyDown)
    scroller.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointerup', endDrag)
    window.addEventListener('pointercancel', endDrag)
    window.addEventListener('resize', resized)
    return () => {
      observer?.disconnect()
      scroller.removeEventListener('scroll', onScroll)
      scroller.removeEventListener('wheel', onWheel)
      scroller.removeEventListener('touchstart', onTouchStart)
      scroller.removeEventListener('touchmove', onTouchMove)
      scroller.removeEventListener('keydown', onKeyDown)
      scroller.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointerup', endDrag)
      window.removeEventListener('pointercancel', endDrag)
      window.removeEventListener('resize', resized)
    }
  }, [scrollKey, syncLayout])

  useLayoutEffect(() => {
    const previous = readPrevious.current
    readPrevious.current = { messages, loading, user: lastUser }
    const firstPreviousId = previous?.messages[0]?.id
    const previousFirstNow = firstPreviousId === undefined ? -1 : messages.findIndex(message => message.id === firstPreviousId)
    const latestUserChanged = lastUser && (lastUser.id !== previous?.user?.id || lastUser.content !== previous?.user?.content)
    const newUserTurn = latestUserChanged && latestUserIndex >= previousFirstNow &&
      !previous?.messages.some(message => message.id === lastUser.id && message.content === lastUser.content)
    if (!previous || (previous.loading && !loading) || newUserTurn) toBottom()
    else if (typeof ResizeObserver === 'undefined') syncLayout()
  }, [messages, loading, lastUser, latestUserIndex, scrollKey, syncLayout, toBottom])

  const navigate = useCallback((index: number) => {
    const scroller = scrollerRef.current
    const row = scroller?.querySelector<HTMLElement>(`[data-msg-idx="${index}"]`)
    if (!scroller || !row) return
    const top = scroller.scrollTop + row.getBoundingClientRect().top - scroller.getBoundingClientRect().top - NAV_TOP_GAP
    pinned.current = top >= scroller.scrollHeight - scroller.clientHeight
    setShowReturn(!pinned.current && distanceFromBottom(scroller) > BOTTOM_GAP)
    row.focus({ preventScroll: true })
    scroller.scrollTo({ top, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }, [])

  return (
    <section className="cx-agent-message-list" data-density={density}
      data-empty={isEmpty || undefined} aria-label={translate('Chat history', "对话记录")} aria-busy={loading || undefined}>
      <div className="cx-agent-message-scroll" ref={scrollerRef} tabIndex={0} aria-label={translate('Messages', "消息列表")}>
        <Transcript key={scrollKey} firstId={loading ? undefined : messages[0]?.id} historyControl={!loading && hasHistoryControl}>
          {loading ? (
            <div className="cx-agent-message-loading"><SteadySkeleton label={translate('Loading chat history', "正在加载对话记录")} rows={6} /></div>
          ) : isEmpty ? (
            <div className="cx-agent-message-empty">
              <SteadyEmptyState title={emptyTitle} description={emptyDescription}
                artwork={emptyIcon ?? <SteadyIcon name="chat" size={29} />}
                action={onSelectSuggestion && suggestions.length > 0 ? (
                  <AgentEmptySuggestions suggestions={suggestions} onSelect={onSelectSuggestion} />
                ) : undefined} />
            </div>
          ) : (
            <>
              {hasHistoryControl && <HistoryControl loadingOlder={loadingOlder} olderError={olderError} onLoadOlder={onLoadOlder} />}
              {messages.map((message, index) => (
                <SteadyAgentMessageRow {...rowProps} key={`message:${message.id}`} message={message} index={index} density={density}
                  onEdit={streaming ? undefined : onEdit} isLatest={!showWaiting && index === messages.length - 1}
                  streaming={streaming && index === latestAssistantIndex} />
              ))}
              {showWaiting && <SteadyAgentMessageRow key="waiting" message={WAITING_MESSAGE} index={messages.length}
                density={density} streaming isLatest assistantDisplayName={rowProps.assistantDisplayName} />}
            </>
          )}
        </Transcript>
      </div>
      {!loading && showReturn && (
        <div className="cx-agent-message-scroll-overlay">
          <button type="button" className="cx-agent-message-return" onClick={event => {
            if (event.detail === 0) scrollerRef.current?.focus({ preventScroll: true })
            toBottom()
          }}>
            <SteadyIcon name="arrowDown" size={15} />{translate('Jump to bottom', '回到底部')}
          </button>
        </div>
      )}
      {visibleNav && <SteadyAgentMessageNav key={scrollKey} messages={messages} onNavigate={navigate}
        presentation={density === 'compact' ? 'floating' : messageNavPresentation} minEntries={messageNavMinEntries}
        scrollContainerRef={scrollerRef} />}
    </section>
  )
}
