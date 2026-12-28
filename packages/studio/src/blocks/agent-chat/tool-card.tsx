import { useSteadyText } from '../../tokens/locale'
import { lazy, Suspense, useEffect, useId, useMemo, useState } from 'react'
import { AgentIcon as SteadyIcon, type AgentIconName } from './agent-icon'
import { SteadyCodeBlock, SteadyMarkdown } from '../../primitives/content'
import { SteadyCopy } from '../../primitives/copy'
import { diffStats, parseSteadyPatch } from '../diff-model'
import { AgentWebDomainStack, AgentWebSourceList, extractAgentWebSources, SteadyAgentWebSearch } from './web-search'
import type { AgentDiffStats, AgentToolBlock, AgentToolKind, SteadyAgentToolCardProps } from './types'
import './activity.css'

const DiffView = lazy(() => import('../diff-renderer').then(({ SteadyDiffView }) => ({ default: SteadyDiffView })))

const toolKinds: Record<AgentToolKind, { icon: AgentIconName; names: string[] }> = {
  command: { icon: 'terminal', names: ['bash', 'shell', 'exec', 'exec_command', 'terminal', 'run_command', 'write_stdin'] },
  read: { icon: 'fileText', names: ['read_file', 'read_text_file', 'read_multiple_files'] },
  edit: { icon: 'fileDiff', names: ['apply_patch', 'patch', 'edit_file', 'notebook_edit', 'write', 'write_file', 'write_text_file', 'create_file', 'update_file', 'delete_file', 'move_file', 'rename_file', 'remove_file', 'copy_file'] },
  search: { icon: 'search', names: ['glob', 'grep', 'ripgrep', 'search_files', 'find_files'] },
  web: { icon: 'globe', names: ['web_search', 'web_fetch', 'browser_navigate', 'tool_search'] },
  subagent: { icon: 'subagent', names: ['agent', 'delegate_task', 'task', 'spawn_agent'] },
  todo: { icon: 'listTodo', names: ['todo_write', 'todo_read', 'task_create', 'task_update', 'task_list', 'update_plan'] },
  clarify: { icon: 'circleHelp', names: ['ask_user_question', 'request_user_input'] },
  tool: { icon: 'wrench', names: [] },
}

export function normalizeAgentToolName(name: string) {
  return name.trim().replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/[\s-]+/g, '_').toLowerCase()
}

export function agentToolKind(tool: AgentToolBlock): AgentToolKind {
  if (tool.subTools) return 'subagent'
  if (tool.kind) return tool.kind
  const name = normalizeAgentToolName(tool.name)
  return (Object.keys(toolKinds) as AgentToolKind[]).find(kind => kind === name || toolKinds[kind].names.includes(name))
    ?? (tool.command || tool.args?.command || tool.args?.cmd ? 'command' : 'tool')
}

export function isUnfinishedAgentTool(tool: AgentToolBlock) {
  return tool.status === 'running' || tool.status === 'pending'
    || (tool.status === undefined && tool.result === undefined && tool.exitCode == null)
}

function formatToolDuration(ms: number) {
  if (!Number.isFinite(ms) || ms < 0) return ''
  return ms < 100 ? Math.round(ms) + ' ms' : (ms / 1000).toFixed(1) + ' s'
}

function record(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown> : undefined
}

function parseJson(value?: string): unknown {
  if (!value?.trim()) return undefined
  const fenced = value.trim().match(/^(\x60{3,}|~{3,})\s*(?:json)?[ \t]*\r?\n([\s\S]*?)\r?\n\1$/i)
  try {
    return JSON.parse(fenced?.[2] ?? value) as unknown
  } catch {
    return undefined
  }
}

function textField(value: unknown) {
  return typeof value === 'string' ? value : undefined
}

function getToolPath(tool: AgentToolBlock) {
  return tool.path || tool.args?.file_path || tool.args?.path || tool.args?.filePath || tool.args?.notebook_path || tool.args?.filename
}

