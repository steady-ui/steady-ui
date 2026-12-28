import { useMemo, useState, type ReactNode } from 'react'
import { Virtualizer } from '@pierre/diffs/react'
import type { DiffLineAnnotation, SelectedLineRange } from '@pierre/diffs'
import { ChevronDown, FileCode, MessageSquare, WrapText } from 'lucide-react'
import { useSteadyText } from '../tokens/locale'
import { SteadySegmented } from '../primitives/segmented'
import { SteadyOptionMenu } from '../primitives/forms'
import { SteadyInlineComment } from './inline-comment'
import { SteadyDiffView } from './diff-renderer'
import { diffStats, type ReviewComment, type ReviewFile } from './diff-model'
import { reviewFileMetadata } from './review-metadata'

const zhModes = [{ value: 'unified', label: '单栏' }, { value: 'split', label: '双栏' }] as const
const enModes = [{ value: 'unified', label: 'Unified' }, { value: 'split', label: 'Split' }] as const
export function SteadyReview({ files, active, onSelect, comments = [], onComment, markers, variant = 'panel' }: {
  files: readonly ReviewFile[]; active: string; onSelect: (path: string) => void; comments?: readonly ReviewComment[]
  onComment?: (path: string, line: number, text: string, side?: 'additions' | 'deletions', endLine?: number) => void
  markers?: 'color' | 'symbols'; variant?: 'panel' | 'workspace'
}) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const modes = isEnglish ? enModes : zhModes
  const [mode, setMode] = useState<'unified' | 'split'>('unified'), [wrap, setWrap] = useState(false), [expanded, setExpanded] = useState(false)
  const [editing, setEditing] = useState<SelectedLineRange>()
  const file = files.find(item => item.path === active) ?? files[0]
  const metadata = useMemo(() => file ? reviewFileMetadata(file) : undefined, [file])
  if (!file || !metadata) return <p className="cx-empty">{translate('No changed files.', '没有变更文件。')}</p>
  const stats = diffStats(metadata)
  const annotationNodes: DiffLineAnnotation<ReactNode>[] = comments.filter(comment => comment.path === file.path).map(comment => ({ side: comment.side ?? 'additions', lineNumber: comment.line,
    metadata: <div className="cx-review-comment"><MessageSquare aria-hidden />{comment.text}</div> }))
  if (editing) annotationNodes.push({ side: editing.side ?? 'additions', lineNumber: editing.start,
    metadata: <SteadyInlineComment key={`${file.path}:${editing.start}:${editing.side}`} autoFocus onSubmit={text => { onComment?.(file.path, editing.start, text, editing.side, editing.end); setEditing(undefined) }} onCancel={() => setEditing(undefined)} /> })
  return <section className="cx-review cx-pane" data-steady-switch-region="" data-variant={variant} aria-label={translate('Code review', "代码审查")}>
    <header className="cx-pane-header"><h2>{translate('Changes', '更改')}</h2><div className="cx-review-tools"><button type="button" className="cx-icon" aria-label={translate('Wrap lines', "自动换行")} aria-pressed={wrap} onClick={() => setWrap(!wrap)}><WrapText aria-hidden /></button><SteadySegmented label={translate('Diff layout', "差异布局")} options={modes} value={mode} onChange={setMode} /></div></header>
    <div className="cx-review-file"><FileCode aria-hidden /><SteadyOptionMenu label={translate('Select changed file', "选择变更文件")} value={file.path} options={files.map(item => ({ value: item.path, label: item.path }))} onChange={path => { setEditing(undefined); onSelect(path) }} /><span className="cx-review-stats"><i>+{stats.additions}</i><b>−{stats.deletions}</b></span><button type="button" className="cx-icon" aria-label={expanded ? translate('Collapse unchanged code', '折叠未更改代码') : translate('Expand unchanged code', '展开未更改代码')} aria-pressed={expanded} onClick={() => setExpanded(!expanded)}><ChevronDown aria-hidden /></button></div>
    <Virtualizer className="cx-review-scroll">
      {file.binary ? <p className="cx-diff-file-state">{translate('Binary file changed', '二进制文件已更改')}</p> : metadata.type === 'rename-pure' ? <p className="cx-diff-file-state">{metadata.prevName} → {metadata.name}</p> : <SteadyDiffView key={file.path} fileDiff={metadata} mode={mode} wrap={wrap} markers={markers} expandUnchanged={expanded} annotations={annotationNodes} onComment={onComment ? setEditing : undefined} />}
    </Virtualizer>
  </section>
}
