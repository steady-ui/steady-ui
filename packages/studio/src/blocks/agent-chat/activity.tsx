import { useSteadyText } from '../../tokens/locale'
import { useEffect, useId, useMemo, useState } from 'react'
import { AgentIcon as SteadyIcon } from './agent-icon'
import { SteadyMarkdown } from '../../primitives/content'
import { agentToolKind, isUnfinishedAgentTool, SteadyAgentToolCard, normalizeAgentToolName } from './tool-card'
import { SteadyAgentTurnChangeSummary } from './turn-change-summary'
import type { AgentActivityBlock, AgentThinkingBlock, AgentToolBlock, SteadyAgentActivityTimelineProps } from './types'
import './activity.css'

const streamingWindow = 24
const treeExcludedNames = new Set(['write', 'write_file', 'write_text_file'])

type ActivityEntry<T extends AgentActivityBlock = AgentActivityBlock> = { key: string; block: T }
type ActivityGroup =
  | { key: string; kind: 'single'; entry: ActivityEntry }
  | { key: string; kind: 'tree'; thinking?: AgentThinkingBlock; tools: ActivityEntry<AgentToolBlock>[] }

function isGroupable(block: AgentActivityBlock): block is AgentToolBlock {
  if (block.type !== 'tool') return false
  const kind = agentToolKind(block)
  return kind !== 'todo' && kind !== 'subagent' && kind !== 'clarify' && !treeExcludedNames.has(normalizeAgentToolName(block.name))
}

function groupThinkingTrees(entries: ActivityEntry[]) {
  const groups: ActivityGroup[] = []
  for (const { key, block } of entries) {
    if (!isGroupable(block)) {
      groups.push({ key, kind: 'single', entry: { key, block } })
      continue
    }
    const previous = groups.at(-1)
    if (previous?.kind === 'tree') {
      previous.tools.push({ key, block })
      continue
    }

    // Look backward for a standalone thought until reaching assistant text or a previous tree.
    let root: ActivityEntry<AgentThinkingBlock> | undefined
    for (let index = groups.length - 1; index >= 0; index--) {
      const group = groups[index]
      if (group.kind === 'tree' || group.entry.block.type === 'text') break
      if (group.entry.block.type === 'thinking') {
        root = { key: group.key, block: group.entry.block }
        groups.splice(index, 1)
        break
      }
    }
    groups.push({ key: root?.key ?? key, kind: 'tree', thinking: root?.block, tools: [{ key, block }] })
  }
  return groups
}

function activityEntries(blocks: readonly AgentActivityBlock[]) {
  return blocks.flatMap((block, index): ActivityEntry[] => {
    if ((block.type === 'thinking' || block.type === 'text') && !block.text.trim()) return []
    return [{ key: block.type + ':' + (block.id ?? index), block }]
  })
}

function windowActivity<T extends { key: string }>(items: T[], streaming: boolean, activeKey?: string) {
  if (!streaming || items.length <= streamingWindow) return { visible: items, hidden: 0 }
  const firstVisible = items.length - streamingWindow
  const activeIndex = activeKey === undefined ? -1 : items.findIndex(item => item.key === activeKey)
  const visible = items.slice(firstVisible)
  if (activeIndex >= 0 && activeIndex < firstVisible) visible.unshift(items[activeIndex])
  return { visible, hidden: items.length - visible.length }
}

function EarlierActivity({ count }: { count: number }) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  return count > 0 && <div className="cx-agent-earlier-activity">{translate('Earlier activity · Collapsed', '更早活动 · 已折叠')} {count} {isEnglish ? (count === 1 ? 'step' : 'steps') : '步'}</div>
}

export function SteadyAgentThinkingDots() {
  return <svg className="cx-agent-thinking-dots" width="14" height="5" viewBox="0 0 14 5" aria-hidden="true" focusable="false">
    <circle cx="1.5" cy="2.5" r="1.5" />
    <circle cx="7" cy="2.5" r="1.5" />
    <circle cx="12.5" cy="2.5" r="1.5" />
  </svg>
}

function formatTurnDuration(durationMs?: number | null) {
  if (durationMs == null || !Number.isFinite(durationMs)) return ''
  const seconds = Math.max(0, Math.floor(durationMs / 1000))
  return seconds < 60 ? seconds + 's' : Math.floor(seconds / 60) + 'm ' + seconds % 60 + 's'
}

