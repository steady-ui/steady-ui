import { forwardRef, useId, useImperativeHandle, useMemo, useRef, useState, type ForwardedRef, type KeyboardEvent, type ReactNode, type Ref } from 'react'
import { useBrowserLayoutEffect } from '../tokens/use-browser-layout-effect.js'
import { extractMarkdownToc, type MarkdownHeading } from '../reader/markdown-parser.js'
import { MarkdownReader as NotesMarkdownReader } from '../reader/markdown-reader.js'
import { applyMarkdownCommand, indentMarkdown, insertMarkdownBlock, markdownTools, replaceMarkdownRange, type MarkdownEdit } from './markdown-commands.js'
import { countMarkdownStats } from './markdown-stats.js'
import './editor.css'

export { countMarkdownStats }
export type { MarkdownStats } from './markdown-stats.js'

export type MarkdownEditorMode = 'write' | 'split' | 'preview'
export type MarkdownEditorHandle = {
  /** Inserts a Markdown block at the active end of the last body selection. */
  insertMarkdown: (markdown: string) => void
  replaceMarkdown: (start: number, end: number, markdown: string) => void
  goToHeading: (id: string) => void
}
export type MarkdownEditorProps = {
  value: string
  onChange: (value: string) => void
  mode?: MarkdownEditorMode
  defaultMode?: MarkdownEditorMode
  onModeChange?: (mode: MarkdownEditorMode) => void
  showModeSwitch?: boolean
  showOutline?: boolean
  onHeadingSelect?: (heading: MarkdownHeading) => void
  statusExtra?: ReactNode
  placeholder?: string
  className?: string
  ref?: Ref<MarkdownEditorHandle>
}

const modeOptions = [
  { mode: 'write', label: '写作' },
  { mode: 'split', label: '分栏' },
  { mode: 'preview', label: '预览' },
] as const

export function WritingModeSwitch({ mode, onChange }: { mode: MarkdownEditorMode; onChange: (mode: MarkdownEditorMode) => void }) {
  return <div className="jn-editor-modes" role="group" aria-label="写作视图">
    {modeOptions.map(option => <button key={option.mode} type="button" aria-pressed={option.mode === mode}
      onClick={() => onChange(option.mode)}>{option.label}</button>)}
  </div>
}

export function WritingOutline({ headings, onSelect }: { headings: readonly MarkdownHeading[]; onSelect: (heading: MarkdownHeading) => void }) {
  return <nav className="jn-editor-outline" aria-label="正文大纲">
    {headings.length === 0 ? <p>添加标题后，大纲会显示在这里。</p> : <ol>
      {headings.map(heading => <li key={heading.id} data-level={heading.level}>
        <button type="button" onClick={() => onSelect(heading)}>{heading.text || '未命名章节'}</button>
      </li>)}
    </ol>}
  </nav>
}

// Locate the first line that makes the reader recognize this heading. Using the
// same parser preserves duplicate titles, nested headings and fenced code.
function headingOffset(value: string, headingIndex: number) {
  const lines = value.split('\n')
  const ends: number[] = []
  let offset = 0
  for (const line of lines) {
    offset += line.length
    ends.push(offset++)
  }
  let lo = 0
  let hi = lines.length - 1
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2)
    if (extractMarkdownToc(value.slice(0, ends[mid])).length > headingIndex) hi = mid
    else lo = mid + 1
  }
  if (/^\s*(?:>[ \t]*|(?:[-+*]|\d+[.)])[ \t]+)*(?:=+|-+)[ \t]*$/.test(lines[lo]) && lo > 0) lo--
  return lo === 0 ? 0 : ends[lo - 1] + 1
}

function revealCaret(textarea: HTMLTextAreaElement, position: number, alignTop: boolean) {
  const document = textarea.ownerDocument
  const style = document.defaultView?.getComputedStyle(textarea)
  if (!style || !textarea.parentElement) return
  const mirror = document.createElement('div')
  const caret = document.createElement('span')
  mirror.className = 'jn-editor-measure'
  mirror.style.inlineSize = textarea.clientWidth + 'px'
  mirror.style.padding = style.padding
  mirror.append(textarea.value.slice(0, position), caret)
  caret.textContent = textarea.value.slice(position, position + 1) === '\n' ? '\u200b' : textarea.value.slice(position, position + 1) || '\u200b'
  textarea.parentElement.append(mirror)
  const top = caret.offsetTop
  const bottom = top + Number.parseFloat(style.lineHeight)
  mirror.remove()
  if (alignTop || top < textarea.scrollTop) textarea.scrollTop = Math.max(0, top - Number.parseFloat(style.paddingTop))
  else if (bottom > textarea.scrollTop + textarea.clientHeight) textarea.scrollTop = bottom - textarea.clientHeight + Number.parseFloat(style.paddingBottom)
}

