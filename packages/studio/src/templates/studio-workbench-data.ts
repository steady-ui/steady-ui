import type { AgentChatMessage } from '../blocks/agent-chat/types'
import type { ComposerModel } from '../blocks/model-picker'
import type { ReviewFile } from '../blocks/workflow'

export interface WorkbenchSessionItem {
  id: string
  project: string
  title: string
  titleEn: string
  age: string
  running?: boolean
}

export interface WorkbenchTaskItem {
  id: string
  title: string
  titleEn: string
  project: string
  agent: string
  agentEn: string
  status: 'running' | 'completed' | 'queued'
  updated: string
}

export const workbenchProjects = ['steady-ui', 'agent-hub', 'quant-lab'] as const

export const workbenchSessions: readonly WorkbenchSessionItem[] = [
  {
    id: 'architecture',
    project: 'steady-ui',
    title: '梳理组件主题与样式架构',
    titleEn: 'Streamline package entrypoints & theme architecture',
    age: '3m',
    running: true,
  },
  {
    id: 'visual-parity',
    project: 'steady-ui',
    title: '核对桌面与移动端明暗回归',
    titleEn: 'Verify desktop & mobile light/dark regressions',
    age: '18h',
  },
  {
    id: 'css-entries',
    project: 'steady-ui',
    title: '统一单组件按需 CSS 入口',
    titleEn: 'Consolidate per-component CSS entrypoints',
    age: '1d',
  },
  {
    id: 'agent-timeline',
    project: 'steady-ui',
    title: '补齐 AgentChat 工具卡与时间线',
    titleEn: 'Polish AgentChat tool cards & timeline density',
    age: '2d',
  },
  {
    id: 'approval-flow',
    project: 'agent-hub',
    title: '排查子会话流式审批与焦点恢复',
    titleEn: 'Fix streaming approval draft focus restore',
    age: '3h',
  },
  {
    id: 'tool-latency',
    project: 'agent-hub',
    title: '评估多智能体工具调度延迟',
    titleEn: 'Benchmark multi-agent tool dispatch latency',
    age: '17h',
  },
  {
    id: 'diff-comments',
    project: 'agent-hub',
    title: '检查未提交变更与行内 Diff 评论',
    titleEn: 'Audit uncommitted changes & inline diff comments',
    age: '2d',
  },
  {
    id: 'factor-audit',
    project: 'quant-lab',
    title: '校验四季度因子截面与回测偏差',
    titleEn: 'Audit Q4 factor snapshot & backtest drift',
    age: '6d',
  },
  {
    id: 'calendar-sampling',
    project: 'quant-lab',
    title: '优化日历热图与收益曲线采样',
    titleEn: 'Optimize calendar heatmap & return curve sampling',
    age: '6d',
  },
]

export const workbenchExtraSessions: readonly WorkbenchSessionItem[] = [
  {
    id: 'docs-seo',
    project: 'steady-ui',
    title: '生成静态文档站与 llms.txt 索引',
    titleEn: 'Build static docs site and llms.txt index',
    age: '4d',
  },
  {
    id: 'sandbox-policy',
    project: 'agent-hub',
    title: '整理工作区权限策略与审批边界',
    titleEn: 'Review workspace sandbox policy & approval guards',
    age: '5d',
  },
]

export const workbenchTasks: readonly WorkbenchTaskItem[] = [
  {
    id: 't1',
    title: '发布前独立包与明暗双端视觉回归',
    titleEn: 'Pre-release tarball & light/dark visual regression',
    project: 'steady-ui',
    agent: '前端构建 Agent',
    agentEn: 'Frontend Build Agent',
    status: 'running',
    updated: '3m',
  },
  {
    id: 't2',
    title: '审批弹窗收起后草稿焦点恢复验证',
    titleEn: 'Verify draft focus restore after approval prompt',
    project: 'agent-hub',
    agent: '交互验收 Agent',
    agentEn: 'Interaction QA Agent',
    status: 'completed',
    updated: '3h',
  },
  {
    id: 't3',
    title: '四季度调仓日财务截面一致性复核',
    titleEn: 'Q4 rebalance financial snapshot consistency audit',
    project: 'quant-lab',
    agent: '回测复核 Agent',
    agentEn: 'Backtest Audit Agent',
    status: 'completed',
    updated: '1d',
  },
  {
    id: 't4',
    title: '更新组件 Props 清单与 Agent 选用指南',
    titleEn: 'Refresh component metadata & AI-GUIDE recipes',
    project: 'steady-ui',
    agent: '文档同步 Agent',
    agentEn: 'Docs Sync Agent',
    status: 'queued',
    updated: '2d',
  },
]