function getToolResult(tool: AgentToolBlock, kind: AgentToolKind) {
  const args = tool.args
  return tool.result ?? args?.result ?? args?.output ?? (kind === 'read' ? args?.content : args?.results)
}

function getToolPatch(tool: AgentToolBlock) {
  const result = getToolResult(tool, 'edit')
  return tool.diff || tool.args?.patch || tool.args?.diff
    || (result && /^(?:diff --git |--- .+\r?\n\+\+\+ |@@|\*\*\* (?:Begin Patch|Add File:|Update File:|Delete File:))/m.test(result) ? result : undefined)
}

function getCommandOutput(result: string | undefined, args?: AgentToolBlock['args']) {
  const parsed = record(parseJson(result))
  const output = textField(parsed?.output) ?? textField(parsed?.stdout)
  const error = textField(parsed?.error) || textField(parsed?.stderr)
  const rawExitCode = parsed?.exit_code ?? parsed?.exitCode ?? args?.exit_code ?? args?.exitCode
  const exitCode = typeof rawExitCode === 'string' && /^-?\d+$/.test(rawExitCode.trim()) ? Number(rawExitCode) : rawExitCode
  return {
    text: error ? [output, error].filter(Boolean).join('\n') : output ?? result,
    exitCode: typeof exitCode === 'number' && Number.isFinite(exitCode) ? exitCode : undefined,
  }
}

export function AgentChangeStats({ stats, chips = false }: { stats: AgentDiffStats; chips?: boolean }) {
  const translate = useSteadyText()
  if (stats.countsKnown === false) return <span className="cx-agent-delta" title={translate('Changes without line counts', "有变更，未提供行数")}>{translate('Changed', '有变更')}</span>
  return (
    <span className="cx-agent-delta" data-chips={chips || undefined} aria-label={translate('Added ', '新增 ') + stats.added + translate(' lines, removed ', ' 行，删除 ') + stats.deleted + translate(' lines', ' 行')}>
      <span className="cx-agent-delta-add cx-agent-truncate" title={'+' + stats.added}>+{stats.added}</span>
      <span className="cx-agent-delta-delete cx-agent-truncate" title={'-' + stats.deleted}>-{stats.deleted}</span>
    </span>
  )
}

