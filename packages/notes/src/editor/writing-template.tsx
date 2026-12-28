import { useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { CompanionPanel as NotesCompanionPanel } from '../companion/companion-panel.js'
import { extractMarkdownToc } from '../reader/markdown-parser.js'
import { Theme, type NotesThemeProps } from '../tokens/theme.js'
import { escapeMarkdownLabel } from './markdown-commands.js'
import { NotesMarkdownEditor, WritingModeSwitch, WritingOutline, type MarkdownEditorHandle, type MarkdownEditorMode } from './markdown-editor.js'
import { NotesWritingHeader, WritingSaveIndicator, type WritingMetadata, type WritingSaveState } from './writing-meta.js'

export type NotesWritingDraft = WritingMetadata & { content: string }
export type WritingSuggestion = { id: string; title: string; original: string; replacement: string }
export type WritingReference = { id: string; title: string; quote?: string; url?: string }
export type WritingTemplateProps = Pick<NotesThemeProps, 'theme' | 'preset'> & {
  value?: NotesWritingDraft
  defaultValue?: NotesWritingDraft
  onChange?: (draft: NotesWritingDraft) => void
  mode?: MarkdownEditorMode
  defaultMode?: MarkdownEditorMode
  onModeChange?: (mode: MarkdownEditorMode) => void
  saveState?: WritingSaveState
  cover?: ReactNode
  onReplaceCover?: () => void
  onRemoveCover?: () => void
  showSubtitle?: boolean
  suggestions?: readonly WritingSuggestion[]
  references?: readonly WritingReference[]
  onBack?: () => void
  action?: ReactNode
  onExport?: (draft: NotesWritingDraft) => void
  onPublish?: (draft: NotesWritingDraft) => void
  statusExtra?: ReactNode
  className?: string
}

const sampleDraft: NotesWritingDraft = {
  title: '把收藏变成写作的起点',
  subtitle: '用一个问题把摘录、重读和动笔串起来。',
  status: 'draft',
  topic: '写作方法',
  tags: ['阅读笔记', '写作'],
  content: `收藏一篇文章时，我通常记得那句话打动过我。一个月后再打开，最先忘掉的却是当时我在想什么。

## 收藏时，留下一句自己的问题

我想把读过的内容整理成以后还能用得上的素材。保存原文时，在摘录下面补写一句：它能回答我手头的哪个问题？找不到具体问题，就留一条重读线索，比如「下次写团队复盘时回来找这个例子」。

> [!NOTE]
> 摘录保留作者的措辞，旁边另写一句自己的判断。重读时，先看判断，再回到原文核对。

## 重读时，决定这条笔记的去处

| 重读时发现 | 下一步 |
| --- | --- |
| 能支撑手上的论点 | 引入草稿，核对原文和出处 |
| 写着写着变成另一个问题 | 把问题单独记下来 |
| 只剩下熟悉感 | 暂时归档 |

把有问题的笔记列出来，周末只挑三条重读：

\`\`\`ts
const nextRead = entries
  .filter(({ question }) => question.trim())
  .slice(0, 3)
\`\`\`

### 这次写作还差什么

- [x] 从旧笔记里找到一条可引用的摘录
- [ ] 给「重读」一节补一个实际例子
- [ ] 核对引文和原始链接
`,
}

const sampleSuggestions: readonly WritingSuggestion[] = [
  { id: 'specific', title: '把抽象目标改成可执行的动作', original: '我想把读过的内容整理成以后还能用得上的素材。',
    replacement: '我给每条摘录留一个用途，方便下次写到相关主题时找到它。' },
  { id: 'opening', title: '用重读时的细节收紧开头', original: '一个月后再打开，最先忘掉的却是当时我在想什么。',
    replacement: '一个月后重读，我还能划出同一句话，却想不起当初打算把它写进哪里。' },
]

const sampleReferences: readonly WritingReference[] = [
  { id: 'reread', title: '我的摘记 · 重读线索', quote: '给未来的自己留一句话：当时为什么停在这一段？' },
  { id: 'commonmark', title: 'CommonMark 规范', url: 'https://spec.commonmark.org/' },
]
const emptySuggestions: readonly WritingSuggestion[] = []
const emptyReferences: readonly WritingReference[] = []

function downloadDraft(document: Document, draft: NotesWritingDraft) {
  const view = document.defaultView
  if (!view) return
  const title = draft.title.replace(/\s*\n\s*/g, ' ').trim()
  const name = title.replace(/[/\\:*?"<>|]/g, '_')
  const text = [title && '# ' + title, draft.subtitle?.trim(), draft.content].filter(Boolean).join('\n\n')
  const url = view.URL.createObjectURL(new view.Blob([text], { type: 'text/markdown;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = (Array.from(name).slice(0, 80).join('') || '未命名文章') + '.md'
  link.click()
  view.setTimeout(() => view.URL.revokeObjectURL(url), 1000)
}

export function NotesWritingTemplate({ theme, preset, value, defaultValue, onChange, mode, defaultMode = 'split', onModeChange, saveState = 'unsaved',
  cover, onReplaceCover, onRemoveCover, showSubtitle, suggestions, references, onBack, action, onExport, onPublish, statusExtra, className }: WritingTemplateProps) {
  const [localDraft, setLocalDraft] = useState(() => defaultValue ?? sampleDraft)
  const [localMode, setLocalMode] = useState(defaultMode)
  const [companionOpen, setCompanionOpen] = useState(true)
  const [focused, setFocused] = useState(false)
  const editor = useRef<MarkdownEditorHandle>(null)
  const companionId = useId()
  const draft = value ?? localDraft
  const content = draft.content.replace(/\r\n?/g, '\n')
  const headings = useMemo(() => extractMarkdownToc(content), [content])
  const currentMode = mode ?? localMode
  const showCompanion = !focused && companionOpen
  const isExample = value === undefined && defaultValue === undefined
  const availableSuggestions = suggestions ?? (isExample ? sampleSuggestions : emptySuggestions)
  const availableReferences = references ?? (isExample ? sampleReferences : emptyReferences)

  function updateDraft(next: NotesWritingDraft) {
    if (value === undefined) setLocalDraft(next)
    onChange?.(next)
  }

  function changeMode(next: MarkdownEditorMode) {
    if (next === currentMode) return
    if (mode === undefined) setLocalMode(next)
    onModeChange?.(next)
  }

  const actionableSuggestions = availableSuggestions.flatMap(suggestion => {
    if (!suggestion.original || suggestion.original === suggestion.replacement) return []
    const start = content.indexOf(suggestion.original)
    return start >= 0 && content.indexOf(suggestion.original, start + 1) < 0 ? [{ suggestion, start }] : []
  })

  return <Theme theme={theme} preset={preset} className="jn-template"><section className={['jn-writing-space', className].filter(Boolean).join(' ')} data-focus={focused} aria-label="个人写作空间">
    <header className="jn-writing-nav">
      <div className="jn-writing-nav-meta">
        {action ?? <button className="jn-button" type="button" onClick={onBack} disabled={!onBack}><span aria-hidden="true">←</span>返回</button>}
        <WritingSaveIndicator state={saveState} />
      </div>
      <WritingModeSwitch mode={currentMode} onChange={changeMode} />
      <div className="jn-writing-actions">
        <button className="jn-button" type="button" aria-controls={companionId} aria-expanded={showCompanion} disabled={focused}
          onClick={() => setCompanionOpen(open => !open)}>{showCompanion ? '收起侧栏' : '打开侧栏'}</button>
        <button className="jn-button" type="button" aria-pressed={focused} onClick={() => setFocused(active => !active)}>专注模式</button>
        <button className={onPublish ? 'jn-button' : 'jn-button jn-primary'} type="button" onClick={event => {
          if (onExport) onExport(draft)
          else downloadDraft(event.currentTarget.ownerDocument, draft)
        }}>导出 Markdown</button>
        {onPublish && <button className="jn-button jn-primary" type="button" onClick={() => onPublish(draft)}>发布</button>}
      </div>
    </header>
    <div className="jn-writing-layout" data-companion={showCompanion}>
      <div className="jn-writing-main">
        <NotesWritingHeader value={draft} onChange={metadata => updateDraft({ ...draft, ...metadata })} cover={cover}
          onReplaceCover={onReplaceCover} onRemoveCover={onRemoveCover} showSubtitle={showSubtitle} />
        <NotesMarkdownEditor ref={editor} value={content} onChange={markdown => updateDraft({ ...draft, content: markdown })}
          mode={currentMode} onModeChange={changeMode} showModeSwitch={false} statusExtra={statusExtra} />
      </div>
      <aside className="jn-writing-companion" id={companionId} aria-label="写作助手" hidden={!showCompanion}>
        <NotesCompanionPanel tabs={[
          { id: 'outline', label: '实时大纲', content: <WritingOutline headings={headings} onSelect={heading => editor.current?.goToHeading(heading.id)} /> },
          { id: 'suggestions', label: 'AI 润色建议', content: actionableSuggestions.length > 0 ? <ul className="jn-writing-assistance">
            {actionableSuggestions.map(({ suggestion, start }) => <li key={suggestion.id}>
              <strong>{suggestion.title}</strong>
              <p>{suggestion.replacement}</p>
              <button type="button" className="jn-button" onClick={() => editor.current?.replaceMarkdown(start, start + suggestion.original.length, suggestion.replacement)}>应用建议</button>
            </li>)}
          </ul> : <p>暂无可应用的润色建议。</p> },
          { id: 'references', label: '引用旧藏', content: availableReferences.length > 0 ? <ul className="jn-writing-assistance">
            {availableReferences.map(item => <li key={item.id}>
              <strong>{item.title}</strong>
              {item.quote && <blockquote>{item.quote}</blockquote>}
              <div className="jn-writing-reference-actions">
                {item.quote && <button type="button" className="jn-button" onClick={() => {
                  const quote = item.quote?.trim().replace(/\r\n?/g, '\n').split('\n').map(line => '> ' + line).join('\n')
                  if (quote) editor.current?.insertMarkdown(quote)
                }}>插入金句</button>}
                {item.url && <button type="button" className="jn-button" onClick={() => {
                  const destination = item.url?.trim().replace(/[\s<>\\&]/g, character => character === '&' ? '&amp;' : encodeURIComponent(character))
                  if (destination) editor.current?.insertMarkdown(`[${escapeMarkdownLabel(item.title)}](<${destination}>)`)
                }}>插入链接</button>}
              </div>
            </li>)}
          </ul> : <p>暂无可引用的旧藏。</p> },
        ]} />
      </aside>
    </div>
  </section></Theme>
}

export { NotesWritingTemplate as WritingTemplate }