const tokensPatch = [
  'diff --git a/packages/studio/src/tokens/tokens.css b/packages/studio/src/tokens/tokens.css',
  '--- a/packages/studio/src/tokens/tokens.css',
  '+++ b/packages/studio/src/tokens/tokens.css',
  '@@ -25,6 +25,9 @@',
  ' .cx-theme {',
  '   --cx-workspace-surface: light-dark(color-mix(in srgb,var(--cx-surface) 96.5%,black),var(--cx-surface));',
  '   --cx-card-surface: light-dark(var(--cx-surface),color-mix(in srgb,var(--cx-surface) 98.2%,white));',
  '+  --cx-workbench-rail: light-dark(#f6f6f6, #141414);',
  '+  --cx-workbench-canvas: light-dark(#ffffff, #181818);',
  '+  --cx-workbench-composer: light-dark(#ffffff, #232428);',
  ' }',
].join('\n')

const workbenchPatch = [
  'diff --git a/packages/studio/src/templates/studio-workbench.tsx b/packages/studio/src/templates/studio-workbench.tsx',
  '--- a/packages/studio/src/templates/studio-workbench.tsx',
  '+++ b/packages/studio/src/templates/studio-workbench.tsx',
  '@@ -14,7 +14,10 @@',
  ' export function SteadyStudioWorkbenchTemplate({ initialTheme = "dark" }) {',
  '-  return <LegacyShell />',
  '+  return (',
  '+    <SteadyTheme theme={theme} className="cx-wb">',
  '+      <WorkbenchSidebar />',
  '+      <SteadyAgentChat density="full" surface="canvas" collapseActivityOnComplete={false} />',
  '+    </SteadyTheme>',
  '+  )',
  ' }',
].join('\n')

const activityPatch = [
  'diff --git a/packages/studio/src/blocks/agent-chat/activity.css b/packages/studio/src/blocks/agent-chat/activity.css',
  '--- a/packages/studio/src/blocks/agent-chat/activity.css',
  '+++ b/packages/studio/src/blocks/agent-chat/activity.css',
  '@@ -412,5 +412,6 @@',
  ' .cx-agent-tool-row {',
  '   display: flex;',
  '   align-items: center;',
  '+  font-variant-numeric: tabular-nums;',
  '   gap: 8px;',
  ' }',
].join('\n')

export const workbenchReviewFiles: readonly ReviewFile[] = [
  {
    path: 'packages/studio/src/tokens/tokens.css',
    lines: [
      { before: '--cx-card-surface: light-dark(var(--cx-surface), color-mix(in srgb, var(--cx-surface) 98.2%, white));', after: '--cx-card-surface: light-dark(var(--cx-surface), color-mix(in srgb, var(--cx-surface) 98.2%, white));' },
      { after: '--cx-workbench-rail: light-dark(#f6f6f6, #141414);' },
      { after: '--cx-workbench-canvas: light-dark(#ffffff, #181818);' },
      { after: '--cx-workbench-composer: light-dark(#ffffff, #232428);' },
    ],
  },
  {
    path: 'packages/studio/src/templates/studio-workbench.tsx',
    lines: [
      { before: 'const activeShell = useLegacyShell()', after: 'const activeShell = useWorkbenchShell({ responsive: true })' },
      { before: 'return <LegacyShell />', after: 'return <SteadyTheme theme={theme} className="cx-wb"><SteadyAgentChat density="full" /></SteadyTheme>' },
    ],
  },
  {
    path: 'packages/studio/src/blocks/agent-chat/activity.css',
    lines: [
      { before: '.cx-agent-tool-row { display: flex; align-items: center; }', after: '.cx-agent-tool-row { display: flex; align-items: center; font-variant-numeric: tabular-nums; }' },
    ],
  },
]

