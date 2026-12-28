import type { ReviewFile, SessionSummary } from '../blocks/workflow'

export const desktopSessions: readonly SessionSummary[] = [
  { id: 'architecture', project: 'steady-ui', title: '梳理组件主题与样式架构' },
  { id: 'components', project: 'steady-ui', title: '核对桌面与移动端视觉细节' },
  { id: 'html', project: 'steady-ui', title: '精简构建产物与样式入口' },
  { id: 'markdown', project: 'steady-ui', title: '统一 Markdown 代码块与表格排版' },
  { id: 'sessions', project: 'steady-ui', title: '排查最近会话状态同步问题' },
  { id: 'timeout', project: 'agent-hub', title: '长任务超时后的重试与状态回收' },
  { id: 'harness', project: 'agent-hub', title: '流式审批与草稿焦点恢复' },
  { id: 'approval', project: 'agent-hub', title: '创建待批准操作' },
  { id: 'permission', project: 'agent-hub', title: '执行需批准的操作', status: 'unread' },
  { id: 'request', project: 'agent-hub', title: '执行待审批请求' },
  { id: 'mip', project: 'quant-lab', title: '调研本地行情与因子存储方案', status: 'unread' },
  { id: 'provider', project: 'quant-lab', title: '修复模型 provider 配置校验' },
  { id: 'terminal', project: 'quant-lab', title: 'Terminal Mac 集成调研' },
  { id: 'local', project: 'quant-lab', title: '检查本地未提交更改' },
  { id: 'agent', project: 'quant-lab', title: '排查子会话 agent ID 路由问题' },
  { id: 'research', project: 'docs-site', title: '更新组件文档与主题示例' },
]

export const desktopChanges = [
  { path: 'packages/web/src/components/chat/ApprovalDialog.tsx', additions: 54, deletions: 103 },
  { path: 'packages/web/src/components/chat/Composer.tsx', additions: 13, deletions: 2 },
  { path: 'packages/web/src/hooks/useChat.ts', additions: 3, deletions: 2 },
  ...Array.from({ length: 14 }, (_, index) => ({
    path: ['packages/web/src/components/chat/Message.tsx', 'packages/web/src/components/sidebar/SessionList.tsx',
      'packages/web/src/styles/chat.css', 'packages/web/src/hooks/useApproval.ts', 'packages/web/src/types/chat.ts',
      'packages/server/src/routes/chat.ts', 'packages/server/src/services/session.ts', 'packages/web/src/App.tsx',
      'packages/web/src/components/chat/ToolResult.tsx', 'packages/web/src/components/chat/MessageActions.tsx',
      'packages/web/src/components/chat/ChatHeader.tsx', 'packages/web/src/hooks/useDraft.ts',
      'packages/web/src/components/chat/Attachment.tsx', 'packages/web/src/components/chat/chat.test.tsx'][index],
    additions: 30, deletions: index === 13 ? 12 : 13,
  })),
]

export const desktopReviewFiles: readonly ReviewFile[] = desktopChanges.map(({ path }) => ({ path, lines: [
  { before: '// Local example — replace with your own diff', after: '// Local example — replace with your own diff' },
  { before: 'const canSubmit = !running', after: 'const canSubmit = !running && !approvalPending' },
  { after: 'restoreDraftAfterApproval()' },
] }))

export const desktopSources = [
  'workspace-capture-01.png',
  'workspace-capture-02.png',
  'workspace-capture-03.png',
]

export const desktopReply = '已完成本次调整：\n• 审批时收起输入框和底栏，处理后恢复草稿与焦点。\n• 默认展示「拒绝 / 允许一次」，其它选项收进下拉菜单。\n• 侧栏增加绿色「待审批」标记。'

export const desktopPinnedSessions: readonly SessionSummary[] = [
  { id: 'pinned-search', project: '置顶', title: '搜索 Steady Docs 与主题规范' },
  { id: 'pinned-update', project: '置顶', title: '设置每日收益定时更新', status: 'unread' },
  { id: 'pinned-research', project: '置顶', title: '核查多智能体调度与评测流程' },
]
export const desktopExtraSessions: readonly SessionSummary[] = [
  { id: 'extra-ui', project: 'steady-ui', title: '整理组件组合示例' },
  { id: 'extra-afk', project: 'agent-hub', title: '核对会话状态' },
  { id: 'extra-personal', project: 'quant-lab', title: '整理收藏与研究记录' },
]
export const cleanupChanges = [
  { path: 'packages/studio/README.md', additions: 1, deletions: 1 },
  { path: 'AGENTS.md', additions: 1, deletions: 1 },
  { path: 'README.md', additions: 2, deletions: 2 },
  ...Array.from({ length: 10 }, (_, index) => ({
    path: ['src/main.tsx', 'src/gallery/pages.tsx', 'src/steady-ui/catalog.ts', 'src/steady-ui/ReferencePage.tsx',
      'vite.config.ts', 'src/steady-ui/tokens.css', 'src/steady-ui/icons.tsx',
      'tools/generate-studio-icons.mjs', 'tools/build-steady-ui.mjs', 'docs/USE-IN-NEW-PROJECT.md'][index],
    additions: index < 2 ? 2 : 1, deletions: index === 9 ? 42 : 35,
  })),
]
export const cleanupReply = '已精简多余导航入口与打包体积。\n\n组件详情中的预览、用法与按需样式入口保持不变，公开 API 完全向后兼容。\n\n构建及桌面、手机浏览器检查通过，刷新页面即可看到。'

const englishTitles: Record<string, string> = {
  'architecture': "Review component theme and style architecture",
  'components': "Audit desktop and mobile visual details",
  'html': "Slim build output and CSS entrypoints",
  'markdown': "Unify Markdown code block and table typography",
  'sessions': "Investigate recent session sync issues",
  'timeout': "Handle retries and state cleanup after timeouts",
  'harness': "Streaming approval and draft focus recovery",
  'approval': "Create an approval request",
  'permission': "Run an approved action",
  'request': "Process pending approvals",
  'mip': "Explore local market and factor storage",
  'provider': "Fix model provider configuration validation",
  'terminal': "Explore Mac Terminal integration",
  'local': "Check uncommitted changes",
  'agent': "Debug sub-session agent ID routing",
  'research': "Update component docs and theme examples",
  'pinned-search': "Search Steady Docs and theme guidelines",
  'pinned-update': "Schedule daily returns update",
  'pinned-research': "Review multi-agent orchestration and benchmarks",
  'extra-ui': "Organize component examples",
  'extra-afk': "Check chat status",
  'extra-personal': "Organize bookmarks and research",
}
export function localizeSession(session: SessionSummary): SessionSummary {
  const title = englishTitles[session.id] ?? (session.title === '新会话' ? 'New chat' : session.title)
  return { ...session, title, project: session.project === '置顶' ? 'Pinned' : session.project }
}
export const englishDesktopReply = "Completed the update.\n• Hide the composer during approval and restore the draft and focus.\n• Keep Deny and Allow once visible.\n• Show a green Pending marker."
export const englishCleanupReply = "Streamlined navigation entries and package output. Component examples, usage, and per-component CSS entries remain unchanged. Desktop and mobile checks passed."
