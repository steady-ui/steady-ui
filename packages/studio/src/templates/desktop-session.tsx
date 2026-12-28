import { useSteadyText } from '../tokens/locale'
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ChevronDown, ChevronRight, Ellipsis, FileDiff, FileImage, Link2, Plus,
  ShieldAlert, Sparkles, Terminal, ThumbsUp } from 'lucide-react'
import { SteadyDesktopShell } from './desktop-shell'
import {SteadySummaryItem,SteadySummaryItemButton,SteadySummaryItemGroup,SteadySummaryLeading,SteadySummaryLabel,SteadySummaryMeta,SteadySummarySectionActions,SteadySummarySectionIconButton,SteadySummaryAvatarGroup} from '../blocks/summary-panel'
import { SteadyChangeSummary } from '../blocks/resource-card'
import type { SteadyThemeMode } from '../tokens/theme'
import { SteadyApproval, SteadyComposer, SteadyDeleteDialog, SteadyDialog, SteadySegmented } from '../primitives/controls'
import type { SteadyComposerEditorHandle } from '../primitives/controls'
import { SteadyBadge, SteadySessionIndicator, SteadySpinner } from '../primitives/feedback'
import { SteadyComposerAddMenu } from '../blocks/composer-add-menu'
import { SteadyCommandPalette, SteadyMenu } from '../primitives/overlays'
import { SteadyMarkdown } from '../primitives/content'
import { SteadyFileWorkspace, SteadyMessageBubble, SteadyReview, SteadySidebar, SteadySidebarItem } from '../blocks/workflow'
import type { SteadyMessage } from '../blocks/workflow'
import { composerDemoSubmitState, initialEffort, initialModel, models, englishModels, preferences, settingsOpenTargets } from './desktop-fixtures'
import { SteadySettings } from '../blocks/settings'
import type { SteadyPreferences, SettingsPage } from '../blocks/settings'
import { DesktopIcon, desktopAvatar } from './desktop-icons'
import desktopMedia from './desktop-media.json'
import { localizeSession, englishCleanupReply, englishDesktopReply, cleanupChanges, cleanupReply, desktopChanges, desktopExtraSessions, desktopPinnedSessions, desktopReply, desktopReviewFiles, desktopSessions, desktopSources } from './desktop-session-data'
import './desktop-session.css'

const Copy = () => <DesktopIcon name="copy" size={20} />
const Volume2 = () => <DesktopIcon name="soundOnReadOutLoudSpeaker" size={20} />

function Tool({ label, children, onClick, pressed }: { label: string; children: ReactNode; onClick: () => void; pressed?: boolean }) {
  return <button className="cx-icon" type="button" aria-label={label} title={label} aria-pressed={pressed} onClick={onClick}>{children}</button>
}

