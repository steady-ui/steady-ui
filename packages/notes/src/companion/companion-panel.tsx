import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import type { HighlightTone } from '../reader/editorial-blocks.js'
import './companion.css'

export type CompanionTab = { id: string; label: ReactNode; content: ReactNode }
export type CompanionPanelProps = {
  tabs?: readonly CompanionTab[]
  activeTab?: string
  onTabChange?: (id: string) => void
  askPlaceholder?: string
  onAsk?: (question: string) => void
}
export type NoteCardProps = {
  quote?: ReactNode
  title: ReactNode
  meta?: ReactNode
  tone?: HighlightTone | 'neutral'
  children?: ReactNode
  tags?: readonly string[]
}

const defaultTabs: CompanionTab[] = [
  { id: 'ai', label: 'AI 伴读', content: '关于正文的问题会显示在这里。' },
  { id: 'notes', label: '批注', content: '尚无批注。' },
  { id: 'related', label: '关联', content: '暂无关联条目。' },
]

function ArrowUpIcon() {
  return <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M8 12.5V3.5M8 3.5L4 7.5M8 3.5L12 7.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
}

export function CompanionPanel({ tabs = defaultTabs, activeTab, onTabChange, askPlaceholder = '围绕正文继续追问…', onAsk }: CompanionPanelProps) {
  const id = useId()
  const buttons = useRef(new Map<string, HTMLButtonElement>())
  const [selected, setSelected] = useState(tabs[0]?.id)
  const [question, setQuestion] = useState('')
  const active = tabs.find(tab => tab.id === (activeTab ?? selected)) ?? tabs[0]
  const hasQuestion = question.trim().length > 0

  function select(tab: CompanionTab) {
    setSelected(tab.id)
    onTabChange?.(tab.id)
  }

  function navigate(event: KeyboardEvent, index: number) {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : step ? (index + step + tabs.length) % tabs.length : -1
    if (next < 0) return
    event.preventDefault()
    const tab = tabs[next]
    buttons.current.get(tab.id)?.focus({ preventScroll: true })
    select(tab)
  }

  return <section className="jn-companion-panel" aria-label="阅读伴读">
    {tabs.length > 0 && <>
      <div className="jn-companion-tabs" role="tablist" aria-label="伴读视图">
        {tabs.map((tab, index) => <button type="button" key={tab.id} role="tab"
          ref={element => { if (element) buttons.current.set(tab.id, element); else buttons.current.delete(tab.id) }}
          id={id + '-tab-' + index} aria-controls={id + '-panel-' + index}
          aria-selected={active?.id === tab.id} tabIndex={active?.id === tab.id ? 0 : -1}
          onClick={() => select(tab)} onKeyDown={event => navigate(event, index)}>{tab.label}</button>)}
      </div>
      <div className="jn-companion-body">
        {tabs.map((tab, index) => <div key={tab.id} role="tabpanel" tabIndex={0} hidden={active?.id !== tab.id}
          id={id + '-panel-' + index} aria-labelledby={id + '-tab-' + index}>{tab.content}</div>)}
      </div>
    </>}
    {onAsk && <div className="jn-companion-footer">
      <form className="jn-ask-box" onSubmit={event => {
        event.preventDefault()
        if (!question.trim()) return
        onAsk(question.trim())
        setQuestion('')
      }}>
        <input value={question} onChange={event => setQuestion(event.currentTarget.value)} aria-label="追问 AI" placeholder={askPlaceholder} />
        <button type="submit" aria-label="发送追问" disabled={!hasQuestion}><ArrowUpIcon /></button>
      </form>
    </div>}
  </section>
}

export function NoteCard({ quote, title, meta, tone = 'blue', children, tags }: NoteCardProps) {
  return <article className="jn-note-card" data-tone={tone}>
    {quote != null && <blockquote className="jn-note-quote">{quote}</blockquote>}
    <div className="jn-note-head">
      <strong className="jn-note-title">{title}</strong>
      {meta != null && <span className="jn-note-meta jn-mono">{meta}</span>}
    </div>
    {children != null && <div className="jn-note-body">{children}</div>}
    {tags && tags.length > 0 && <ul className="jn-note-tags">{tags.map((tag, index) => <li key={index}>{tag}</li>)}</ul>}
  </article>
}
