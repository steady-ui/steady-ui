import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { CompanionPanel, NoteCard } from '../companion/companion-panel.js'
import { SelectionToolbar } from '../companion/selection-toolbar.js'
import { AiBriefCard, TranscriptClip, type AiBriefPoint, type HighlightTone } from '../reader/editorial-blocks.js'
import { MarkdownReader, type MarkdownSelection } from '../reader/markdown-reader.js'
import { ReaderShell } from '../shell/reader-shell.js'
import { Theme, type NotesThemeProps } from '../tokens/theme.js'
import { sampleDocument } from './sample-data.js'
import './templates.css'

export type NotesMediaImage = { src: string; alt: string; caption?: string }
export type NotesRelatedItem = { title: string; description?: string; tags?: readonly string[]; onClick?: () => void }
export type NotesReaderDocument = {
  title: string
  content: string
  source?: string
  date?: string
  readingTime?: string
  lead?: string
  image?: NotesMediaImage
  brief?: readonly AiBriefPoint[]
  clip?: NotesMediaImage & { time: string; label?: string; quote: string }
  related?: readonly NotesRelatedItem[]
}
export type NotesAnnotation = { title: string; quote?: string; text?: string; tone?: HighlightTone; tags?: readonly string[] }
export type ReaderTemplateProps = Pick<NotesThemeProps, 'theme' | 'preset'> & {
  document?: NotesReaderDocument
  onBack?: () => void
  backLabel?: string
  action?: ReactNode
  initialNotes?: readonly NotesAnnotation[]
  onAddNote?: (note: NotesAnnotation) => void
  onSaveQuote?: (quote: string) => void
  onAsk?: (question: string, document: NotesReaderDocument) => string | void | Promise<string | void>
}

type Exchange = { id: number; question: string; response?: string }