/** A page composition of the public Studio components. All actions are local to this example. */
export function SteadyDesktopSessionTemplate({ initialTheme = 'dark', initialScenario = 'cleanup', initialView = 'chat', templateId = 'desktop-session' }: {
  initialTheme?: SteadyThemeMode; initialScenario?: 'cleanup' | 'approval'; initialView?: 'chat' | 'review' | 'files' | 'settings'
  templateId?: 'desktop-session' | 'session' | 'review-workspace' | 'settings'
}) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const [theme, setTheme] = useState(initialTheme)
  const [storedSessions, setSessions] = useState(() => [...desktopSessions.map((session) => initialScenario === 'cleanup' && ['architecture', 'harness'].includes(session.id) ? { ...session, status: 'unread' as const } : session), ...desktopPinnedSessions])
  const sessions = isEnglish ? storedSessions.map(localizeSession) : storedSessions
  const pinned = isEnglish ? desktopPinnedSessions.map(localizeSession) : desktopPinnedSessions
  const extra = isEnglish ? desktopExtraSessions.map(localizeSession) : desktopExtraSessions
  const [active, setActive] = useState(initialScenario === 'cleanup' ? 'architecture' : 'harness')
  const [view, setView] = useState(initialView)
  const [settingsPage, setSettingsPage] = useState<SettingsPage>('general')
  const [settings, setSettings] = useState<SteadyPreferences>({ ...preferences, theme: initialTheme, language: isEnglish ? 'English' : preferences.language })
  const [comments, setComments] = useState<{ path: string; line: number; text: string }[]>([])
  const [remove, setRemove] = useState<string>()
  const [expandedProjects, setExpandedProjects] = useState<string[]>([])
  const [modelLoading, setModelLoading] = useState(initialScenario === 'cleanup')
  const [sidebar, setSidebar] = useState(false)
  const [sidebarHidden, setSidebarHidden] = useState(initialView === 'settings')
  const [inspector, setInspector] = useState(false)
  const [inspectorHidden, setInspectorHidden] = useState(initialView !== 'chat')
  const [search, setSearch] = useState(false)
  const [review, setReview] = useState(false)
  const [activeFile, setActiveFile] = useState(desktopChanges[0].path)
  const [expandedFiles, setExpandedFiles] = useState(false)
  const [approval, setApproval] = useState<'pending' | 'allowed' | 'denied'>('pending')
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [messages, setMessages] = useState<Record<string, SteadyMessage[]>>({})
  const [attachments, setAttachments] = useState<Record<string, string[]>>({})
  const [model, setModel] = useState(initialModel)
  const [effort, setEffort] = useState(initialEffort)
  const [undone, setUndone] = useState(false)
  const [notice, setNotice] = useState('')
  const [info, setInfo] = useState('')
  const [liked, setLiked] = useState(false)
  const editor = useRef<SteadyComposerEditorHandle>(null)
  const scroll = useRef<HTMLDivElement>(null)
  const attachmentInput = useRef<HTMLInputElement>(null)
  const current = sessions.find(({ id }) => id === active)!
  const text = drafts[active] ?? ''
  const attached = attachments[active] ?? []
  const isReference = active === 'harness'
  const isCleanup = active === 'architecture'
  const changes = isCleanup ? cleanupChanges : desktopChanges
  const reviewFiles = changes.map((file, index) => ({ path: file.path, lines: desktopReviewFiles[index % desktopReviewFiles.length].lines }))
  const submitState = { ...composerDemoSubmitState(text, !!attached.length, false, 'queue'), submitDisabled: false, voiceAvailable: true, voiceStarting: modelLoading && !text }
  const title = view === 'settings' ? translate('Settings', '设置') : view === 'review' || view === 'files' ? translate('Uncommitted changes', '未提交的更改') : isCleanup ? translate('Review component theme and style architecture', '梳理组件主题与样式架构') : current.title
  useEffect(() => {
    if (settings.theme !== 'system') return
    const query = matchMedia('(prefers-color-scheme: dark)')
    const sync = () => setTheme(query.matches ? 'dark' : 'light')
    sync(); query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [settings.theme])
  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next); setSettings((previous) => ({ ...previous, theme: next }))
  }

  function toggleSidebar() {
    if (matchMedia('(max-width: 750px)').matches) setSidebar((value) => !value)
    else setSidebarHidden((value) => !value)
  }
  function toggleInspector() {
    if (matchMedia('(max-width: 1150px)').matches) setInspector((value) => !value)
    else setInspectorHidden((value) => !value)
  }

  function selectSession(id: string) { setActive(id); setView('chat'); setSidebar(false); setNotice('') }
  function newSession() {
    const id = crypto.randomUUID()
    setSessions((previous) => [...previous, { id, title: '新会话', project: 'steady-ui' }])
    selectSession(id)
  }
  function send() {
    if (!text.trim() && !attached.length) return
    const next: SteadyMessage = { id: crypto.randomUUID(), role: 'user', text: text.trim(), attachments: attached }
    setMessages((previous) => ({ ...previous, [active]: [...previous[active] ?? [], next,
      { id: crypto.randomUUID(), role: 'assistant', text: translate('Got it. This is a local reply. Connect the send handler to your chat service to use live responses.', '已收到。这是组合模板的本地回复；接入项目时，可以将发送回调连接到自己的会话服务。') }] }))
    setDrafts((previous) => ({ ...previous, [active]: '' }))
    setAttachments((previous) => ({ ...previous, [active]: [] }))
    requestAnimationFrame(() => scroll.current?.scrollTo({ top: scroll.current.scrollHeight, behavior: 'smooth' }))
  }
  function openReview(path = changes[0].path) { setActiveFile(path); setReview(true) }
  async function copyReply() {
    try { await navigator.clipboard.writeText(isCleanup ? (isEnglish ? englishCleanupReply : cleanupReply) : (isEnglish ? englishDesktopReply : desktopReply)); setNotice(translate('Reply copied', '已复制回复')) }
    catch { setNotice(translate('Could not copy. Select the reply text manually.', '复制失败，请手动选择回复文字')) }
  }
  const projectSessions = sessions.filter(({ project }) => project !== '置顶' && project !== 'Pinned')
  if (initialScenario === 'cleanup') {
    const harness = projectSessions.findIndex(({ id }) => id === 'harness'), timeout = projectSessions.findIndex(({ id }) => id === 'timeout')
    if (harness >= 0 && timeout >= 0) [projectSessions[harness], projectSessions[timeout]] = [projectSessions[timeout], projectSessions[harness]]
  }
  const navigation = <SteadySidebar sessions={[...projectSessions, ...extra.filter(({ id, project }) => expandedProjects.includes(project) && !projectSessions.some((session) => session.id === id))]} active={active} onSelect={(id) => {
    if (!sessions.some((session) => session.id === id)) setSessions((previous) => [...previous, desktopExtraSessions.find((session) => session.id === id)!])
    selectSession(id)
  }} onNew={newSession} newLabel={translate('New chat', "新聊天")} projectIcon={<DesktopIcon name="folderOpen" size={22} />}
    onDelete={setRemove} projectFooter={(project) => project !== 'docs-site' && <button className="cx-desktop-project-more" type="button" onClick={() => setExpandedProjects((previous) => previous.includes(project) ? previous.filter((item) => item !== project) : [...previous, project])}>{expandedProjects.includes(project) ? translate('Collapse', '收起') : translate('Show more', '展开显示')}</button>}>
    <SteadySidebarItem className="cx-desktop-personal" label={translate('Alex', "林墨")} thumbnail={<img src={desktopMedia.assets.personal.uri} width={23} height={23} alt="" />} onClick={() => setInfo(translate('Alex · Personal space', '林墨 · 个人空间'))} />
    {initialScenario === 'cleanup' && <section className="cx-desktop-pinned" aria-label={translate('Pinned chats', "置顶会话")}><h2 className="cx-sidebar-label">{translate('Pinned', '置顶')}</h2>{pinned.map((session) => <SteadySidebarItem key={session.id} label={<span className="cx-session-title">{session.title}</span>} title={session.title} active={active === session.id} onClick={() => selectSession(session.id)} trailing={session.status && <SteadySessionIndicator status={session.status} />} />)}</section>}
  </SteadySidebar>
  const sources = initialScenario === 'cleanup' ? <section className="cx-desktop-sources cx-desktop-output group/summary-panel" data-summary-panel-variant="default" aria-label={translate('Chat context', "会话上下文")}>
    <header><span>{translate('Output', '输出内容')}</span><SteadySummarySectionActions><SteadySummarySectionIconButton label={translate('Add source', "添加来源")} onClick={() => attachmentInput.current?.click()}><Plus /></SteadySummarySectionIconButton></SteadySummarySectionActions></header>
    <SteadySummaryItemGroup>{['127.0.0.1:4173', 'index.html', ...attached].map((name, index) => <SteadySummaryItemButton key={`${name}-${index}`} onClick={() => setInfo(translate("Output: {name}", "输出内容：{name}", { name }))}><SteadySummaryLeading><DesktopIcon name="globe" /></SteadySummaryLeading><SteadySummaryLabel>{name}</SteadySummaryLabel></SteadySummaryItemButton>)}</SteadySummaryItemGroup>
    <div className="cx-desktop-source-heading"><span>{translate('Subagents', '子智能体')}</span></div><SteadySummaryItemButton onClick={() => setInfo(translate('Subagents · 3 completed (demo)', '子智能体 · 3 完成（本地示例）'))}><SteadySummaryAvatarGroup aria-hidden>{[desktopMedia.assets.agentOne, desktopMedia.assets.agentTwo, desktopMedia.assets.agentThree].map(({ uri }, index) => <img src={uri} key={index} alt="" />)}</SteadySummaryAvatarGroup><SteadySummaryLabel>{translate('3 completed', '3 完成')}</SteadySummaryLabel></SteadySummaryItemButton>
  </section> : <section className="cx-desktop-sources group/summary-panel" data-summary-panel-variant="default" aria-label={translate('Chat context', "会话上下文")}>
    <header><span>{current.project}</span><SteadySummarySectionActions><SteadySummarySectionIconButton label={translate('Context actions', "上下文操作")} onClick={() => setInfo(translate('Context · Local demo', '上下文 · 本地示例'))}><Ellipsis /></SteadySummarySectionIconButton></SteadySummarySectionActions></header>
    <SteadySummaryItemButton onClick={() => openReview()}><SteadySummaryLeading><FileDiff /></SteadySummaryLeading><SteadySummaryLabel>{translate('Changes', '变更')}</SteadySummaryLabel><SteadySummaryMeta><span className="cx-desktop-stats"><i>+2,032</i><b>-478</b></span></SteadySummaryMeta></SteadySummaryItemButton>
    <SteadySummaryItem><SteadySummaryLabel truncate={false}>{translate('Source', '来源')}</SteadySummaryLabel><SteadySummarySectionActions><SteadySummarySectionIconButton label={translate('Add source', "添加来源")} onClick={() => attachmentInput.current?.click()}><Plus /></SteadySummarySectionIconButton></SteadySummarySectionActions></SteadySummaryItem>
    <SteadySummaryItemGroup>{[...desktopSources, ...attached].map((name, index) => <SteadySummaryItemButton key={`${name}-${index}`} title={name} onClick={() => setInfo(translate("Source: {name}", "来源：{name}", { name }))}><SteadySummaryLeading variant="preview"><FileImage /></SteadySummaryLeading><SteadySummaryLabel>{name}</SteadySummaryLabel></SteadySummaryItemButton>)}</SteadySummaryItemGroup>
    <SteadySummaryItemButton tone="tertiary" onClick={() => setInfo(translate("All sources\n{value1}", "全部来源\n{value1}", { value1: [...desktopSources, ...attached].join('\n') }))}><SteadySummaryLeading><Link2 /></SteadySummaryLeading><SteadySummaryLabel>{translate('View all', '查看全部')}</SteadySummaryLabel></SteadySummaryItemButton>
  </section>

  return <SteadyDesktopShell theme={theme} chromeTheme={settings.themes?.[theme]} accountAccent="blue" data-view={view} data-scenario={initialScenario} data-inspector-hidden={inspectorHidden || undefined} data-sidebar-hidden={sidebarHidden || undefined}
    typography={{ uiSize: Number(settings.uiFontSize || 14), codeSize: Number(settings.codeFontSize || 12), fontSmoothing: settings.fontSmoothing !== false }}
    titleBar={<header className="cx-desktop-titlebar">
      <div className="cx-desktop-window-dots" aria-hidden="true"><i /><i /><i /></div>
      <a className="cx-icon" href={`/#steady-ui/templates/${templateId}`} aria-label={translate('Back to template details', "返回模板详情")} title={translate('Back to template details', "返回模板详情")}><DesktopIcon name="arrowLeft" /></a>
      <span className="cx-icon cx-desktop-forward" aria-hidden="true"><DesktopIcon name="arrowRight" /></span>
      <Tool label={translate('Toggle project sidebar', "切换项目侧栏")} onClick={toggleSidebar}><DesktopIcon name="sidebar" /></Tool>
      <h1><DesktopIcon name="folderOpen" /><span>{title}</span><ChevronDown aria-hidden /></h1>
      <div className="cx-desktop-window-actions">
        <Tool label={translate('Share example', "分享示例")} onClick={async () => {
          try { await navigator.clipboard.writeText(window.location.href); setNotice(translate('Example link copied', '已复制示例链接')) }
          catch { setNotice(translate('Copy the browser URL to share this example', '可复制浏览器地址分享此示例')) }
        }}><DesktopIcon name="share" /></Tool>
        <Tool label={translate('About this template', "模板说明")} onClick={() => setInfo(translate('Example workspace\nAll actions stay on this page. Approvals run no commands. Voice and source files are offline.', '截图组合示例\n复用现有 steady-ui 组件，所有数据与操作仅在当前页面生效。审批不会执行系统命令，语音和来源文件内容未连接宿主服务。'))}><DesktopIcon name="slidersHorizontal" /></Tool>
        <Tool label={translate('Toggle context panel', "切换上下文面板")} onClick={toggleInspector}><DesktopIcon name="panelRight" /></Tool>
      </div>
    </header>}
    navigation={<nav className="cx-desktop-rail" aria-label={translate('App navigation', "应用导航")}>
        <a className="cx-icon" href="/#steady-ui/templates" aria-label={translate('All templates', "全部模板")} title={translate('All templates', "全部模板")}><DesktopIcon name="home" /></a>
        <Tool label={translate('Project chats', "项目会话")} onClick={toggleSidebar}><DesktopIcon name="folders" /></Tool>
        <Tool label={translate('Search chats', "搜索会话")} onClick={() => setSearch(true)}><DesktopIcon name="history" /></Tool>
        <Tool label={translate('Local space', "本地空间")} onClick={() => setInfo(translate('Local space · Demo', '本地空间 · 组合示例'))}><DesktopIcon name="atSign" /></Tool>
        <Tool label={translate('More actions', "更多操作")} onClick={() => setInfo(translate('Open template details to view its source and components.', '通过模板详情查看源码与所用组件。'))}><Ellipsis /></Tool>
        <hr /><a className="cx-icon" href="/#steady-ui/components" aria-label={translate('Components', "组件图鉴")} title={translate('Components', "组件图鉴")}><DesktopIcon name="gitBranch" /></a>
        <a className="cx-icon" href="/#steady-ui/layouts" aria-label={translate('Layouts', "布局图鉴")} title={translate('Layouts', "布局图鉴")}><DesktopIcon name="layoutGrid" /></a>
        <div className="cx-desktop-rail-bottom"><Tool label={theme === 'dark' ? translate('Switch to light', '切换为浅色') : translate('Switch to dark', '切换为深色')} onClick={toggleTheme}><span className="cx-desktop-theme-mark" aria-hidden /></Tool>
          <button className="cx-desktop-avatar" type="button" aria-label={translate('Profile', "个人资料")} onClick={() => setInfo(translate('Alex · Demo account', '林墨 · 本地演示账户'))}><img src={desktopAvatar} alt="" /></button></div>
      </nav>}
    sidebar={<aside className="cx-desktop-sidebar" aria-label={translate('Project navigation', "项目导航")}>
        <header><strong>Steady Studio <ChevronDown aria-hidden /></strong><Tool label={translate('Notifications', "通知")} onClick={() => setInfo(translate('No new notifications', '暂无新通知'))}><DesktopIcon name="bell" /></Tool><Tool label={translate('Search chats', "搜索会话")} onClick={() => setSearch(true)}><DesktopIcon name="search" /></Tool></header>
        <div className="cx-desktop-navigation">{navigation}</div>
      </aside>}
    content={<main className="cx-desktop-chat" id="main" tabIndex={-1} aria-label={title}>
        {view === 'settings' ? <div className="cx-desktop-settings"><SteadySettings page={settingsPage} onPage={setSettingsPage} value={settings} openTargets={settingsOpenTargets} onChange={(value) => { setSettings(value); if (value.theme !== 'system') setTheme(value.theme); else setTheme(matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') }} /></div>
        : view === 'review' || view === 'files' ? <div className="cx-desktop-review"><header><div><h2>{translate('Uncommitted changes', '未提交的更改')}</h2><span>{changes.length} {translate(' files', '个文件')} <span className="cx-desktop-stats"><i>+{changes.reduce((sum, file) => sum + file.additions, 0)}</i><b>-{changes.reduce((sum, file) => sum + file.deletions, 0)}</b></span></span></div><SteadySegmented label={translate('Chat view', "会话视图")} options={[{ value: 'chat', label: translate('Chat', '会话') }, { value: 'review', label: translate('Changes', '更改') }, { value: 'files', label: translate('Workspace', '工作区') }]} value={view} onChange={(value) => setView(value)} /></header>
          <div className="cx-desktop-review-panes"><SteadyReview variant="workspace" markers={settings.diffMarkers === 'symbols' ? 'symbols' : 'color'} files={reviewFiles} active={activeFile} onSelect={setActiveFile} comments={comments} onComment={(path, line, value) => setComments((previous) => [...previous, { path, line, text: value }])} />{view === 'files' && <SteadyFileWorkspace files={reviewFiles} active={activeFile} onSelect={setActiveFile} output={translate('Local workspace · Terminal disconnected', "本地工作区 · 未连接终端进程")} />}</div></div>
        : <>
        <div className="cx-desktop-scroll" ref={scroll}>
          <div className={`cx-desktop-thread${isCleanup ? ' cx-desktop-cleanup-thread' : ''}`}>
            {isCleanup ? <>
              <span className="cx-desktop-previous-duration" aria-hidden>{translate('Worked for 1m 22s ›', '用时 1m 22s ›')}</span>
              <SteadyMarkdown><div className="cx-desktop-cleanup-intro"><p><strong>{translate('Recommendation: Streamline extra entrypoints and keep a single canonical component catalog.', '建议：精简多余导航入口，保持统一的组件图鉴与按需样式入口。')}</strong></p><ul><li>{translate('Component details already include live previews, usage snippets, and clean TypeScript definitions.', '组件详情已经提供实时预览、用法代码与完整类型定义，足够日常接入与定制。')}</li><li>{translate('Keeping one canonical source tree avoids duplicate implementations and reduces package size.', '保持唯一源码树可以避免重复实现，并显著减小发布包体积。')}</li><li>{translate('Automated package, locale, and visual checks remain available in the workbench tooling.', '工作台保留完整的独立包、多语言与视觉回归校验脚本。')}</li></ul><p>{translate('Remove redundant views and ship only compiled ESM, declarations, and canonical CSS modules.', '移除冗余视图，发布产物仅保留编译后的 ESM、类型声明与按需 CSS 模块。')}</p><p>{translate('Navigation simplified. All public component APIs remain unchanged.', '导航更清晰，所有公开组件 API 保持兼容。')}</p></div></SteadyMarkdown>
              <div className="cx-desktop-cleanup-request"><SteadyMessageBubble message={{ id: 'cleanup-user', role: 'user', text: translate('Proceed with the streamlined build.', '按这个方案精简打包') }} /></div>
              <button className="cx-desktop-duration" type="button" onClick={() => setInfo(translate('Worked for 7m 11s · Example conversation', '用时 7m 11s · 本地示例会话记录'))}>{translate('Worked for 7m 11s', '用时 7m 11s')} <ChevronRight /></button>
              <div className="cx-desktop-cleanup-answer"><SteadyMarkdown><p>{translate('Streamlined navigation entries and package output.', '已精简多余导航入口与打包体积。')}</p><p>{translate('Component previews, usage snippets, and per-component CSS entries remain available with full API compatibility.', '组件详情中的预览、用法与按需样式入口保持不变，公开 API 完全向后兼容。')}</p><p>{translate('Build and desktop and mobile browser checks passed. Refresh to see the result.', '构建及桌面、手机浏览器检查通过，刷新页面即可看到。')}</p></SteadyMarkdown>
              <SteadyChangeSummary changes={changes} expanded={expandedFiles} undone={undone} onExpand={() => setExpandedFiles((value) => !value)} onUndo={() => setUndone((value) => !value)} onReview={openReview} /></div>
              <div className="cx-desktop-message-actions"><Tool label={translate('Copy reply', "复制回复")} onClick={copyReply}><DesktopIcon name="copy" /></Tool><Tool label={translate('Like reply', "赞同回复")} pressed={liked} onClick={() => setLiked((value) => !value)}><DesktopIcon name="thumbs" /></Tool><Tool label={translate('Read aloud', "朗读回复")} onClick={() => setInfo(translate('Connect a speech service to read aloud.', '朗读需要接入语音服务。'))}><DesktopIcon name="soundOnReadOutLoudSpeaker" /></Tool><Tool label={translate('Reply actions', "回复操作")} onClick={() => setInfo(translate('Use the copy button to copy this reply.', '通过复制按钮复制这条回复。'))}><Ellipsis /></Tool></div>
            </> : isReference ? <>
              <button className="cx-desktop-duration" type="button" onClick={() => setInfo(translate('Worked for 25m 52s · Demo', '用时 25 分钟 52 秒 · 截图中的示例记录'))}>{translate('Worked for 25m 52s', '用时 25分钟 52秒')} <ChevronRight /></button>
              <SteadyMessageBubble message={{ id: 'reference-user', role: 'user', text: translate('The approval prompt should not block the composer draft.', '审批提示出现时希望不要遮挡输入框里的草稿。') }} />
              <div className="cx-desktop-answer">
                <SteadyMarkdown><p><strong>{translate('Updated to match the reference:', '已对齐参考图：')}</strong></p><ul>
                  <li>{translate('Hide the composer and footer during approval, then restore the draft and focus.', '审批时收起输入框和底栏，处理后恢复草稿与焦点。')}</li>
                  <li>{translate('Keep Deny and Allow once visible. Move other options into the menu.', '默认展示「拒绝 / 允许一次」，其它选项收进下拉菜单。')}</li>
                  <li>{translate('Show a green Pending marker in the sidebar.', '侧栏增加绿色「待审批」标记。')}</li>
                </ul><p>{translate('202 regression checks, 7 browser checks and the web build passed. This is a sample approval. No live request is pending.', '202 项回归、7 项浏览器检查及 Web 构建通过。下图为审批样例的组件截图，当前真实会话没有待审批请求。')}</p></SteadyMarkdown>
                <div className="cx-desktop-approval-example">
                  <span className="cx-desktop-approval-icon" aria-hidden="true"><Terminal /></span>
                  <div className="cx-desktop-approval-badge"><SteadyBadge tone={approval === 'denied' ? 'neutral' : 'success'}>{approval === 'pending' ? translate('Pending', '待审批') : approval === 'allowed' ? translate('Allowed', '已允许') : translate('Denied', '已拒绝')}</SteadyBadge></div>
                  <SteadyApproval title={translate('Terminal', "终端")} description={translate('Allow opening Calculator on macOS to test approvals?', "是否允许打开 macOS 的「计算器」，以测试审批流程？")} command="open -a Calculator" status={approval}
                    onDecision={(result) => { setApproval(result); setNotice(result === 'allowed' ? translate('Sample approved. No command ran.', '已允许本地审批示例，未执行系统命令') : translate('Sample denied', '已拒绝本地审批示例')); editor.current?.focus() }}
                    onReset={() => setApproval('pending')} />
                </div>
                <SteadyChangeSummary changes={changes} expanded={expandedFiles} undone={undone} onExpand={() => setExpandedFiles((value) => !value)} onUndo={() => setUndone((value) => !value)} onReview={openReview} />
                <div className="cx-desktop-message-actions"><Tool label={translate('Copy reply', "复制回复")} onClick={copyReply}><Copy /></Tool><Tool label={translate('Like reply', "赞同回复")} pressed={liked} onClick={() => setLiked((value) => !value)}><ThumbsUp /></Tool>
                  <Tool label={translate('Read aloud', "朗读回复")} onClick={() => setInfo(translate('Connect a speech service to enable read-aloud in this demo.', '朗读需要接入语音服务；当前是本地组合示例。'))}><Volume2 /></Tool>
                  <Tool label={translate('Reply actions', "回复操作")} onClick={() => setInfo(translate('Use the copy button to copy this sample reply.', '此回复来自参考截图，可通过复制按钮复制。'))}><Ellipsis /></Tool></div>
              </div>
            </> : <div className="cx-desktop-empty"><Sparkles /><h2>{(current.title === '新会话' || current.title === 'New chat') ? translate('What would you like to do today?', '今天要做什么？') : current.title}</h2><p>{translate('Send a message to try this template.', '发送消息，试试这个组合模板。')}</p></div>}
            {(messages[active] ?? []).map((message) => <SteadyMessageBubble key={message.id} message={message} />)}
          </div>
        </div>
        <footer className="cx-desktop-composer">
          <SteadyComposer value={text} onChange={(value) => { setDrafts((previous) => ({ ...previous, [active]: value })); if (value) setModelLoading(false) }} onSend={send} onStop={() => {}}
            editorRef={editor} placeholder={isCleanup ? translate('Work with Steady Studio', '和 Steady Studio 一起工作') : isReference ? translate('Trigger an approval in a session and verify that the composer hides and restores draft focus afterward.', '触发一次审批流程，验证输入框收起以及审批完成后恢复草稿与焦点。') : translate('Describe a task…', '输入一项任务…')}
            model={model} models={isEnglish ? englishModels : models} onModelChange={(value) => { setModel(value); setModelLoading(false) }} effort={{ value: effort, onChange: setEffort }} attachments={attached}
            submitKey={settings.sendShortcut === 'cmdAlways' ? 'cmdAlways' : 'enter'}
            actionIcon={modelLoading && !text ? <SteadySpinner label={translate('Loading models', "正在载入模型")} /> : undefined}
            trailingTools={<Tool label={translate('Dictation', "语音听写")} onClick={() => setInfo(translate('Connect a speech service to enable dictation.', '听写需要接入宿主语音服务。'))}><DesktopIcon name="mic" size={22} /></Tool>}
            onAttach={(added) => setAttachments((previous) => ({ ...previous, [active]: [...previous[active] ?? [], ...added.map(({ name }) => name)] }))}
            onRemove={(index) => setAttachments((previous) => ({ ...previous, [active]: (previous[active] ?? []).filter((_, i) => i !== index) }))}
            submitState={submitState}
            onVoiceStart={() => setInfo(translate('Voice input · Demo\nConnect your own speech service here. This page will not request microphone access.', '语音输入 · 本地示例\n可以在这里接入自己的语音服务。当前页面不会请求麦克风权限。'))}
            addMenu={({ anchorRef, selectFiles }) => <><SteadyComposerAddMenu anchorRef={anchorRef} groups={[{ id: 'context', title: translate('Add to tasks', '添加到任务'), items: [
              { id: 'files', label: translate('Add file', '添加文件'), icon: <FileImage /> }, { id: 'source', label: translate('View sources', '查看来源'), icon: <Link2 /> },
            ] }]} onAction={(id) => id === 'files' ? selectFiles() : setInspector(true)} />
              <span className="cx-desktop-access"><ShieldAlert /><SteadyMenu label={translate('Full access', "完全访问")} groups={[{ items: [
                { id: 'full', label: translate('Full access · Demo', '完全访问 · 示例') }, { id: 'approval', label: translate('On request · Demo', '按需审批 · 示例') },
              ] }]} onAction={() => setInfo(translate('The host controls permissions. This template demonstrates the interaction.', '权限模式由宿主应用决定，此模板只展示交互。'))} /></span>
              {!isCleanup && <Tool label={translate('Chat branch', "会话分支")} onClick={() => setInfo(translate('Chat branch · Demo', '会话分支 · 本地示例'))}><DesktopIcon name="gitBranch" size={24} /></Tool>}
            </>} />
          <span className="cx-desktop-announcement" role="status">{notice}</span>
        </footer></>}
      </main>}
    inspector={<aside className="cx-desktop-inspector" hidden={inspectorHidden}>{sources}</aside>}
    overlays={<>    <input ref={attachmentInput} type="file" multiple hidden onChange={(event) => {
      const names = Array.from(event.currentTarget.files ?? [], ({ name }) => name)
      setAttachments((previous) => ({ ...previous, [active]: [...previous[active] ?? [], ...names] })); event.currentTarget.value = ''
    }} />
    <SteadyCommandPalette open={search} onOpenChange={setSearch} commands={sessions.map(({ id, title, project }) => ({ id, label: title, group: project }))} onSelect={({ id }) => selectSession(id)} />
    <SteadyDialog title={translate('Project navigation', "项目导航")} open={sidebar} onOpenChange={setSidebar}>{navigation}</SteadyDialog>
    <SteadyDialog title={translate('Chat context', "会话上下文")} open={inspector} onOpenChange={setInspector}>{sources}</SteadyDialog>
    <SteadyDialog title={translate('File changes · Demo', "文件变更 · 本地示例")} open={review} onOpenChange={setReview} actions={<button className="cx-btn" type="button" onClick={() => { setReview(false); setView('review'); setInspectorHidden(true) }}>{translate('Open review workspace', '打开审查工作台')}</button>}><SteadyReview variant="workspace" markers={settings.diffMarkers === 'symbols' ? 'symbols' : 'color'} files={reviewFiles} active={activeFile} onSelect={setActiveFile} /></SteadyDialog>
    <SteadyDeleteDialog title={sessions.find(({ id }) => id === remove)?.title ?? ''} open={!!remove} onOpenChange={(open) => { if (!open) setRemove(undefined) }} onConfirm={() => {
      const remaining = storedSessions.filter(({ id }) => id !== remove)
      if (!remaining.length) remaining.push({ id: crypto.randomUUID(), title: '新会话', project: 'steady-ui' })
      setSessions(remaining); if (active === remove) selectSession(remaining[0].id)
    }} />
    <SteadyDialog title={translate('Template demo', "模板演示")} open={!!info} onOpenChange={(open) => { if (!open) setInfo('') }}><p className="cx-desktop-info">{info}</p></SteadyDialog></>}
  />
}
