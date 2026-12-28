import { useSteadyText } from '../tokens/locale'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { ChevronDown, ChevronRight, Folder, SquarePen, Terminal, Trash2 } from 'lucide-react'
import { SteadyCopy } from '../primitives/controls'
import { reviewFileContents } from './diff-model'
import type { ReviewFile } from './diff-model'
import { SteadySessionIndicator, SteadySpinner } from '../primitives/feedback'
import type { SteadySessionStatus } from '../primitives/feedback'
import { SteadySidebarItem, SteadySidebarList,SteadySidebarSection } from './sidebar-item'
import {SteadyCollapsible} from '../primitives/collapsible'
import { SteadyFileTree } from './file-tree'
import { SteadyTerminal } from './terminal'
export { SteadyFileTree } from './file-tree'
export type { SteadyFileTreeProps } from './file-tree'
export { SteadyTerminal } from './terminal'
export type { SteadyTerminalProps } from './terminal'
export type { TerminalPreviewChunk } from './terminal-model'
export { SteadySidebarItem, SteadySidebarList,SteadySidebarSection,SteadySidebarSectionFooter } from './sidebar-item'
export type { SteadySidebarItemProps,SteadySidebarSectionProps } from './sidebar-item'
import './workflow.css'
import { SteadyMessageBubble, type SteadyMessage } from './message-bubble'
export { SteadyMessageBubble, type SteadyMessage } from './message-bubble'

export type SessionSummary = { id: string; title: string; project: string; status?: SteadySessionStatus; disabled?: boolean }
export function SteadySidebar(inputProps: {
  sessions: readonly SessionSummary[]; active?: string; onSelect: (id: string) => void; onNew: () => void
  onDelete?: (id: string) => void; children?: ReactNode; newLabel?: string
  projectFooter?: (project: string) => ReactNode; projectIcon?: ReactNode
}) {
  const translate = useSteadyText()
  const { sessions, active, onSelect, onNew, onDelete, children, newLabel = translate('New chat', '新建会话'), projectFooter, projectIcon } = inputProps
  const [collapsed, setCollapsed] = useState<string[]>([])
  const projects = [...new Set(sessions.map(({ project }) => project))]
  return <nav className="cx-sidebar-nav" aria-label={translate('Chat sidebar', "会话侧栏")}>
    <SteadySidebarItem onClick={onNew} icon={<SquarePen aria-hidden />} label={newLabel} />
    {children}
    <SteadySidebarSection title={translate('Project', "项目")}>
    {projects.map((project) => <div className="cx-project" key={project}>
      <SteadySidebarItem aria-expanded={!collapsed.includes(project)} onClick={() => setCollapsed((items) =>
        items.includes(project) ? items.filter((item) => item !== project) : [...items, project])}
        icon={projectIcon ?? <Folder aria-hidden />} trailing={collapsed.includes(project) ? <ChevronRight width={16} height={16} aria-hidden /> : <ChevronDown width={16} height={16} aria-hidden />} label={project} />
      <SteadyCollapsible animateContentResize={false} contentSpacing="none" expanded={!collapsed.includes(project)}><SteadySidebarList><ul>{sessions.filter((session) => session.project === project).map((session) => <li key={session.id}>
        <SteadySidebarItem title={session.title} active={active === session.id} disabled={session.disabled} onClick={() => onSelect(session.id)}
          label={<span className="cx-session-title">{session.title}</span>} trailing={session.status && <SteadySessionIndicator status={session.status} />} />
        {onDelete && <button className="cx-icon cx-session-action" type="button" disabled={session.disabled} aria-label={translate("Delete {title}", "删除 {title}", { title: session.title })} onClick={() => onDelete(session.id)}><Trash2 aria-hidden /></button>}
      </li>)}</ul></SteadySidebarList>{projectFooter?.(project)}</SteadyCollapsible>
    </div>)}
    {!projects.length && <p className="cx-empty">{translate('No chats', '暂无会话')}</p>}</SteadySidebarSection>
  </nav>
}

export function SteadyTranscript({ messages, running }: { messages: readonly SteadyMessage[]; running?: boolean }) {
  const translate = useSteadyText()
  return <section className="cx-transcript" aria-label={translate('Conversation', "会话记录")}><ol>
    {messages.map((message) => <SteadyMessageBubble as="li" key={message.id} message={message} />)}
  </ol>{running && <p className="cx-working"><SteadySpinner label={translate('Preparing a sample reply', "正在整理示例回复")} /><span aria-hidden="true">{translate('Preparing a sample reply…', '正在整理示例回复…')}</span></p>}</section>
}

export function SteadyRunLog(inputProps: { title?: string; status: string; output: string }) {
  const translate = useSteadyText()
  const { title = translate('Run history', '执行记录'), status, output } = inputProps
  return <details className="cx-run-log">
    <summary><Terminal aria-hidden /><span>{title} · {status}</span><ChevronRight aria-hidden /></summary>
    <div className="cx-run-output"><header>Shell <SteadyCopy key={output} text={output} /></header><pre>{output}</pre></div>
  </details>
}

export { SteadyInlineComment } from './inline-comment'
export { SteadyReview, SteadyDiffView } from './diff-view'
export { reviewFileMetadata } from './review-metadata'
export { parseSteadyPatch, reviewFileContents, diffStats } from './diff-model'
export type { ReviewLine, ReviewFile, ReviewComment } from './diff-model'
export type { SteadyDiffViewProps } from './diff-view'
export function SteadyFileWorkspace({ files, active, onSelect, output }: {
  files: readonly ReviewFile[]; active: string; onSelect: (path: string) => void; output: string
}) {
  const translate = useSteadyText()
  const [showTree, setShowTree] = useState(true)
  const [showTerminal, setShowTerminal] = useState(false)
  const file = files.find(({ path }) => path === active) ?? files[0]
  return <section className="cx-pane cx-file-workspace" aria-label={translate('File workspace', "文件工作区")}>
    <header className="cx-pane-header"><h2>{translate('Workspace', '工作区')}</h2><div>
      <button className="cx-icon" type="button" aria-label={translate('Show file tree', "显示文件树")} aria-pressed={showTree} onClick={() => setShowTree(!showTree)}><Folder aria-hidden /></button>
      <button className="cx-icon" type="button" aria-label={translate('Show terminal', "显示终端")} aria-pressed={showTerminal} onClick={() => setShowTerminal(!showTerminal)}><Terminal aria-hidden /></button>
    </div></header>
    <div className="cx-editor-grid" data-tree={showTree || undefined}>
      {showTree && <SteadyFileTree paths={files.map(({ path }) => path)} active={file?.path} onSelect={onSelect} />}
      {file && <div className="cx-editor"><header>{file.path}</header><pre aria-label={translate('File contents', "文件内容")}><code>{reviewFileContents(file, 'after')}</code></pre></div>}
    </div>
    {showTerminal && <SteadyTerminal output={output} />}
  </section>
}
export { SteadyAskUserQuestion } from './ask-user-question'
export type { SteadyAskUserQuestionProps } from './ask-user-question'