export function getWorkbenchMessages(sessionId: string, isEnglish: boolean): readonly AgentChatMessage[] {
  if (sessionId === 'approval-flow') {
    return [
      {
        id: 'ap-u1',
        role: 'user',
        editable: true,
        content: isEnglish
          ? 'Ensure the approval prompt does not discard or obscure the active composer draft.'
          : '排查一下审批提示弹出时，如何保证不丢失输入框草稿且完成后自动恢复焦点。',
      },
      {
        id: 'ap-a1',
        role: 'assistant',
        engineLabel: 'Studio Agent',
        status: 'completed',
        durationMs: 12400,
        blocks: [
          {
            id: 'ap-t1',
            type: 'tool',
            kind: 'edit',
            name: 'edit_file',
            label: 'Edit File',
            path: 'packages/studio/src/blocks/agent-chat/composer.tsx',
            diff: workbenchPatch,
            diffStats: { added: 14, deleted: 4 },
            status: 'completed',
            durationMs: 9,
          },
          {
            id: 'ap-t2',
            type: 'tool',
            kind: 'command',
            name: 'terminal',
            label: 'Terminal',
            command: 'npm run check:steady-ui-package -- --grep approval',
            result: '7 browser interaction assertions passed\ndraft focus restored in 12ms',
            status: 'completed',
            exitCode: 0,
            durationMs: 3200,
          },
        ],
        content: isEnglish
          ? 'Draft preservation and focus restoration are verified across desktop and mobile viewports. Both `Allow once` and `Deny` restore the previous ProseMirror selection without running host commands.'
          : '已完成审批状态切换与草稿焦点恢复校验。点击「允许一次」或「拒绝」后会自动回到原输入框光标位置，不会丢失未发送草稿。',
      },
    ]
  }

  if (sessionId === 'factor-audit') {
    return [
      {
        id: 'qa-u1',
        role: 'user',
        editable: true,
        content: isEnglish
          ? 'Compare Q4 rebalance excess returns and isolate why the snapshot diverged by 1.7%.'
          : '复核四季度两次月末调仓的超额偏差，确认财务截面是否读到了披露前数据。',
      },
      {
        id: 'qa-a1',
        role: 'assistant',
        engineLabel: 'Studio Agent',
        status: 'completed',
        durationMs: 9800,
        blocks: [
          {
            id: 'qa-t1',
            type: 'tool',
            kind: 'command',
            name: 'terminal',
            label: 'Terminal',
            command: 'npm run backtest -- --from 2026-10-01 --to 2026-12-31 --as-of rebalance',
            result: 'rebalance dates: 3\nannualized excess: 6.9% (baseline 8.6%)\ndrift isolated to reporting date cutoff',
            status: 'completed',
            exitCode: 0,
            durationMs: 4100,
          },
        ],
        content: isEnglish
          ? 'Isolated the 1.7% gap to point-in-time disclosure cutoff. Switching to `asOf(rebalanceDate)` aligns both runs with zero look-ahead leakage.'
          : '已定位差异来源：旧实现按报告期取值，切换为按调仓日可用截面 `asOf(rebalanceDate)` 后，四季度年化超额从 **8.6%** 收敛至 **6.9%**，无未来函数泄露。',
      },
    ]
  }

  return [
    {
      id: 'arch-u1',
      role: 'user',
      editable: true,
      content: isEnglish
        ? 'Slim package entrypoints, align the Studio workbench surfaces, and verify light/dark + mobile regressions.'
        : '精简发布包入口、对齐 Studio 工作台明暗表面层级，并跑完桌面与移动端浏览器回归。',
    },
    {
      id: 'arch-a1',
      role: 'assistant',
      engineLabel: 'Studio Agent',
      status: 'completed',
      durationMs: 18400,
      blocks: [
        {
          id: 'b1',
          type: 'tool',
          kind: 'edit',
          name: 'edit_file',
          label: 'Edit File',
          path: 'packages/studio/src/tokens/tokens.css',
          diff: tokensPatch,
          diffStats: { added: 12, deleted: 4 },
          status: 'completed',
          durationMs: 8,
        },
        {
          id: 'b2',
          type: 'tool',
          kind: 'edit',
          name: 'edit_file',
          label: 'Edit File',
          path: 'packages/studio/src/templates/studio-workbench.tsx',
          diff: workbenchPatch,
          diffStats: { added: 48, deleted: 6 },
          status: 'completed',
          durationMs: 11,
        },
        {
          id: 'b3',
          type: 'tool',
          kind: 'command',
          name: 'terminal',
          label: 'Terminal',
          command: 'npm run check && npm run build:steady-ui',
          result: 'tsc --noEmit: 0 errors\n@steady-ui/studio compiled 214 components (1.09 MB tarball)',
          status: 'completed',
          exitCode: 0,
          durationMs: 3800,
        },
        {
          id: 'b4',
          type: 'tool',
          kind: 'edit',
          name: 'edit_file',
          label: 'Edit File',
          path: 'packages/studio/src/blocks/agent-chat/activity.css',
          diff: activityPatch,
          diffStats: { added: 9, deleted: 3 },
          status: 'completed',
          durationMs: 6,
        },
        {
          id: 'b5',
          type: 'tool',
          kind: 'command',
          name: 'terminal',
          label: 'Terminal',
          command: 'npm run check:templates -- --viewports 1440,390 --themes dark,light',
          result: '48 template, theme and viewport combinations passed (0px overflow).',
          status: 'completed',
          exitCode: 0,
          durationMs: 9200,
        },
        {
          id: 'b6',
          type: 'tool',
          kind: 'command',
          name: 'terminal',
          label: 'Terminal',
          command: 'npm run check:studio-api && npm run check:steady-ui-package',
          result: '24 entries and 214 component signatures verified\nPacked tarball consumer assertions passed.',
          status: 'completed',
          exitCode: 0,
          durationMs: 4400,
        },
        {
          id: 'b7',
          type: 'text',
          text: isEnglish
            ? 'All 14 browser regression checks passed across light/dark themes, 1440px desktop, and 390px mobile. Per-component CSS entries and strict TypeScript declarations remain intact while reducing tarball footprint by 60%.'
            : '修改已通过全部 14 项浏览器回归，覆盖深浅双主题、1440px 桌面端与 390px 移动端布局校验。单组件按需 CSS 与完整类型声明保持不变，发布包体积减少约 60%。',
        },
        {
          id: 'b8',
          type: 'tool',
          kind: 'command',
          name: 'terminal',
          label: 'Terminal',
          command: 'npm run build:docs && npm run check:docs',
          result: 'Built 241 static HTML pages + llms.txt + sitemap.xml (0 broken links).',
          status: 'completed',
          exitCode: 0,
          durationMs: 2100,
        },
        {
          id: 'b9',
          type: 'tool',
          kind: 'edit',
          name: 'edit_file',
          label: 'Edit File',
          path: 'packages/studio/AI-GUIDE.md',
          diff: activityPatch,
          diffStats: { added: 6, deleted: 2 },
          status: 'completed',
          durationMs: 5,
        },
      ],
      content: isEnglish
        ? 'Ready for release verification. Open the right-hand diff panel or click any edited file row above to inspect the full syntax-highlighted patch.'
        : '所有构建与校验均已通过，可点击上方任意编辑记录或右上角变更图标展开完整 Diff 审查面板。',
      fileChanges: [
        { path: 'packages/studio/src/tokens/tokens.css', added: 12, deleted: 4, diff: tokensPatch },
        { path: 'packages/studio/src/templates/studio-workbench.tsx', added: 48, deleted: 6, diff: workbenchPatch },
        { path: 'packages/studio/src/blocks/agent-chat/activity.css', added: 9, deleted: 3, diff: activityPatch },
        { path: 'packages/studio/AI-GUIDE.md', added: 6, deleted: 2, diff: activityPatch },
      ],
    },
  ]
}

export const workbenchEffortsZh = [
  { id: 'low', label: '低' },
  { id: 'medium', label: '中' },
  { id: 'high', label: '高' },
  { id: 'xhigh', label: '超高' },
] as const

export const workbenchEffortsEn = [
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Medium' },
  { id: 'high', label: 'High' },
  { id: 'xhigh', label: 'Extra High' },
] as const

export function getWorkbenchModels(isEnglish: boolean): readonly ComposerModel[] {
  const efforts = isEnglish ? workbenchEffortsEn : workbenchEffortsZh
  return [
    { id: 'sol-6.2', label: '6.2 Sol', efforts, defaultEffort: 'xhigh' },
    { id: 'astra-6.2', label: '6.2 Astra', efforts, defaultEffort: 'high' },
    { id: 'sol-6.1', label: '6.1 Sol', efforts, defaultEffort: 'high' },
    { id: 'nova-5.6', label: '5.6 Nova', efforts, defaultEffort: 'medium' },
  ]
}
