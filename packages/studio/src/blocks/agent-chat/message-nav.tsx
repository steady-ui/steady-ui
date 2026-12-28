import { useSteadyText } from '../../tokens/locale'
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { AgentIcon as SteadyIcon } from './agent-icon'
import { parseMarkdown } from '../../primitives/markdown-inline'
import type { MarkdownBlock, MarkdownInline } from '../../primitives/markdown-inline'
import { getAgentMessageBody } from './message-body'
import type { AgentChatMessage, SteadyAgentMessageNavProps } from './types'
import './messages.css'

type Filter = 'all' | 'human' | 'agent'
type Turn = {
  id: string
  index: number
  source: Exclude<Filter, 'all'>
  question: string
  tools: number
}

const zhFILTERS = [
  { value: 'all', label: '全部' },
  { value: 'human', label: '人' },
  { value: 'agent', label: 'Agent' },
] as const
const enFILTERS = [
  { value: 'all', label: 'All' },
  { value: 'human', label: 'Human' },
  { value: 'agent', label: 'Agent' },
] as const

function buildTurns(messages: readonly AgentChatMessage[], countTools: boolean, translate: ReturnType<typeof useSteadyText>) {
  const turns: Turn[] = []
  for (const [index, message] of messages.entries()) {
    if (message.role === 'user') {
      turns.push({
        id: message.id, index, source: message.senderKind === 'agent' || message.senderKind === 'system' ? 'agent' : 'human',
        question: message.content.trim() || translate('Image or attachment', '图片或附件'), tools: 0,
      })
    } else if (countTools && message.role === 'assistant' && turns.length && message.blocks) {
      for (const block of message.blocks) if (block.type === 'tool') turns[turns.length - 1].tools++
    }
  }
  return turns
}

function inlineText(tokens: MarkdownInline[]): string {
  return tokens.map(token => {
    if (typeof token === 'string') return token
    if (token.type === 'break') return '\n'
    if (token.type === 'code') return token.text
    return inlineText(token.children)
  }).join('')
}

function blockText(blocks: MarkdownBlock[]): string {
  return blocks.map(block => {
    if (block.type === 'rule') return ''
    if (block.type === 'code') return block.text
    if (block.type === 'quote') return blockText(block.blocks)
    if (block.type === 'list') return block.items.map((item, i) =>
      `${block.ordered ? `${(block.start ?? 1) + i}.` : '•'} ${blockText(item.blocks)}`).join('\n')
    if (block.type === 'table') return [block.header, ...block.rows].map(row => row.map(inlineText).join(' · ')).join('\n')
    return inlineText(block.children)
  }).filter(Boolean).join('\n')
}

function answerPreview(messages: readonly AgentChatMessage[], from: number, to: number, translate: ReturnType<typeof useSteadyText>) {
  for (let index = to - 1; index > from; index--) {
    const message = messages[index]
    if (message.role !== 'assistant') continue
    const body = getAgentMessageBody(message).trim()
    if (body) {
      const sample = body.slice(0, 1200)
      return blockText(parseMarkdown(sample)).trim() || sample
    }
  }
  return translate('No answer yet', '暂无回答')
}

function useReadingTurn(
  scrollContainerRef: SteadyAgentMessageNavProps['scrollContainerRef'],
  turns: Turn[],
  visible: boolean,
) {
  const [activeId, setActiveId] = useState<string>()
  const currentTurns = useRef(turns)
  const refreshRef = useRef<() => void>(undefined)
  const signature = JSON.stringify(turns.map(({ id, index }) => [id, index]))

  useLayoutEffect(() => { currentTurns.current = turns }, [turns])
  useLayoutEffect(() => { refreshRef.current?.() }, [signature])

  useEffect(() => {
    const container = scrollContainerRef?.current
    const content = container?.firstElementChild
    if (!container || !content || !visible) return
    let frame = 0
    let anchors: { id: string; node: HTMLElement }[] | undefined

    function readAnchors() {
      const nodes = new Map(Array.from(content!.querySelectorAll<HTMLElement>('[data-msg-idx]'),
        node => [Number(node.dataset.msgIdx), node]))
      return currentTurns.current.flatMap(turn => {
        const node = nodes.get(turn.index)
        return node ? [{ id: turn.id, node }] : []
      })
    }

    function update() {
      frame = 0
      const { clientHeight, scrollHeight, scrollTop } = container!
      const entries = currentTurns.current
      if (scrollHeight > clientHeight && scrollHeight - clientHeight - scrollTop <= 4) {
        setActiveId(entries[entries.length - 1]?.id)
        return
      }
      anchors ??= readAnchors()
      const line = container!.getBoundingClientRect().top + Math.min(100, clientHeight / 3)
      let first = 0
      let last = anchors.length
      while (first < last) {
        const middle = Math.floor((first + last) / 2)
        if (anchors[middle].node.getBoundingClientRect().top <= line) first = middle + 1
        else last = middle
      }
      setActiveId(anchors[Math.max(0, first - 1)]?.id ?? entries[0]?.id)
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update)
    }

    refreshRef.current = () => { anchors = undefined; schedule() }
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule)
    observer?.observe(container)
    observer?.observe(content)
    container.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    schedule()
    return () => {
      refreshRef.current = undefined
      cancelAnimationFrame(frame)
      observer?.disconnect()
      container.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [scrollContainerRef, visible])

  return [activeId ?? turns[0]?.id, setActiveId] as const
}

