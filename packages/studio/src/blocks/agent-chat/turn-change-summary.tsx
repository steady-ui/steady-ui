import { useSteadyText } from '../../tokens/locale'
import { useId, useState } from 'react'
import { AgentIcon as SteadyIcon } from './agent-icon'
import { AgentChangeStats, AgentPatch } from './tool-card'
import type { AgentFileChange, SteadyAgentTurnChangeSummaryProps } from './types'
import './activity.css'

const visibleChangeCount = 3

function FileChangeRow({ change, onInspectFile }: {
  change: AgentFileChange
  onInspectFile?: SteadyAgentTurnChangeSummaryProps['onInspectFile']
}) {
  const translate = useSteadyText()
  const id = useId()
  const [expanded, setExpanded] = useState(false)
  const splitAt = Math.max(change.path.lastIndexOf('/'), change.path.lastIndexOf('\\')) + 1
  const directory = change.path.slice(0, splitAt)
  const name = change.path.slice(splitAt) || change.path
  const inlineDiff = !onInspectFile && Boolean(change.diff?.trim())
  const open = inlineDiff && expanded
  const row = <>
    <SteadyIcon name="fileCode" size={14} className="cx-agent-change-file-icon" />
    <span className="cx-agent-change-path" title={change.path}>
      {directory && name !== change.path && <span className="cx-agent-change-directory cx-agent-truncate" title={directory}>{directory}</span>}
      <span className="cx-agent-change-name cx-agent-truncate" title={name}>{name}</span>
    </span>
    <AgentChangeStats stats={change} />
    {inlineDiff && <SteadyIcon name="chevronRight" size={12} className="cx-agent-chevron" />}
  </>

  return <li className="cx-agent-change-item">
    {onInspectFile || inlineDiff
      ? <button type="button" className="cx-agent-change-row cx-agent-disclosure" title={change.path}
          aria-label={(onInspectFile ? translate('Review file ', '审查文件 ') : translate('View file changes ', '查看文件变更 ')) + change.path}
          aria-description={change.countsKnown === false ? translate('Changes without line counts', '有变更，未提供行数') : translate('Added ', '新增 ') + change.added + translate(' lines, removed ', ' 行，删除 ') + change.deleted + translate(' lines', ' 行')}
          aria-expanded={inlineDiff ? open : undefined} aria-controls={open ? id : undefined}
          onClick={() => onInspectFile ? onInspectFile(change) : setExpanded(value => !value)}>{row}</button>
      : <div className="cx-agent-change-row" title={change.path}>{row}</div>}
    {open && change.diff && <div id={id} className="cx-agent-change-diff"><AgentPatch patch={change.diff} path={change.path} onlyPath /></div>}
  </li>
}

export function SteadyAgentTurnChangeSummary({ changes, defaultExpanded = false, onInspectFile }: SteadyAgentTurnChangeSummaryProps) {
  const translate = useSteadyText()
  const listId = useId()
  const [expanded, setExpanded] = useState(defaultExpanded)
  if (!changes.length) return null

  const totals = changes.reduce((sum, change) => ({
    added: sum.added + (change.countsKnown === false ? 0 : change.added),
    deleted: sum.deleted + (change.countsKnown === false ? 0 : change.deleted),
    countsKnown: sum.countsKnown && change.countsKnown !== false,
  }), { added: 0, deleted: 0, countsKnown: true })
  const visibleChanges = expanded ? changes : changes.slice(0, visibleChangeCount)
  const hidden = changes.length - visibleChangeCount

  return <section className="cx-agent-change-card" aria-label={translate('Files changed this turn ', '本轮变更：文件 ') + changes.length}>
    <div className="cx-agent-change-header">
      <span className="cx-agent-change-icon"><SteadyIcon name="list" size={16} /></span>
      <div className="cx-agent-change-heading">
        <strong>{translate('Changes this turn', '本轮变更')}</strong>
        <span className="cx-agent-change-count cx-agent-truncate" title={translate('Files ', '文件 ') + changes.length}>{translate('Files', '文件')} {changes.length}</span>
        <AgentChangeStats stats={totals} />
      </div>
    </div>
    <ul id={listId} className="cx-agent-change-list">
      {visibleChanges.map((change, index) => <FileChangeRow key={change.path + ':' + index} change={change} onInspectFile={onInspectFile} />)}
    </ul>
    {hidden > 0 && <button type="button" className="cx-agent-change-toggle cx-agent-disclosure"
      aria-expanded={expanded} aria-controls={listId} onClick={() => setExpanded(value => !value)}>
      <span>{expanded ? translate('Collapse', '收起') : translate('Show more ', '再显示 ') + hidden + translate(' items', ' 项')}</span>
      <SteadyIcon name="chevronRight" size={12} className="cx-agent-change-toggle-icon" />
    </button>}
  </section>
}
