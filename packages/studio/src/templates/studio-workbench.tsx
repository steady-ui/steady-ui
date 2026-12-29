import { useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckSquare,
  ChevronDown,
  FileCode2,
  Folder,
  GitBranch,
  Info,
  Layers,
  MessageSquare,
  Moon,
  PanelLeft,
  PanelRight,
  Search,
  Settings,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  X,
} from 'lucide-react'
import { useSteadyText } from '../tokens/locale'
import { SteadyTheme, type SteadyThemeMode } from '../tokens/theme'
import { SteadyAgentChat } from '../blocks/agent-chat/agent-chat'
import type { AgentChatMessage } from '../blocks/agent-chat/types'
import { SteadyBadge } from '../primitives/feedback'
import { SteadyDialog } from '../primitives/controls'
import { SteadyCommandPalette } from '../primitives/overlays'
import { SteadyFileWorkspace, SteadyReview } from '../blocks/workflow'
import {
  getWorkbenchMessages,
  getWorkbenchModels,
  workbenchExtraSessions,
  workbenchProjects,
  workbenchReviewFiles,
  workbenchSessions,
  workbenchTasks,
} from './studio-workbench-data'
import './studio-workbench.css'

export interface SteadyStudioWorkbenchTemplateProps {
  initialTheme?: SteadyThemeMode
  backHref?: string
}