export function ReaderTemplate({ document = sampleDocument, theme, preset, onBack, backLabel, action,
  initialNotes, onAddNote, onSaveQuote, onAsk }: ReaderTemplateProps) {
  const [notes, setNotes] = useState<readonly NotesAnnotation[]>(initialNotes ?? [])
  const [activeTab, setActiveTab] = useState('ai')
  const [selection, setSelection] = useState<MarkdownSelection | null>(null)
  const [draft, setDraft] = useState('')
  const [draftQuote, setDraftQuote] = useState('')
  const [exchanges, setExchanges] = useState<Exchange[]>([])
  const [notice, setNotice] = useState('')
  const sequence = useRef(0)
  const dialog = useRef<HTMLDialogElement>(null)
  const highlightedRanges = useRef<{ key: string; range: Range }[]>([])

  useEffect(() => {
    const ranges = highlightedRanges.current
    return () => {
      for (const { key, range } of ranges) CSS.highlights.get(key)?.delete(range)
      ranges.length = 0
    }
  }, [document.content])

  const reportSelection = useCallback((next: MarkdownSelection) => setSelection(next.text ? next : null), [])
  const clearSelection = useCallback(() => setSelection(null), [])

  function beginNote(quote = '') {
    setDraft('')
    setDraftQuote(quote)
    clearSelection()
    dialog.current?.showModal()
  }

  function addNote(note: NotesAnnotation) {
    setNotes(current => [note, ...current])
    setActiveTab('notes')
    onAddNote?.(note)
  }

  function highlight(tone: HighlightTone) {
    if (!selection) return
    const key = 'jn-reading-' + tone
    const current = dialog.current?.ownerDocument.getSelection()
    if ('highlights' in CSS && typeof Highlight !== 'undefined' && current?.rangeCount && !current.isCollapsed) {
      const range = current.getRangeAt(0).cloneRange()
      const group = CSS.highlights.get(key) ?? new Highlight()
      group.add(range)
      CSS.highlights.set(key, group)
      highlightedRanges.current.push({ key, range })
      current.removeAllRanges()
    }
    addNote({ title: '高亮', quote: selection.text, tone })
    setNotice('已添加高亮')
    clearSelection()
  }

  async function ask(question: string) {
    const id = ++sequence.current
    setActiveTab('ai')
    setExchanges(previous => [{ id, question }, ...previous])
    try {
      const suggestion = document.brief?.find(point => point.label && question.includes(point.label)) ?? document.brief?.[0]
      const response = onAsk ? await onAsk(question, document)
        : suggestion ? '示例回应 · ' + suggestion.text
          : '示例回应 · 可以从正文选一处与你的问题相关的段落，写下需要核对的依据。'
      setExchanges(previous => previous.map(exchange => exchange.id === id ? { ...exchange, response: response || '问题已交给应用处理。' } : exchange))
    } catch {
      setExchanges(previous => previous.map(exchange => exchange.id === id ? { ...exchange, response: '发送失败，请再试一次。' } : exchange))
    }
  }

  return <Theme theme={theme} preset={preset} className="jn-page-template">
    <ReaderShell onBack={onBack} backLabel={backLabel} topMeta={action} companion={
      <CompanionPanel activeTab={activeTab} onTabChange={setActiveTab} onAsk={question => void ask(question)} tabs={[
        { id: 'ai', label: 'AI 伴读', content: <>
          <div className="jn-exchanges" aria-live="polite">{exchanges.map(({ id, question, response }) =>
            <NoteCard key={id} title={question}>{response ?? '正在处理…'}</NoteCard>)}</div>
          {document.brief?.map(({ label, text }, index) => <NoteCard title={label ?? '速览要点'} key={index}>{text}</NoteCard>)}
          {!exchanges.length && !document.brief?.length && <p>围绕正文输入你的问题。</p>}
        </> },
        { id: 'notes', label: '批注', content: <>
          <button className="jn-button jn-add-note" type="button" onClick={() => beginNote()}>＋ 新增批注</button>
          {!notes.length && <p>选中文章中的一段文字，也可以为它写批注。</p>}
          {notes.map((note, index) => <NoteCard key={notes.length - index} title={note.title} tone={note.tone ?? 'blue'}
            quote={note.quote} tags={note.tags}>{note.text}</NoteCard>)}
        </> },
        { id: 'related', label: '关联', content: document.related?.length ? document.related.map((item, index) =>
          <NoteCard key={index} title={item.onClick ? <button type="button" className="jn-button" onClick={item.onClick}>{item.title}</button> : item.title}
            tags={item.tags}>{item.description}</NoteCard>) : <p>暂无关联条目。</p> },
      ]} />
    }>
      <header className="jn-template-article-head">
        {(document.source || document.date || document.readingTime) && <div className="jn-template-article-meta">
          {document.source && <span className="jn-template-source">{document.source}</span>}
          {document.date && <span className="jn-mono">{document.date}</span>}
          {document.readingTime && <span className="jn-mono">{document.readingTime}</span>}
        </div>}
        <h1>{document.title}</h1>
        {document.lead && <p>{document.lead}</p>}
      </header>
      {document.image && <figure className="jn-template-hero">
        <img src={document.image.src} alt={document.image.alt} />
        {document.image.caption && <figcaption>{document.image.caption}</figcaption>}
      </figure>}
      {document.brief?.length ? <div className="jn-template-brief"><AiBriefCard points={document.brief} /></div> : null}
      <MarkdownReader content={document.content} showToc onSelectText={reportSelection} />
      {document.clip && <div className="jn-template-clip"><TranscriptClip
        media={<img src={document.clip.src} alt={document.clip.alt} loading="lazy" />}
        timestamp={document.clip.time} label={document.clip.label} quote={document.clip.quote}
      /></div>}
    </ReaderShell>
    {selection?.rect && <SelectionToolbar rect={selection.rect} onDismiss={clearSelection} onHighlight={highlight}
      onNote={() => beginNote(selection.text)}
      onAskAi={() => { void ask('如何理解「' + selection.text + '」？'); clearSelection(); setNotice('已在 AI 伴读中提交追问') }}
      onSaveQuote={() => {
        onSaveQuote?.(selection.text)
        addNote({ title: '摘录', quote: selection.text, tags: ['摘录'] })
        clearSelection()
        setNotice('已保存摘录')
      }} />}
    <span className="jn-sr-only" role="status">{notice}</span>
    <dialog className="jn-note-dialog" ref={dialog} aria-label="新增批注">
      <form method="dialog" onSubmit={event => {
        const button = (event.nativeEvent as SubmitEvent).submitter
        if (button?.getAttribute('value') !== 'save') return
        if (!draft.trim()) { event.preventDefault(); return }
        addNote({ title: '阅读批注', quote: draftQuote || undefined, text: draft.trim() })
        setNotice('已添加批注')
      }}>
        <h2>新增批注</h2>
        {draftQuote && <blockquote>{draftQuote}</blockquote>}
        <label>批注内容<textarea value={draft} onChange={event => setDraft(event.currentTarget.value)} autoFocus rows={4} /></label>
        <div className="jn-note-dialog-actions">
          <button type="submit" className="jn-button" value="cancel">取消</button>
          <button type="submit" className="jn-button jn-primary" value="save" disabled={!draft.trim()}>保存批注</button>
        </div>
      </form>
    </dialog>
  </Theme>
}