export function AgentPatch({ patch, path, onlyPath = false, onOpenPath }: {
  patch: string; path?: string; onlyPath?: boolean; onOpenPath?: (path: string) => void
}) {
  const files = useMemo(() => parseSteadyPatch(patch), [patch])
  const normalizedPath = path?.replace(/\\/g, '/').replace(/^\.\//, '')
  const matchedFile = onlyPath ? files.find(file => file.path === normalizedPath || file.previousPath === normalizedPath) : undefined
  const visibleFiles = matchedFile ? [matchedFile] : files
  if (!visibleFiles.length || visibleFiles.some(file => !file.metadata || file.binary || file.gitlink)) {
    return <SteadyCodeBlock text={patch} language="diff" wrap />
  }
  return <div className="cx-agent-patch">{visibleFiles.map(({ path: filename, metadata }, index) => metadata && (
    <div key={filename + ':' + index} className="cx-agent-patch-file">
      {!onlyPath && (!path || visibleFiles.length > 1) && <ToolPath path={filename} onOpenPath={onOpenPath} />}
      <Suspense fallback={<pre>{patch}</pre>}>
        <DiffView fileDiff={metadata} wrap />
      </Suspense>
    </div>
  ))}</div>
}

function ToolPath({ path, onOpenPath }: { path: string; onOpenPath?: (path: string) => void }) {
  const className = 'cx-agent-tool-path cx-agent-truncate'
  return onOpenPath
    ? <button type="button" className={className + ' cx-agent-disclosure'} title={path} onClick={() => onOpenPath(path)}>{path}</button>
    : <span className={className} title={path}>{path}</span>
}

function ToolArguments({ args, omit = [] }: { args?: AgentToolBlock['args']; omit?: string[] }) {
  const entries = Object.entries(args ?? {}).filter(([key]) => !key.startsWith('_') && !omit.includes(key))
  if (!entries.length) return null
  return <dl className="cx-agent-tool-args">{entries.map(([key, value]) => (
    <div key={key} className="cx-agent-tool-arg">
      <dt>{key}</dt>
      <dd>{value}</dd>
    </div>
  ))}</dl>
}

function looksLikeMarkdown(text: string) {
  return /(^|\n)\s{0,3}(?:#{1,6}\s|[-*+]\s|\d+[.)]\s|>\s|(?:\x60{3}|~{3})|\|.*\|)|\[[^\]\n]+\]\([^)]+\)|\*\*[^*\n]+\*\*|\x60[^\x60\n]+\x60/.test(text)
}

function ToolResult({ result, language }: { result?: string; language?: string }) {
  const translate = useSteadyText()
  if (result === undefined) return null
  if (!result.trim()) return <div className="cx-agent-empty-tool-result">{translate('No output', '无输出')}</div>
  const parsed = parseJson(result)
  if (parsed !== undefined && (!language || language.toLowerCase() === 'json')) {
    return <SteadyCodeBlock text={JSON.stringify(parsed, null, 2)} language="json" wrap />
  }
  const markdown = language ? /^(?:md|markdown)$/i.test(language) : looksLikeMarkdown(result)
  if (language && !markdown) return <SteadyCodeBlock text={result} language={language} wrap />
  return <div className="cx-agent-tool-result">
    <SteadyCopy text={result} className="cx-agent-tool-copy" variant="toolbar" iconOnly label={translate('Copy result', "复制结果")} />
    {markdown
      ? <SteadyMarkdown content={result} textStyle="small" />
      : <pre>{result}</pre>}
  </div>
}

const todoIcons = { pending: 'clock', in_progress: 'activity', completed: 'check', cancelled: 'circleX' } as const
const zhTodoLabels = { pending: '待处理', in_progress: '进行中', completed: '已完成', cancelled: '已取消' }
const enTodoLabels = { pending: 'Pending', in_progress: 'In progress', completed: 'Completed', cancelled: 'Canceled' }

function readTodos(input?: string) {
  const parsed = parseJson(input)
  const value = Array.isArray(parsed) ? parsed : record(parsed)?.todos
  if (!Array.isArray(value)) return []
  return value.flatMap(item => {
    const todo = record(item)
    const content = textField(todo?.content) ?? textField(todo?.title) ?? textField(todo?.subject) ?? textField(item)
    if (!content) return []
    const status = normalizeAgentToolName(textField(todo?.status) ?? 'pending')
    const normalized = status === 'canceled' ? 'cancelled' : status
    return [{ content, status: Object.hasOwn(todoIcons, normalized) ? normalized as keyof typeof todoIcons : 'pending' as const }]
  })
}

function TodoDetail({ result, args }: { result?: string; args?: AgentToolBlock['args'] }) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const todoLabels = isEnglish ? enTodoLabels : zhTodoLabels
  const returnedTodos = readTodos(result)
  const todos = returnedTodos.length ? returnedTodos : readTodos(args?.todos ?? args?.items)
  if (!todos.length) return <><ToolArguments args={args} /><ToolResult result={result} /></>
  const completed = todos.filter(todo => todo.status === 'completed').length
  return <div className="cx-agent-tool-todo">
    <div className="cx-agent-tool-todo-progress">
      <progress value={completed} max={todos.length} aria-label={translate('Task progress', "任务完成进度")} />
      <span>{completed}/{todos.length}</span>
    </div>
    <ul>{todos.map(({ content, status }, index) => (
      <li key={index} data-status={status}>
        <span className="cx-agent-todo-status" title={todoLabels[status]} role="img" aria-label={todoLabels[status]}>
          <SteadyIcon name={todoIcons[status]} size={12} />
        </span>
        <span>{content}</span>
      </li>
    ))}</ul>
  </div>
}

function readChoices(value: unknown) {
  const raw = typeof value === 'string' ? parseJson(value) ?? value.split(/\r?\n/) : value
  return Array.isArray(raw) ? raw.flatMap(choice => {
    const item = record(choice)
    const label = (textField(item?.label) ?? textField(item?.value) ?? textField(choice))?.trim()
    return label ? [{ label, description: textField(item?.description) }] : []
  }) : []
}

function readAnswers(value: unknown): string[] {
  if (typeof value === 'string') return value.trim() ? [value.trim()] : []
  if (Array.isArray(value)) return value.flatMap(readAnswers)
  const item = record(value)
  return item ? readAnswers(item.answers ?? item.answer ?? item.user_response ?? item.response) : []
}

function ClarifyDetail({ tool }: { tool: AgentToolBlock }) {
  const translate = useSteadyText()
  const args = tool.args
  const parsedQuestions = parseJson(args?.questions)
  const items = Array.isArray(parsedQuestions) ? parsedQuestions.map(record).filter(item => item !== undefined) : []
  const questions: Record<string, unknown>[] = items.length ? items : [{ question: args?.question || tool.preview, options: args?.options ?? args?.choices }]
  const parsedAnswer = parseJson(tool.result)
  const answer = record(parsedAnswer)
  const answersByQuestion = record(answer?.answers)
  const directAnswers = readAnswers(parsedAnswer ?? tool.result)
  const answers = answersByQuestion ? Object.values(answersByQuestion).flatMap(readAnswers) : directAnswers

  return <div className="cx-agent-tool-clarify">
    {questions.map((item, index) => {
      const header = textField(item.header)
      const question = textField(item.question)
      const id = textField(item.id) ?? header ?? question ?? String(index)
      const selected = answersByQuestion ? readAnswers(answersByQuestion[id] ?? (question ? answersByQuestion[question] : undefined)) : directAnswers
      const choices = readChoices(item.options ?? item.choices)
      return <div key={id + ':' + index} className="cx-agent-tool-question">
        {header && <strong>{header}</strong>}
        {question && <div>{question}</div>}
        {choices.length > 0 && <ul>{choices.map(({ label, description }, choiceIndex) => (
          <li key={choiceIndex} aria-current={selected.includes(label) || undefined}>
            <span>{label}</span>{description && <small>{description}</small>}
          </li>
        ))}</ul>}
      </div>
    })}
    {answers.length > 0 && <div><strong>{translate('Answer', '回答')}</strong> {answers.join('；')}</div>}
  </div>
}

const pathArgs = ['file_path', 'path', 'filePath', 'notebook_path', 'filename']
const resultArgs = ['result', 'results', 'output']

function ToolDetail({ tool, kind, preview, running, onOpenPath }: {
  tool: AgentToolBlock; kind: AgentToolKind; preview: string; running: boolean; onOpenPath?: (path: string) => void
}) {
  const translate = useSteadyText()
  const { args, language, subTools } = tool
  const result = getToolResult(tool, kind)
  const path = getToolPath(tool)
  const file = path && <ToolPath path={path} onOpenPath={onOpenPath} />

  switch (kind) {
    case 'command': {
      const command = tool.command || args?.command || args?.cmd || tool.preview
      const output = getCommandOutput(result, args)
      const exitCode = tool.exitCode ?? output.exitCode
      return <>
        {command && <div className="cx-agent-tool-command"><code>{command}</code></div>}
        <ToolArguments args={args} omit={['command', 'cmd', 'exit_code', 'exitCode', ...resultArgs]} />
        {exitCode != null && <ExitCode value={exitCode} />}
        <ToolResult result={output.text} language="plaintext" />
      </>
    }
    case 'edit': {
      const patch = getToolPatch(tool)
      return <>
        {file}
        <ToolArguments args={args} omit={[...pathArgs, ...resultArgs, 'patch', 'diff']} />
        {patch ? <AgentPatch patch={patch} path={path} onOpenPath={onOpenPath} /> : <ToolResult result={result} language={language} />}
      </>
    }
    case 'read': {
      const parsed = record(parseJson(result))
      const content = textField(parsed?.content) ?? textField(parsed?.text) ?? result
      return <>
        {file}
        <ToolArguments args={args} omit={[...pathArgs, ...resultArgs, 'content']} />
        {content !== undefined && (content.trim()
          ? <SteadyCodeBlock text={content} language={language} wrap />
          : <ToolResult result={content} />)}
      </>
    }
    case 'search':
      return <>
        {file}
        <ToolArguments args={args} omit={[...pathArgs, ...resultArgs]} />
        <ToolResult result={result} language={language} />
      </>
    case 'web': {
      if (tool.searchEntries?.length) {
        return <SteadyAgentWebSearch entries={tool.searchEntries} searching={running} title={tool.label || translate('Web search', '网页搜索')} defaultOpen />
      }
      const webSources = extractAgentWebSources(tool)
      if (webSources.length) {
        const query = args?.query || args?.url || preview
        return <div className="cx-agent-tool-web">
          {query && <div className="cx-agent-tool-web-query">
            <span>{query}</span>
            <AgentWebDomainStack sources={webSources} />
          </div>}
          <AgentWebSourceList sources={webSources} />
        </div>
      }
      return <>
        {file}
        <ToolArguments args={args} omit={[...pathArgs, ...resultArgs]} />
        <ToolResult result={result} language={language} />
      </>
    }
    case 'todo':
      return <TodoDetail result={result} args={args} />
    case 'clarify':
      return <ClarifyDetail tool={tool} />
    case 'subagent':
      return <>
        <ToolArguments args={args} omit={resultArgs} />
        <ToolResult result={result} language={language ?? 'markdown'} />
        {!!subTools?.length && <div className="cx-agent-sub-tools">
          {subTools.map((item, index) => {
            const child: AgentToolBlock = { ...item, type: 'tool' }
            const active = running && (child.status === 'running' || (index === subTools.length - 1 && isUnfinishedAgentTool(child)))
            return <SteadyAgentToolCard key={item.id ?? index} tool={child} running={active} onOpenPath={onOpenPath} />
          })}
        </div>}
      </>
    case 'tool':
      return <>
        {file}
        <ToolArguments args={args} omit={[...pathArgs, ...resultArgs]} />
        <ToolResult result={result ?? (!file && !Object.keys(args ?? {}).length ? preview || undefined : undefined)} language={language} />
      </>
  }
}

function ExitCode({ value }: { value: number }) {
  const translate = useSteadyText()
  return <span className="cx-agent-tool-badge cx-agent-truncate" data-failed={value !== 0 || undefined} title={translate('Exit code ', '退出码 ') + value}>{translate('Exit code', '退出码')} {value}</span>
}

export function SteadyAgentToolCard({ tool, running, continuing = false, defaultOpen, onOpenPath }: SteadyAgentToolCardProps) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const detailId = useId()
  const kind = agentToolKind(tool)
  const active = running ?? tool.status === 'running'
  const [open, setOpen] = useState(defaultOpen ?? active)
  useEffect(() => { if (active) setOpen(true) }, [active])

  const path = getToolPath(tool)
  const { args } = tool
  const command = tool.command || args?.command || args?.cmd
  const label = tool.label || tool.name
  const preview = tool.preview || command || path || args?.query || args?.pattern || args?.url
    || args?.question || args?.prompt || args?.description || ''
  const duration = tool.durationMs == null ? '' : formatToolDuration(tool.durationMs)
  const exitCode = tool.exitCode ?? (kind === 'command' && !active ? getCommandOutput(getToolResult(tool, kind), args).exitCode : undefined)
  const patch = kind === 'edit' ? getToolPatch(tool) : undefined
  const changes = useMemo(() => {
    if (tool.diffStats || kind !== 'edit' || !patch) return tool.diffStats
    const files = parseSteadyPatch(patch)
    let added = 0
    let deleted = 0
    for (const { metadata } of files) {
      if (!metadata) continue
      const counts = diffStats(metadata)
      added += counts.additions
      deleted += counts.deletions
    }
    if (!files.length) {
      for (const line of patch.split(/\r?\n/)) {
        if (line.startsWith('+') && !line.startsWith('+++ ')) added++
        if (line.startsWith('-') && !line.startsWith('--- ')) deleted++
      }
    }
    return added || deleted ? { added, deleted } : undefined
  }, [kind, patch, tool.diffStats])
  const tokenCount = tool.tokenCount != null && Number.isFinite(tool.tokenCount) ? tool.tokenCount + ' tokens' : ''
  const childCount = tool.subTools?.length ? tool.subTools.length + (isEnglish ? (tool.subTools.length === 1 ? ' tool' : ' tools') : ' 个工具') : ''
  const webSources = useMemo(() => (kind === 'web' ? extractAgentWebSources(tool) : []), [kind, tool])
  const webSourceCount = webSources.length ? (isEnglish ? (webSources.length === 1 ? '1 source' : `${webSources.length} sources`) : `${webSources.length} 个来源`) : ''
  const hasDetail = Boolean(path || command || tool.diff || tool.result !== undefined || Object.keys(args ?? {}).length
    || tool.subTools?.length || tool.searchEntries?.length || webSources.length
    || (preview && (kind === 'tool' || kind === 'command' || kind === 'clarify')))
  const expanded = hasDetail && open
  const failed = tool.status === 'failed' || (exitCode != null && exitCode !== 0)
  const stopped = tool.status === 'stopped'
  const settled = !active && (failed || stopped || tool.status === 'completed' || (tool.status === undefined && (tool.result !== undefined || exitCode != null)))
  const status = failed ? translate('Execution failed', '执行失败') : stopped ? translate('Stopped', '已停止') : translate('Completed', '已完成')
  const header = <>
    {hasDetail && <SteadyIcon name="chevronRight" size={12} className="cx-agent-chevron" />}
    <SteadyIcon name={toolKinds[kind].icon} size={14} />
    <span className="cx-agent-tool-name cx-agent-truncate" title={tool.name !== label ? label + ' · ' + tool.name : label}>{label}</span>
    <span className="cx-agent-tool-preview cx-agent-truncate" title={preview || undefined}>{preview}</span>
    <span className="cx-agent-tool-meta">
      {changes && <AgentChangeStats stats={changes} chips />}
      {webSources.length > 0 && <AgentWebDomainStack sources={webSources} />}
      {webSourceCount && <span className="cx-agent-tool-badge cx-agent-truncate" title={webSourceCount}>{webSourceCount}</span>}
      {childCount && <span className="cx-agent-tool-badge cx-agent-truncate" title={childCount}>{childCount}</span>}
      {tokenCount && <span className="cx-agent-tool-badge cx-agent-truncate" title={tokenCount}>{tokenCount}</span>}
      {exitCode != null && <ExitCode value={exitCode} />}
      {duration && <span className="cx-agent-truncate" title={translate('Duration ', '耗时 ') + duration}>{duration}</span>}
    </span>
    {active || continuing
      ? <span className="cx-agent-tool-pulse" role="img" aria-label={active ? translate('Running', '运行中') : translate('Resume', '继续处理')} title={active ? translate('Running', '运行中') : translate('Resume', '继续处理')} />
      : settled && <SteadyIcon name={failed ? 'warning' : stopped ? 'circleStop' : 'check'} size={12}
        className="cx-agent-tool-status" data-failed={failed || undefined} data-stopped={stopped || undefined} title={status} />}
  </>

  return <div className="cx-agent-tool-card" data-agent={kind === 'subagent' || undefined}>
    {hasDetail
      ? <button type="button" className="cx-agent-tool-header cx-agent-disclosure" aria-expanded={expanded} aria-controls={expanded ? detailId : undefined}
          onClick={() => setOpen(value => !value)}>{header}</button>
      : <div className="cx-agent-tool-header">{header}</div>}
    {expanded && <div id={detailId} className="cx-agent-tool-detail">
      <ToolDetail tool={tool} kind={kind} preview={preview} running={active} onOpenPath={onOpenPath} />
    </div>}
  </div>
}