function StreamingTurnSummary({ startedAt }: { startedAt: number }) {
  const translate = useSteadyText()
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(interval)
  }, [])
  return <div className="cx-agent-turn-summary">{translate('Processed', '已处理')} {formatTurnDuration(now - startedAt)}</div>
}

function CompletedTurnSummary({ durationMs, failed, expanded, controls, onToggle }: {
  durationMs?: number | null
  failed: boolean
  expanded: boolean
  controls?: string
  onToggle?: () => void
}) {
  const translate = useSteadyText()
  const duration = formatTurnDuration(durationMs)
  const label = (failed ? translate('Run failed', '运行失败') : translate('Processed', '已处理')) + (duration ? ' ' + duration : '')
  if (!onToggle) return <div className="cx-agent-turn-summary">{label}</div>
  return <button type="button" className="cx-agent-turn-summary cx-agent-disclosure" aria-expanded={expanded}
    aria-controls={controls} onClick={onToggle} title={expanded ? translate('Collapse activity', '收起执行过程') : translate('Expand activity', '展开执行过程')}>
    <span>{label}</span>
    <SteadyIcon name="chevronRight" size={12} className="cx-agent-chevron" />
  </button>
}

function ThinkingInline({ text }: { text: string }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  return <div className="cx-agent-thinking-inline">
    <button type="button" className="cx-agent-thinking-row cx-agent-disclosure" aria-expanded={open}
      aria-controls={open ? id : undefined} onClick={() => setOpen(value => !value)}>
      <SteadyIcon name="chevronRight" size={12} className="cx-agent-chevron" />
      <span className="cx-agent-truncate" title={text}>{text}</span>
    </button>
    {open && <div id={id} className="cx-agent-thinking-content"><SteadyMarkdown content={text} textStyle="small" /></div>}
  </div>
}

function ThinkingTree({ group, streaming, activeTool, continuingTool, onOpenPath }: {
  group: Extract<ActivityGroup, { kind: 'tree' }>
  streaming: boolean
  activeTool?: string
  continuingTool?: string
  onOpenPath?: SteadyAgentActivityTimelineProps['onOpenPath']
}) {
  const translate = useSteadyText()
  const id = useId()
  const [disclosure, setDisclosure] = useState({ activeTool, open: activeTool !== undefined })
  if (activeTool !== disclosure.activeTool) {
    setDisclosure({ activeTool, open: activeTool !== undefined || disclosure.open })
  }
  const open = disclosure.open
  const root = group.thinking?.text.trim()
  const { visible, hidden } = windowActivity(group.tools, streaming, activeTool)
  return <div className="cx-agent-thinking-tree">
    {root && <button type="button" className="cx-agent-thinking-row cx-agent-disclosure" aria-expanded={open}
      aria-controls={open ? id : undefined} onClick={() => setDisclosure({ activeTool, open: !open })}>
      <SteadyIcon name="chevronRight" size={12} className="cx-agent-chevron" />
      <span className="cx-agent-thinking-root cx-agent-truncate" title={root}>{root}</span>
      {group.tools.length >= 3 && <span className="cx-agent-thinking-count cx-agent-truncate" title={group.tools.length + translate(' tools', ' 个工具')}>{group.tools.length} {translate(' tools', '个工具')}</span>}
    </button>}
    {(!root || open) && <div className="cx-agent-thinking-children" id={id}>
      <EarlierActivity count={hidden} />
      {visible.map(({ key, block }) => <SteadyAgentToolCard key={key} tool={block} running={key === activeTool}
        continuing={key === continuingTool} onOpenPath={onOpenPath} />)}
    </div>}
  </div>
}