/** Original Steady UI Studio AI delivery workbench built with public AgentChat, Review, and Workspace blocks. */
export function SteadyStudioWorkbenchTemplate({
  initialTheme = 'dark',
  backHref = '/#steady-ui/templates/studio-workbench',
}: SteadyStudioWorkbenchTemplateProps) {
  const translate = useSteadyText()
  const isEnglish = translate.english

  const [theme, setTheme] = useState<SteadyThemeMode>(initialTheme)
  const [nav, setNav] = useState<'tasks' | 'chat' | 'workspace'>('chat')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [dockOpen, setDockOpen] = useState(false)
  const [dockMode, setDockMode] = useState<'diff' | 'files'>('diff')
  const [activeSessionId, setActiveSessionId] = useState('architecture')
  const [expandedProjects, setExpandedProjects] = useState<string[]>([])
  const [collapsedFolders, setCollapsedFolders] = useState<string[]>([])
  const [activeFile, setActiveFile] = useState(workbenchReviewFiles[0].path)
  const [comments, setComments] = useState<{ path: string; line: number; text: string }[]>([])
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [extraMessages, setExtraMessages] = useState<Record<string, AgentChatMessage[]>>({})
  const [agentProvider, setAgentProvider] = useState('studio-agent')
  const [model, setModel] = useState('sol-6.2')
  const [effort, setEffort] = useState('xhigh')
  const [speed, setSpeed] = useState('fast')
  const [searchOpen, setSearchOpen] = useState(false)
  const [infoDialog, setInfoDialog] = useState('')
  const [notice, setNotice] = useState('')
  const seq = useRef(0)

  const allSessions = useMemo(
    () => [
      ...workbenchSessions,
      ...workbenchExtraSessions.filter((item) => expandedProjects.includes(item.project)),
    ],
    [expandedProjects],
  )
  const currentSession = allSessions.find((item) => item.id === activeSessionId) ?? workbenchSessions[0]
  const currentTitle = isEnglish ? currentSession.titleEn : currentSession.title

  const baseMessages = useMemo(
    () => getWorkbenchMessages(currentSession.id, isEnglish),
    [currentSession.id, isEnglish],
  )
  const messages = useMemo(
    () => [...baseMessages, ...(extraMessages[currentSession.id] ?? [])],
    [baseMessages, extraMessages, currentSession.id],
  )

  const models = useMemo(() => getWorkbenchModels(isEnglish), [isEnglish])
  const providers = useMemo(
    () => [
      { id: 'studio-agent', label: translate('Studio Agent', 'Studio Agent'), icon: <Sparkles size={14} /> },
      { id: 'local-runner', label: translate('Local Runner', '本地执行器'), icon: <Layers size={14} /> },
    ],
    [translate],
  )
  const speeds = useMemo(
    () => [
      { id: 'standard', label: translate('Standard', '标准') },
      { id: 'fast', label: translate('Fast', '快速'), fast: true },
    ],
    [translate],
  )

  function toggleTheme() {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }

  function selectSession(id: string) {
    setActiveSessionId(id)
    setNav('chat')
    setMobileSidebarOpen(false)
    setNotice('')
  }

  function handleSubmit({ text }: { text: string }) {
    const trimmed = text.trim()
    if (!trimmed) return
    const id = `local-${++seq.current}`
    setExtraMessages((prev) => ({
      ...prev,
      [currentSession.id]: [
        ...(prev[currentSession.id] ?? []),
        { id: `${id}-u`, role: 'user', content: trimmed, editable: true },
        {
          id: `${id}-a`,
          role: 'assistant',
          engineLabel: 'Studio Agent',
          status: 'completed',
          durationMs: 1200,
          content: translate(
            'Received in local demo mode. Connect `onSubmit` to your agent backend to stream live tool execution.',
            '已在本地演示模式下收到任务。接入项目时将 `onSubmit` 连接到自己的智能体后端即可流式展示工具执行过程。',
          ),
        },
      ],
    }))
    setDrafts((prev) => ({ ...prev, [currentSession.id]: '' }))
  }

  const sidebarBody = (
    <>
      <nav className="cx-wb-nav" aria-label={translate('Primary navigation', '主导航')}>
        <button
          type="button"
          className="cx-wb-nav-item"
          aria-current={nav === 'tasks' ? 'page' : undefined}
          onClick={() => {
            setNav('tasks')
            setMobileSidebarOpen(false)
          }}
        >
          <CheckSquare aria-hidden="true" />
          <span>{translate('Tasks', '任务')}</span>
          <span className="cx-wb-nav-trailing">{workbenchTasks.length}</span>
        </button>
        <button
          type="button"
          className="cx-wb-nav-item"
          aria-current={nav === 'chat' ? 'page' : undefined}
          onClick={() => {
            setNav('chat')
            setMobileSidebarOpen(false)
          }}
        >
          <MessageSquare aria-hidden="true" />
          <span>{translate('Chat', '对话')}</span>
          <span className="cx-wb-nav-trailing">
            <SlidersHorizontal size={13} aria-hidden="true" />
          </span>
        </button>
        <button
          type="button"
          className="cx-wb-nav-item"
          aria-current={nav === 'workspace' ? 'page' : undefined}
          onClick={() => {
            setNav('workspace')
            setMobileSidebarOpen(false)
          }}
        >
          <Layers aria-hidden="true" />
          <span>{translate('Workspace', '环境')}</span>
        </button>
      </nav>

      <div className="cx-wb-projects-scroll">
        <div className="cx-wb-section-head">
          <span>
            {translate('Projects', '项目')}
            <ChevronDown size={12} aria-hidden="true" />
          </span>
        </div>
        {workbenchProjects.map((project) => {
          const isCollapsed = collapsedFolders.includes(project)
          const items = allSessions.filter((item) => item.project === project)
          const hasExtra = workbenchExtraSessions.some((item) => item.project === project)
          const expanded = expandedProjects.includes(project)
          return (
            <div key={project} className="cx-wb-project-group">
              <button
                type="button"
                className="cx-wb-project-btn"
                aria-expanded={!isCollapsed}
                onClick={() =>
                  setCollapsedFolders((prev) =>
                    prev.includes(project) ? prev.filter((item) => item !== project) : [...prev, project],
                  )
                }
              >
                <Folder aria-hidden="true" />
                <span>{project}</span>
              </button>
              {!isCollapsed && (
                <>
                  <ul className="cx-wb-session-list">
                    {items.map((session) => (
                      <li key={session.id}>
                        <button
                          type="button"
                          className="cx-wb-session-row"
                          data-active={nav === 'chat' && activeSessionId === session.id}
                          title={isEnglish ? session.titleEn : session.title}
                          onClick={() => selectSession(session.id)}
                        >
                          {session.running && <span className="cx-wb-session-dot" aria-hidden="true" />}
                          <span className="cx-wb-session-title">
                            {isEnglish ? session.titleEn : session.title}
                          </span>
                          <span className="cx-wb-session-age">{session.age}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  {hasExtra && (
                    <button
                      type="button"
                      className="cx-wb-more-btn"
                      onClick={() =>
                        setExpandedProjects((prev) =>
                          prev.includes(project) ? prev.filter((item) => item !== project) : [...prev, project],
                        )
                      }
                    >
                      {expanded ? translate('Show less', '收起') : translate('Show more', '展开更多')}
                    </button>
                  )}
                </>
              )}
            </div>
          )
        })}
      </div>
    </>
  )

  return (
    <SteadyTheme
      theme={theme}
      className="cx-wb"
      data-sidebar-collapsed={sidebarCollapsed || undefined}
      windowType="browser"
    >
      <aside className="cx-wb-sidebar" aria-label={translate('Workspace navigation', '工作台导航')}>
        <div className="cx-wb-sidebar-top">
          <a
            className="cx-wb-brand"
            href={backHref}
            aria-label={translate('Back to template details', '返回模板详情')}
            title={translate('Back to template details', '返回模板详情')}
          >
            <span className="cx-wb-brand-mark" aria-hidden="true">
              <svg viewBox="0 0 32 32" fill="none">
                <path d="M4.5 3.5H27.5V10.5H11.5V13.2H20.5V17.5H27.5V28.5H4.5V21.5H20.5V18.8H11.5V14.5H4.5V3.5Z" fill="currentColor" />
              </svg>
            </span>
            <span>Steady</span>
            <span className="cx-wb-brand-badge">Studio</span>
          </a>
          <div className="cx-wb-sidebar-controls">
            <button type="button" className="cx-wb-icon-btn" disabled aria-label={translate('Back', '后退')}>
              <ArrowLeft />
            </button>
            <button type="button" className="cx-wb-icon-btn" disabled aria-label={translate('Forward', '前进')}>
              <ArrowRight />
            </button>
            <button
              type="button"
              className="cx-wb-icon-btn"
              aria-label={translate('Collapse sidebar', '收起侧栏')}
              title={translate('Collapse sidebar', '收起侧栏')}
              onClick={() => setSidebarCollapsed(true)}
            >
              <PanelLeft />
            </button>
          </div>
        </div>

        {sidebarBody}

        <div className="cx-wb-grip-bar">
          <button
            type="button"
            className="cx-wb-grip"
            aria-label={translate('Recent activity', '最近活动')}
            title={translate('Recent activity', '最近活动')}
            onClick={() =>
              setInfoDialog(
                translate(
                  'Recent Activity · 3 runs verified\n• steady-ui: 48 viewport/theme combinations passed\n• agent-hub: Approval focus restore passed\n• quant-lab: Q4 rebalance snapshot aligned',
                  '最近活动 · 3 项任务已验证\n• steady-ui：48 组明暗与分辨率回归通过\n• agent-hub：审批草稿焦点恢复通过\n• quant-lab：四季度调仓截面复核完成',
                ),
              )
            }
          />
        </div>

        <footer className="cx-wb-sidebar-footer">
          <button
            type="button"
            className="cx-wb-account"
            onClick={() =>
              setInfoDialog(
                translate(
                  'Steady UI Studio · Local demo workspace\nBuilt exclusively from public @steady-ui/studio components.',
                  'Steady UI Studio · 本地演示工作台\n完全由 @steady-ui/studio 公开组件组装，所有数据仅在当前页面生效。',
                ),
              )
            }
          >
            <span className="cx-wb-avatar" aria-hidden="true">
              <svg viewBox="0 0 32 32" fill="none" width="13" height="13">
                <path d="M4.5 3.5H27.5V10.5H11.5V13.2H20.5V17.5H27.5V28.5H4.5V21.5H20.5V18.8H11.5V14.5H4.5V3.5Z" fill="currentColor" />
              </svg>
            </span>
            <span>Studio</span>
          </button>
          <div className="cx-wb-footer-actions">
            <button
              type="button"
              className="cx-wb-icon-btn"
              aria-label={translate('Workspace info', '工作台说明')}
              title={translate('Workspace info', '工作台说明')}
              onClick={() => setNav('workspace')}
            >
              <Settings />
            </button>
            <button
              type="button"
              className="cx-wb-icon-btn"
              aria-label={theme === 'dark' ? translate('Switch to light', '切换为浅色') : translate('Switch to dark', '切换为深色')}
              title={theme === 'dark' ? translate('Switch to light', '切换为浅色') : translate('Switch to dark', '切换为深色')}
              onClick={toggleTheme}
            >
              {theme === 'dark' ? <Sun /> : <Moon />}
            </button>
          </div>
        </footer>
      </aside>

      <main className="cx-wb-main" id="main" tabIndex={-1}>
        <header className="cx-wb-header">
          <div className="cx-wb-header-left">
            <button
              type="button"
              className="cx-wb-icon-btn cx-wb-mobile-menu"
              aria-label={translate('Toggle navigation', '切换导航')}
              onClick={() => {
                if (matchMedia('(max-width: 750px)').matches) setMobileSidebarOpen(true)
                else setSidebarCollapsed((v) => !v)
              }}
            >
              <PanelLeft />
            </button>
            <h1 className="cx-wb-session-heading">
              <span>
                {nav === 'tasks'
                  ? translate('Delivery Tasks', '交付任务')
                  : nav === 'workspace'
                    ? translate('Workspace & Diff Review', '工作区与变更审查')
                    : currentTitle}
              </span>
              {nav === 'chat' && <ChevronDown aria-hidden="true" />}
            </h1>
            <span className="cx-wb-workspace-tag">
              <Folder aria-hidden="true" />
              <span>{currentSession.project}</span>
            </span>
          </div>

          <div className="cx-wb-header-actions">
            <button
              type="button"
              className="cx-wb-icon-btn"
              aria-label={translate('Search sessions', '搜索会话')}
              title={translate('Search sessions', '搜索会话')}
              onClick={() => setSearchOpen(true)}
            >
              <Search />
            </button>
            <button
              type="button"
              className="cx-wb-icon-btn cx-wb-header-desktop-only"
              aria-label={translate('Share link', '分享链接')}
              title={translate('Share link', '分享链接')}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(window.location.href)
                  setNotice(translate('Link copied', '已复制页面链接'))
                } catch {
                  setNotice(translate('Copy URL from address bar', '可复制地址栏链接分享'))
                }
              }}
            >
              <Share2 />
            </button>
            <button
              type="button"
              className="cx-wb-icon-btn cx-wb-header-desktop-only"
              aria-label={translate('Inspect changes', '查看代码变更')}
              title={translate('Inspect changes', '查看代码变更')}
              aria-pressed={dockOpen && dockMode === 'diff'}
              onClick={() => {
                setDockMode('diff')
                setDockOpen((prev) => (dockMode === 'diff' ? !prev : true))
              }}
            >
              <GitBranch />
            </button>
            <button
              type="button"
              className="cx-wb-icon-btn cx-wb-header-desktop-only"
              aria-label={translate('Open file explorer', '打开文件浏览')}
              title={translate('Open file explorer', '打开文件浏览')}
              aria-pressed={dockOpen && dockMode === 'files'}
              onClick={() => {
                setDockMode('files')
                setDockOpen((prev) => (dockMode === 'files' ? !prev : true))
              }}
            >
              <FileCode2 />
            </button>
            <button
              type="button"
              className="cx-wb-icon-btn cx-wb-header-desktop-only"
              aria-label={translate('Run metrics', '运行统计')}
              title={translate('Run metrics', '运行统计')}
              onClick={() =>
                setInfoDialog(
                  translate(
                    'Context window: 54% (69k / 128k tokens)\nTool calls: 8 succeeded, 0 failed\nEdited files: 4 (+75 / -15)',
                    '上下文占用：54%（69k / 128k tokens）\n工具执行：8 次成功，0 次失败\n变更文件：4 个（+75 / -15）',
                  ),
                )
              }
            >
              <BarChart3 />
            </button>
            <button
              type="button"
              className="cx-wb-icon-btn cx-wb-theme-fallback"
              aria-label={theme === 'dark' ? translate('Switch to light', '切换为浅色') : translate('Switch to dark', '切换为深色')}
              title={theme === 'dark' ? translate('Switch to light', '切换为浅色') : translate('Switch to dark', '切换为深色')}
              onClick={toggleTheme}
            >
              {theme === 'dark' ? <Sun /> : <Moon />}
            </button>
            <button
              type="button"
              className="cx-wb-icon-btn cx-wb-header-desktop-only"
              aria-label={translate('Toggle inspector dock', '切换右侧工作面板')}
              title={translate('Toggle inspector dock', '切换右侧工作面板')}
              aria-pressed={dockOpen}
              onClick={() => setDockOpen((prev) => !prev)}
            >
              <PanelRight />
            </button>
            <button
              type="button"
              className="cx-wb-icon-btn cx-wb-header-desktop-only"
              aria-label={translate('About this template', '模板说明')}
              title={translate('About this template', '模板说明')}
              onClick={() =>
                setInfoDialog(
                  translate(
                    'StudioWorkbenchTemplate\nComposed purely from public @steady-ui/studio components (AgentChat, Review, FileWorkspace, CommandPalette).',
                    'StudioWorkbenchTemplate\n完全由 @steady-ui/studio 公开组件组合而成（AgentChat、Review、FileWorkspace、CommandPalette），支持明暗切换与移动端适配。',
                  ),
                )
              }
            >
              <Info />
            </button>
          </div>
        </header>

        {nav === 'tasks' ? (
          <div className="cx-wb-subpage">
            <div className="cx-wb-subpage-inner">
              <div className="cx-wb-subpage-head">
                <div>
                  <h2>{translate('Active Delivery Queue', '进行中的交付任务')}</h2>
                  <p>{translate('Select a task to jump directly into its execution transcript.', '点击任意任务可直接进入对应智能体会话与执行记录。')}</p>
                </div>
                <SteadyBadge variant="success">
                  {translate('3 / 4 Ready', '3 / 4 就绪')}
                </SteadyBadge>
              </div>
              <div className="cx-wb-task-grid">
                {workbenchTasks.map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    className="cx-wb-task-row"
                    onClick={() => selectSession(task.project === 'agent-hub' ? 'approval-flow' : task.project === 'quant-lab' ? 'factor-audit' : 'architecture')}
                  >
                    <div className="cx-wb-task-main">
                      <strong>{isEnglish ? task.titleEn : task.title}</strong>
                      <span>
                        {task.project} · {isEnglish ? task.agentEn : task.agent}
                      </span>
                    </div>
                    <div className="cx-wb-task-meta">
                      <SteadyBadge
                        variant={task.status === 'completed' ? 'success' : task.status === 'running' ? 'info' : 'neutral'}
                      >
                        {task.status === 'completed'
                          ? translate('Completed', '已完成')
                          : task.status === 'running'
                            ? translate('Running', '进行中')
                            : translate('Queued', '排队中')}
                      </SteadyBadge>
                      <span>{task.updated}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : nav === 'workspace' ? (
          <div className="cx-wb-subpage">
            <div className="cx-wb-subpage-inner">
              <div className="cx-wb-subpage-head">
                <div>
                  <h2>{translate('Workspace Changes & Files', '工作区文件与变更审查')}</h2>
                  <p>{currentSession.project} · main</p>
                </div>
              </div>
              <SteadyReview
                variant="workspace"
                files={workbenchReviewFiles}
                active={activeFile}
                onSelect={setActiveFile}
                comments={comments}
                onComment={(path, line, text) => setComments((prev) => [...prev, { path, line, text }])}
              />
              <SteadyFileWorkspace
                files={workbenchReviewFiles}
                active={activeFile}
                onSelect={setActiveFile}
                output={translate('Local workspace · 48 checks passed', '本地工作区 · 48 项回归校验通过')}
              />
            </div>
          </div>
        ) : (
          <div className="cx-wb-body" data-dock={dockOpen ? 'open' : undefined}>
            <div className="cx-wb-chat-host">
              <SteadyAgentChat
                density="full"
                surface="canvas"
                headerStyle="minimal"
                scrollKey={currentSession.id}
                messages={messages}
                collapseActivityOnComplete={false}
                showFeedback
                messageNavMinEntries={2}
                footerNotice={notice ? <span role="status">{notice}</span> : undefined}
                onCopy={async (message) => {
                  try {
                    await navigator.clipboard.writeText(message.content)
                    setNotice(translate('Message copied', '已复制回复'))
                  } catch {
                    setNotice(translate('Copy failed', '复制失败'))
                  }
                }}
                onInspectFile={(change) => {
                  setActiveFile(change.path)
                  setDockMode('diff')
                  setDockOpen(true)
                }}
                onOpenPath={(path) => {
                  setActiveFile(path)
                  setDockMode('files')
                  setDockOpen(true)
                }}
                value={drafts[currentSession.id] ?? ''}
                onChange={(val) => setDrafts((prev) => ({ ...prev, [currentSession.id]: val }))}
                onSubmit={handleSubmit}
                composer={{
                  agentPicker: { value: agentProvider, options: providers, onChange: setAgentProvider },
                  model,
                  models,
                  onModelChange: setModel,
                  effort: { value: effort, onChange: setEffort },
                  speed: { value: speed, options: speeds, onChange: setSpeed },
                  placeholder: translate('Message Studio Agent — type @ for files, / for commands', '输入任务指令，支持 @ 引用文件、/ 触发快捷指令'),
                  trailingTools: (
                    <span className="cx-wb-usage-ring" title={translate('Context window usage: 54%', '上下文占用：54%')}>
                      <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
                        <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity="0.22" strokeWidth="2" />
                        <circle
                          cx="8"
                          cy="8"
                          r="6"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeDasharray="20.4 37.7"
                          transform="rotate(-90 8 8)"
                        />
                      </svg>
                      54%
                    </span>
                  ),
                  metaLeft: (
                    <span className="cx-wb-meta-row">
                      <span className="cx-wb-composer-meta">
                        <GitBranch aria-hidden="true" />
                        <span>main</span>
                      </span>
                      <span className="cx-wb-composer-meta cx-wb-composer-meta-warn">
                        <ShieldCheck aria-hidden="true" />
                        <span>{translate('Workspace write', '工作区写入')}</span>
                      </span>
                    </span>
                  ),
                  metaRight: (
                    <span className="cx-wb-composer-meta">
                      <Folder aria-hidden="true" />
                      <span>{currentSession.project}</span>
                    </span>
                  ),
                  mentions: [
                    { id: 'tokens', label: 'tokens.css', kind: 'file', detail: 'packages/studio/src/tokens/tokens.css' },
                    { id: 'workbench', label: 'studio-workbench.tsx', kind: 'file', detail: 'packages/studio/src/templates/studio-workbench.tsx' },
                    { id: 'guide', label: 'AI-GUIDE.md', kind: 'file', detail: 'packages/studio/AI-GUIDE.md' },
                  ],
                  slashCommands: [
                    { id: 'verify', name: 'verify', description: translate('Run typecheck & visual checks', '运行类型与视觉回归'), insertText: translate('Run typecheck and visual checks on current changes.', '对当前改动运行类型检查与明暗视觉回归。') },
                    { id: 'diff', name: 'diff', description: translate('Summarize uncommitted diff', '汇总未提交代码变更'), insertText: translate('Summarize all uncommitted changes in this workspace.', '汇总当前工作区的未提交代码变更。') },
                  ],
                }}
              />
            </div>

            {dockOpen && (
              <aside className="cx-wb-dock" aria-label={translate('Workspace inspector', '工作区检查面板')}>
                <div className="cx-wb-dock-head">
                  <span>
                    {dockMode === 'diff'
                      ? translate('Diff Review', '代码变更审查')
                      : translate('Workspace Files', '工作区文件')}
                  </span>
                  <button
                    type="button"
                    className="cx-wb-icon-btn"
                    aria-label={translate('Close inspector', '关闭检查面板')}
                    onClick={() => setDockOpen(false)}
                  >
                    <X />
                  </button>
                </div>
                <div className="cx-wb-dock-content">
                  {dockMode === 'diff' ? (
                    <SteadyReview
                      variant="workspace"
                      files={workbenchReviewFiles}
                      active={activeFile}
                      onSelect={setActiveFile}
                      comments={comments}
                      onComment={(path, line, text) => setComments((prev) => [...prev, { path, line, text }])}
                    />
                  ) : (
                    <SteadyFileWorkspace
                      files={workbenchReviewFiles}
                      active={activeFile}
                      onSelect={setActiveFile}
                      output={translate('Local workspace · 48 checks passed', '本地工作区 · 48 项回归校验通过')}
                    />
                  )}
                </div>
              </aside>
            )}
          </div>
        )}
      </main>

      <SteadyCommandPalette
        open={searchOpen}
        onOpenChange={setSearchOpen}
        commands={allSessions.map((session) => ({
          id: session.id,
          label: isEnglish ? session.titleEn : session.title,
          group: session.project,
        }))}
        onSelect={({ id }) => selectSession(id)}
      />

      <SteadyDialog
        title={translate('Workspace navigation', '工作台导航')}
        open={mobileSidebarOpen}
        onOpenChange={setMobileSidebarOpen}
      >
        {sidebarBody}
      </SteadyDialog>

      <SteadyDialog
        title={translate('Studio Workbench', 'Studio 工作台')}
        open={!!infoDialog}
        onOpenChange={(open) => {
          if (!open) setInfoDialog('')
        }}
      >
        <p className="cx-wb-info-text">{infoDialog}</p>
      </SteadyDialog>
    </SteadyTheme>
  )
}
