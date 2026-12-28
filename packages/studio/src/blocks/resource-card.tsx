import { useSteadyText } from '../tokens/locale'
import { useState } from 'react'
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { DesktopIcon } from '../templates/desktop-icons'
import '../generated/resource-styles.generated.css'
import './resource-card.css'

export type SteadyResourceVariant = 'default' | 'artifact-list' | 'browser-preview' | 'browser-summary' | 'file-tile' | 'composer-attachment' | 'thread-attachment' | 'attachment' | 'link-preview'
export type SteadyResourceHeaderVariant = 'default' | 'artifact-list' | 'browser-preview' | 'browser-summary' | 'file-tile' | 'attachment' | 'link-preview'

/** fLcv.zU / fLcv.Ni: shared resource surface and header slots. */
export function SteadyResourceCard({ className = '', variant = 'default', interactive = false, ...props }: HTMLAttributes<HTMLDivElement> & { variant?: SteadyResourceVariant; interactive?: boolean }) {
  const attachment = variant === 'composer-attachment' || variant === 'thread-attachment'
  return <div {...props} className={`cx-resource-card ${attachment ? 'cx-resource-attachment-surface' : ''} ${className}`} data-resource-variant={variant} data-interactive={interactive || undefined} />
}
export function SteadyResourceCardHeader({ icon, title, subtitle, trailing, className = '', variant = 'default', padding = 'default', reserveTrailingSpace = false, titleTooltip }: {
  icon?: ReactNode; title: ReactNode; subtitle?: ReactNode; trailing?: ReactNode; className?: string
  variant?: SteadyResourceHeaderVariant; padding?: 'default' | 'compact'; reserveTrailingSpace?: boolean; titleTooltip?: string
}) {
  const artifactTrailing = variant === 'artifact-list' && trailing != null
  const compact = variant === 'attachment' || variant === 'link-preview' || padding === 'compact'
  return <span className={`cx-resource-header ${className}`} data-header-variant={variant} data-header-padding={compact ? 'compact' : 'default'} data-reserve-trailing={reserveTrailingSpace || undefined} data-artifact-trailing={artifactTrailing || undefined}>
    {icon}<span className="cx-resource-heading"><span className="cx-resource-title" title={titleTooltip}>{title}</span>{subtitle != null && <span className="cx-resource-subtitle">{subtitle}</span>}</span>
    {artifactTrailing ? <span className="cx-resource-header-trailing">{trailing}</span> : trailing}
  </span>
}
export type SteadyFileChange = { path: string; additions: number; deletions: number }
export function SteadyDiffStats({ additions, deletions }: { additions: number; deletions: number }) {
  return <span className="cx-resource-stats"><i>+{additions}</i><b>-{deletions}</b></span>
}
/** iB3f.eh: first three files, collapse/expand, undo/reapply and open diff. */
export function SteadyChangeSummary({ changes, expanded: controlledExpanded, undone = false, onExpand, onUndo, onReview, style, className = '' }: {
  changes: readonly SteadyFileChange[]; expanded?: boolean; undone?: boolean; onExpand?: () => void; onUndo?: () => void; onReview: (path?: string) => void
  style?: CSSProperties; className?: string
}) {
  const translate = useSteadyText()
  const [localExpanded, setLocalExpanded] = useState(false), expanded = controlledExpanded ?? localExpanded
  const added = changes.reduce((sum, file) => sum + file.additions, 0), removed = changes.reduce((sum, file) => sum + file.deletions, 0)
  const title = undone ? translate('Example changes reverted', '已撤销示例更改') : changes.length === 1 ? translate("Edited {file}", "已编辑 {file}", { file: changes[0].path.split('/').at(-1) ?? changes[0].path }) : translate("Edited {length} files", "已编辑 {length} 个文件", { length: changes.length })
  return <SteadyResourceCard className={`cx-change-summary cx-desktop-changes ${className}`} style={style} aria-label={translate('File changes', "文件变更摘要")} data-undone={undone || undefined}>
    <header><button className="cx-resource-open" type="button" aria-label={title} onClick={() => onReview()} />
      <SteadyResourceCardHeader icon={<span className="cx-resource-diff-icon"><DesktopIcon name="fileDiff" size={24} /></span>} title={title}
        subtitle={<SteadyDiffStats additions={undone ? 0 : added} deletions={undone ? 0 : removed} />}
        trailing={<span className="cx-resource-actions">{onUndo && <button className="cx-resource-undo" type="button" onClick={onUndo}>{undone ? translate('Restore', '恢复') : translate('Undo', '撤销')}<DesktopIcon name="undo2" size={16} /></button>}<button className="cx-btn" type="button" onClick={() => onReview()}>{translate('View changes', '查看变更')}</button></span>} />
    </header>
    {!undone && <><ul>{changes.slice(0, expanded ? undefined : 3).map(file => <li key={file.path}><button type="button" title={file.path} onClick={() => onReview(file.path)}><span className="cx-resource-path"><span>{file.path.includes('/') ? file.path.slice(0, file.path.lastIndexOf('/') + 1) : ''}</span><span className="cx-resource-filename">{file.path.split('/').at(-1)}</span></span><SteadyDiffStats additions={file.additions} deletions={file.deletions} /></button></li>)}</ul>
      {changes.length > 3 && <button className="cx-resource-expand cx-desktop-expand" type="button" aria-expanded={expanded} onClick={() => { onExpand?.(); if (controlledExpanded === undefined) setLocalExpanded(!expanded) }}>{expanded ? translate('Collapse files', '收起文件') : translate("Show {value1} more files", "再显示 {value1} 个文件", { value1: changes.length - 3 })}<ChevronDown aria-hidden /></button>}</>}
  </SteadyResourceCard>
}