function ActivitySteps({ groups, entries, streaming, onOpenPath }: {
  groups: ActivityGroup[]
  entries: ActivityEntry[]
  streaming: boolean
  onOpenPath?: SteadyAgentActivityTimelineProps['onOpenPath']
}) {
  const translate = useSteadyText()
  const lastEntry = entries.at(-1)
  let lastTool: ActivityEntry<AgentToolBlock> | undefined
  let activeKey: string | undefined
  if (streaming) {
    for (let index = entries.length - 1; index >= 0; index--) {
      const { key, block } = entries[index]
      if (block.type !== 'tool') continue
      lastTool ??= { key, block }
      if (block.status === 'running') {
        activeKey = key
        break
      }
    }
    if (!activeKey && lastTool && isUnfinishedAgentTool(lastTool.block)) activeKey = lastTool.key
  }
  const continuingKey = !activeKey && lastTool?.key === lastEntry?.key ? lastTool?.key : undefined
  const activeGroupKey = activeKey ? groups.find(group => group.kind === 'tree'
    ? group.tools.some(tool => tool.key === activeKey) : group.key === activeKey)?.key : undefined
  const { visible, hidden } = windowActivity(groups, streaming, activeGroupKey)

  return <>
    <EarlierActivity count={hidden} />
    {visible.map(group => {
      if (group.kind === 'tree') {
        return <ThinkingTree key={group.key} group={group} streaming={streaming}
          activeTool={group.key === activeGroupKey ? activeKey : undefined}
          continuingTool={continuingKey} onOpenPath={onOpenPath} />
      }
      const { block, key } = group.entry
      switch (block.type) {
        case 'thinking':
          return <ThinkingInline key={key} text={block.text} />
        case 'tool':
          return <SteadyAgentToolCard key={key} tool={block} running={key === activeKey} continuing={key === continuingKey} onOpenPath={onOpenPath} />
        case 'text':
          return <div key={key} className="cx-agent-activity-text"><SteadyMarkdown content={block.text} textStyle="assistant-message" /></div>
        case 'error':
          return <div key={key} className="cx-agent-activity-error">
            <SteadyIcon name="warning" size={14} />
            <div><strong>{block.title || translate('Run failed', '运行失败')}</strong>{block.message && <p>{block.message}</p>}</div>
          </div>
      }
    })}
  </>
}

function validTime(timestamp?: number) {
  return timestamp != null && Number.isFinite(timestamp) && timestamp > 0 ? timestamp : undefined
}

export function SteadyAgentActivityTimeline({
  blocks, streaming = false, failed = false, startedAt, durationMs, defaultExpanded,
  collapseOnComplete = true, showTurnSummary = true, fileChanges, onInspectFile, onOpenPath,
}: SteadyAgentActivityTimelineProps) {
  const id = useId()
  const { entries, groups } = useMemo(() => {
    const entries = activityEntries(blocks)
    return { entries, groups: groupThinkingTrees(entries) }
  }, [blocks])
  const [turn, setTurn] = useState(() => ({
    streaming,
    expanded: defaultExpanded ?? !collapseOnComplete,
    started: streaming ? Date.now() : undefined,
    finished: undefined as number | undefined,
  }))
  if (turn.streaming !== streaming) {
    const now = Date.now()
    setTurn({
      streaming,
      expanded: !collapseOnComplete,
      started: streaming ? now : turn.started,
      finished: streaming ? undefined : now,
    })
  }

  const start = validTime(startedAt) ?? turn.started
  const lastTimestamp = validTime(entries.at(-1)?.block.timestamp)
  const end = turn.finished ?? lastTimestamp
  const duration = durationMs ?? (start !== undefined && end !== undefined && end >= start ? end - start : undefined)
  const expanded = streaming || turn.expanded || !showTurnSummary
  const hasActivity = groups.length > 0
  const showSummary = showTurnSummary && (streaming || hasActivity || failed || duration != null)
  const showChanges = !streaming && Boolean(fileChanges?.length)
  if (!showSummary && !hasActivity && !showChanges) return null

  return <div className="cx-agent-activity">
    {showSummary && (streaming
      ? <StreamingTurnSummary startedAt={start ?? Date.now()} />
      : <CompletedTurnSummary durationMs={duration} failed={failed} expanded={expanded}
          controls={hasActivity ? id : undefined}
          onToggle={hasActivity ? () => setTurn(value => ({ ...value, expanded: !value.expanded })) : undefined} />)}
    {hasActivity && <div id={id} className="cx-agent-activity-steps" hidden={!expanded}>
      {expanded && <ActivitySteps groups={groups} entries={entries} streaming={streaming} onOpenPath={onOpenPath} />}
    </div>}
    {showChanges && fileChanges && <SteadyAgentTurnChangeSummary changes={fileChanges} onInspectFile={onInspectFile} />}
  </div>
}