export function SteadyAgentMessageNav({
  messages, onNavigate, presentation = 'turn-rail', minEntries = presentation === 'turn-rail' ? 1 : 3, scrollContainerRef,
}: SteadyAgentMessageNavProps) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const FILTERS = isEnglish ? enFILTERS : zhFILTERS
  const [narrow, setNarrow] = useState(false)
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState<Filter>('all')
  const [previewId, setPreviewId] = useState<string>()
  const railRef = useRef<HTMLElement>(null)
  const previewRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLElement>(null)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const previewDomId = useId()
  const panelId = useId()
  const rail = presentation === 'turn-rail' && !narrow
  const panelOpen = !rail && open
  const turns = useMemo(() => buildTurns(messages, panelOpen, translate), [messages, panelOpen, translate])
  const visible = turns.length > 0 && turns.length >= minEntries
  const [activeId, setActiveId] = useReadingTurn(scrollContainerRef, turns, visible)
  const previewIndex = rail && visible ? turns.findIndex(turn => turn.id === previewId) : -1
  const preview = turns[previewIndex]
  const previewFrom = preview?.index
  const previewTo = turns[previewIndex + 1]?.index ?? messages.length
  const answer = useMemo(() => previewFrom === undefined ? '' : answerPreview(messages, previewFrom, previewTo, translate),
    [messages, previewFrom, previewTo, translate])

  useLayoutEffect(() => {
    const container = scrollContainerRef?.current
    if (!container || presentation !== 'turn-rail') return
    const measure = () => setNarrow(container.clientWidth < 640)
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    observer?.observe(container)
    window.addEventListener('resize', measure)
    measure()
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [presentation, scrollContainerRef])

  const cancelClose = useCallback(() => clearTimeout(closeTimer.current), [])
  useEffect(() => cancelClose, [cancelClose])

  useLayoutEffect(() => {
    cancelClose()
    setOpen(false)
    setPreviewId(undefined)
  }, [rail, visible, cancelClose])

  function closeSoon() {
    cancelClose()
    closeTimer.current = setTimeout(() => {
      const focused = railRef.current?.querySelector<HTMLButtonElement>('[data-turn-id]:focus-visible')
      setPreviewId(focused?.dataset.turnId)
    }, 120)
  }

  useLayoutEffect(() => {
    const tickList = railRef.current
    const current = tickList?.querySelector<HTMLElement>('[aria-current="step"]')
    if (!tickList || !current || previewId) return
    if (current.offsetTop < tickList.scrollTop) tickList.scrollTop = current.offsetTop
    else if (current.offsetTop + current.offsetHeight > tickList.scrollTop + tickList.clientHeight) {
      tickList.scrollTop = current.offsetTop + current.offsetHeight - tickList.clientHeight
    }
  }, [activeId, previewId, rail, visible])

  useLayoutEffect(() => {
    const popup = previewRef.current
    const tickList = railRef.current
    if (previewFrom === undefined || !popup || !tickList) return
    const anchor = tickList.querySelector<HTMLElement>(`[data-turn-index="${previewFrom}"]`)
    if (!anchor) return
    if (typeof popup.showPopover === 'function') {
      popup.setAttribute('popover', 'manual')
      popup.showPopover()
    }
    const position = () => {
      const tick = anchor.getBoundingClientRect()
      const bounds = tickList.getBoundingClientRect()
      if (tick.bottom <= bounds.top || tick.top >= bounds.bottom) {
        setPreviewId(undefined)
        return
      }
      const { width, height } = popup.getBoundingClientRect()
      const viewportRight = window.innerWidth - 12
      const preferredLeft = tick.right + 8 + width <= viewportRight ? tick.right + 8 : tick.left - 8 - width
      const left = Math.max(12, Math.min(preferredLeft, viewportRight - width))
      const top = Math.max(12, Math.min(tick.top + (tick.height - height) / 2, window.innerHeight - height - 12))
      popup.style.left = `${left}px`
      popup.style.top = `${top}px`
    }
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(position)
    observer?.observe(popup)
    observer?.observe(tickList)
    position()
    window.addEventListener('scroll', position, true)
    window.addEventListener('resize', position)
    return () => {
      observer?.disconnect()
      popup.removeAttribute('popover')
      window.removeEventListener('scroll', position, true)
      window.removeEventListener('resize', position)
    }
  }, [previewFrom])

  useEffect(() => {
    if (!panelOpen && !preview) return
    function dismiss(event: PointerEvent) {
      if (!(event.target instanceof Node)) return
      if (!triggerRef.current?.contains(event.target) && !panelRef.current?.contains(event.target)) setOpen(false)
      if (!railRef.current?.contains(event.target) && !previewRef.current?.contains(event.target)) {
        cancelClose()
        setPreviewId(undefined)
      }
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      if (panelOpen) {
        setOpen(false)
        if (panelRef.current?.contains(document.activeElement)) triggerRef.current?.focus({ preventScroll: true })
      }
      cancelClose()
      setPreviewId(undefined)
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('keydown', escape)
    }
  }, [panelOpen, preview?.id, cancelClose])

  function navigate(turn: Turn) {
    cancelClose()
    setOpen(false)
    setPreviewId(undefined)
    setActiveId(turn.id)
    onNavigate(turn.index)
  }

  if (!visible) return null
  if (rail) return (
    <>
      <nav className="cx-agent-turn-rail" ref={railRef} aria-label={translate('Turn navigation', "轮次导览")} onPointerLeave={closeSoon}>
        {turns.map((turn, index) => (
          <button type="button" key={turn.id} className="cx-agent-turn-tick"
            data-turn-id={turn.id} data-turn-index={turn.index}
            data-proximity={preview ? Math.min(3, Math.abs(index - previewIndex)) : undefined}
            aria-current={turn.id === activeId ? 'step' : undefined}
            aria-describedby={turn.id === previewId ? previewDomId : undefined}
            aria-label={translate("Turn {index}, {value2}", "第 {index} 轮，{value2}", { index: index + 1, value2: turn.question.slice(0, 120) })}
            onPointerEnter={event => {
              if (event.pointerType !== 'touch') { cancelClose(); setPreviewId(turn.id) }
            }}
            onFocus={() => { cancelClose(); setPreviewId(turn.id) }}
            onBlur={closeSoon}
            onClick={() => navigate(turn)}>
            <span aria-hidden="true" />
          </button>
        ))}
      </nav>
      {preview && (
        <div id={previewDomId} ref={previewRef} role="tooltip" className="cx-agent-turn-preview"
          onPointerEnter={cancelClose} onPointerLeave={closeSoon}>
          <div className="cx-agent-turn-preview-line"><b>Q</b><span title={preview.question}>{preview.question}</span></div>
          <div className="cx-agent-turn-preview-line cx-agent-turn-preview-answer"><b>A</b><span>{answer}</span></div>
        </div>
      )}
    </>
  )

  const human = turns.filter(turn => turn.source === 'human').length
  const counts = { all: turns.length, human, agent: turns.length - human }
  const activeFilter = counts[filter] ? filter : 'all'
  return (
    <>
      <button type="button" ref={triggerRef} className="cx-agent-nav-trigger" aria-expanded={panelOpen}
        aria-controls={panelId} aria-label={translate('Chat navigation', "对话导览")} title={translate('Chat navigation', "对话导览")} onClick={() => setOpen(!panelOpen)}>
        <SteadyIcon name="list" size={16} />
      </button>
      {panelOpen && (
        <nav id={panelId} ref={panelRef} className="cx-agent-nav-panel" aria-label={translate('Chat navigation', "对话导览")}>
          <header className="cx-agent-nav-header">
            <strong>{translate('Chat navigation', '对话导览')}</strong>
            <div className="cx-agent-nav-filters" role="group" aria-label={translate('Filter by sender', "发送者筛选")}>
              {FILTERS.map(({ value, label }) => (
                <button type="button" key={value} className="cx-agent-nav-filter" aria-pressed={activeFilter === value}
                  disabled={!counts[value]} onClick={() => setFilter(value)}>{label} <span>{counts[value]}</span></button>
              ))}
            </div>
          </header>
          <ol className="cx-agent-nav-entries">
            {turns.map((turn, index) => (activeFilter === 'all' || activeFilter === turn.source) && (
              <li key={turn.id}>
                <button type="button" className="cx-agent-nav-entry" aria-current={turn.id === activeId ? 'step' : undefined}
                  title={turn.question} onClick={() => navigate(turn)}>
                  <span className="cx-agent-nav-index">{index + 1}</span>
                  <span className="cx-agent-nav-summary">
                    <span className="cx-agent-nav-question">{turn.question}</span>
                    {turn.tools > 0 && <span className="cx-agent-nav-tools"><SteadyIcon name="terminal" size={13} />{turn.tools} {isEnglish ? (turn.tools === 1 ? 'tool call' : 'tool calls') : '次工具调用'}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
      )}
    </>
  )
}