type PendingSelection = MarkdownEdit & { reveal?: boolean; direction?: HTMLTextAreaElement['selectionDirection'] }

function MarkdownEditorView(
  { value, onChange, mode, defaultMode = 'split', onModeChange, showModeSwitch = true, showOutline = false,
    onHeadingSelect, statusExtra, placeholder = '使用 Markdown 写下你的想法…', className }: MarkdownEditorProps,
  ref: ForwardedRef<MarkdownEditorHandle>,
) {
  const [localMode, setLocalMode] = useState(defaultMode)
  const textarea = useRef<HTMLTextAreaElement>(null)
  const preview = useRef<HTMLDivElement>(null)
  const pending = useRef<PendingSelection | null>(null)
  const passTab = useRef(false)
  const helpId = useId()
  const currentMode = mode ?? localMode
  const isPreview = currentMode === 'preview'
  const content = value.replace(/\r\n?/g, '\n')
  const headings = useMemo(() => extractMarkdownToc(content), [content])
  const stats = useMemo(() => countMarkdownStats(content), [content])
  const lineCount = useMemo(() => content.split('\n').length, [content])

  function changeMode(next: MarkdownEditorMode) {
    if (next === currentMode) return
    if (mode === undefined) setLocalMode(next)
    onModeChange?.(next)
  }

  function restoreSelection(input: HTMLTextAreaElement, edit: PendingSelection) {
    input.focus({ preventScroll: true })
    input.setSelectionRange(edit.start, edit.end, edit.direction)
    revealCaret(input, edit.direction === 'backward' ? edit.start : edit.end, false)
    if (edit.reveal) input.scrollIntoView({ block: 'nearest' })
  }

  useBrowserLayoutEffect(() => {
    const edit = pending.current
    if (!edit || edit.value !== content || !textarea.current || currentMode === 'preview') return
    pending.current = null
    restoreSelection(textarea.current, edit)
  })

  function commit(edit: PendingSelection) {
    pending.current = null
    if (currentMode === 'preview') changeMode('split')
    if (edit.value === content && textarea.current && currentMode !== 'preview') {
      restoreSelection(textarea.current, edit)
      return
    }
    pending.current = edit
    if (edit.value !== content) onChange(edit.value)
  }

  function goToHeading(id: string) {
    const index = headings.findIndex(heading => heading.id === id)
    if (index < 0) return
    const input = textarea.current
    const section = preview.current
    const heading = section && Array.from(section.querySelectorAll<HTMLElement>('[data-jn-heading]')).find(node => node.dataset.jnHeading === id)
    if (section && heading && currentMode !== 'write') {
      section.scrollTop += heading.getBoundingClientRect().top - section.getBoundingClientRect().top - Number.parseFloat(section.ownerDocument.defaultView?.getComputedStyle(section).paddingTop ?? '0')
      if (currentMode === 'preview') {
        heading.focus({ preventScroll: true })
        section.scrollIntoView({ block: 'nearest' })
      }
    }
    if (input && currentMode !== 'preview') {
      const offset = headingOffset(content, index)
      input.focus({ preventScroll: true })
      input.setSelectionRange(offset, offset)
      revealCaret(input, offset, true)
      input.scrollIntoView({ block: 'nearest' })
    }
  }

  useImperativeHandle(ref, () => ({
    insertMarkdown(markdown) {
      if (!markdown.trim()) return
      const input = textarea.current
      const at = input ? (input.selectionDirection === 'backward' ? input.selectionStart : input.selectionEnd) : content.length
      commit({ ...insertMarkdownBlock(content, { start: at, end: at }, markdown.replace(/\r\n?/g, '\n')), reveal: true })
    },
    replaceMarkdown(start, end, markdown) {
      commit({ ...replaceMarkdownRange(content, start, end, markdown.replace(/\r\n?/g, '\n')), reveal: true })
    },
    goToHeading,
  }))

  function format(command: typeof markdownTools[number]['id']) {
    const input = textarea.current
    if (!input) return
    const range = { start: input.selectionStart, end: input.selectionEnd }
    commit({ ...applyMarkdownCommand(command, content, range), direction: input.selectionDirection })
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    if (event.key === 'Escape') { passTab.current = true; return }
    const modified = event.metaKey || event.ctrlKey || event.altKey
    if (event.key === 'Tab' && !modified) {
      if (passTab.current) { passTab.current = false; return }
      event.preventDefault()
      const { selectionStart: start, selectionEnd: end, selectionDirection } = event.currentTarget
      commit({ ...indentMarkdown(content, { start, end }, event.shiftKey), direction: selectionDirection })
      return
    }
    passTab.current = false
    if (event.metaKey === event.ctrlKey || event.altKey) return
    const tool = markdownTools.find(item => 'key' in item && item.key === event.key.toLowerCase()
      && ('shift' in item) === event.shiftKey)
    if (!tool) return
    event.preventDefault()
    format(tool.id)
  }

  return <section className={['jn-editor-root', className].filter(Boolean).join(' ')} data-mode={currentMode} aria-label="Markdown 写作编辑器">
    <div className="jn-editor-header">
      <div className="jn-editor-format-strip">
        <div className="jn-editor-format" role="group" aria-label="Markdown 格式工具" aria-hidden={isPreview || undefined}>
          {[0, 1, 2, 3].map(group => <div className="jn-editor-tool-group" key={group}>
            {markdownTools.filter(tool => tool.group === group).map(tool => {
              const shortcut = 'key' in tool ? ('shift' in tool ? '⌘⇧' : '⌘') + tool.key.toUpperCase() : undefined
              return <button key={tool.id} type="button" disabled={isPreview} data-tool={tool.id} aria-label={tool.label}
                aria-keyshortcuts={'key' in tool ? `${'shift' in tool ? 'Meta+Shift' : 'Meta'}+${tool.key.toUpperCase()} ${'shift' in tool ? 'Control+Shift' : 'Control'}+${tool.key.toUpperCase()}` : undefined}
                title={shortcut ? `${tool.label} (${shortcut})` : tool.label}
                onMouseDown={event => event.preventDefault()} onClick={() => format(tool.id)}>{tool.symbol}</button>
            })}
          </div>)}
        </div>
        {isPreview && <span className="jn-editor-preview-label">正文预览</span>}
      </div>
      {showModeSwitch && <WritingModeSwitch mode={currentMode} onChange={changeMode} />}
    </div>
    <div className="jn-editor-workspace" data-outline={showOutline}>
      {showOutline && <div className="jn-editor-sidebar"><WritingOutline headings={headings} onSelect={heading => {
        goToHeading(heading.id)
        onHeadingSelect?.(heading)
      }} /></div>}
      <div className="jn-editor-panes">
        <div className="jn-editor-write-pane" hidden={isPreview}>
          <span className="jn-sr-only" id={helpId}>Tab 缩进，Shift + Tab 取消缩进。按 Esc 再按 Tab 可离开编辑区。</span>
          <textarea ref={textarea} className="jn-editor-source" aria-label="Markdown 正文" aria-describedby={helpId} value={content}
            placeholder={placeholder} onKeyDown={handleKeyDown} onBlur={() => { passTab.current = false }} onChange={event => {
              pending.current = null
              onChange(event.currentTarget.value)
            }} />
        </div>
        <div ref={preview} className="jn-editor-preview-pane" hidden={currentMode === 'write'} role="region" aria-label="Markdown 预览" tabIndex={0}>
          <NotesMarkdownReader content={content} />
        </div>
      </div>
    </div>
    <div className="jn-editor-status">
      <ul aria-label="正文统计">
        <li title={`${stats.chineseCharacters} 个汉字，${stats.englishWords} 个英文词`}>{stats.wordCount} 字</li>
        <li>约 {stats.readingMinutes} 分钟</li>
        <li>{lineCount} 行</li>
        <li>{headings.length} 个标题</li>
      </ul>
      {statusExtra != null && <div className="jn-editor-status-extra">{statusExtra}</div>}
    </div>
  </section>
}

export const NotesMarkdownEditor = /* @__PURE__ */ forwardRef(MarkdownEditorView)
export { NotesMarkdownEditor as MarkdownEditor }
