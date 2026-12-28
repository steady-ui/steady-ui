import { useState } from 'react'
import { SteadyMeter } from '../primitives/meter'
import { SteadyTreeView, type SteadyTreeViewNode } from '../primitives/tree-view'
import { SteadyNotificationCenter, type SteadyNotificationCenterItem } from '../blocks/notification-center'
import { SteadyAgentWebSearch, SteadyAgentToolCard, type AgentWebSearchEntry } from '../blocks/agent-chat'
import { SteadyAgentLimitsCard, type SteadyAgentContextSegment, type SteadyAgentUsageLimit } from '../blocks/agent-limits-card'
import { SteadyDataGrid, type SteadyDataGridColumn } from '../primitives/data-grid'
import { SteadyKanbanBoard, type SteadyKanbanLane, type SteadyKanbanTicket } from '../blocks/kanban-board'
import { SteadyEventCalendar, type SteadyCalendarEvent } from '../blocks/event-calendar'
import { SteadyCarousel, SteadyCarouselItem } from '../primitives/carousel'
import { SteadyMediaGallery, type SteadyMediaGalleryItem } from '../blocks/media-gallery'
import { SteadyCard } from '../primitives/studio-layout'
import { SteadyButton } from '../primitives/button'
import { SteadyBadge } from '../primitives/feedback'
import { SteadyExampleStage as Stage } from './demo-stage'

const treeNodes: readonly SteadyTreeViewNode[] = [
  {
    id: 'workspace',
    label: '投研知识库',
    badge: '3 组',
    children: [
      {
        id: 'macro',
        label: '宏观与利率',
        children: [
          { id: 'macro-cn', label: '国内社融与货币政策', description: '月度更新', badge: '12 篇' },
          { id: 'macro-us', label: '美债收益率曲线跟踪', badge: '8 篇' },
        ],
      },
      {
        id: 'equity',
        label: '行业与个股',
        children: [
          { id: 'equity-semi', label: '半导体景气跟踪', badge: '19 篇' },
          { id: 'equity-archive', label: '已归档纪要', disabled: true },
        ],
      },
    ],
  },
  { id: 'watchlist', label: '核心关注清单', description: '共 24 只标的' },
]

const initialNotifications: readonly SteadyNotificationCenterItem[] = [
  {
    id: 'n1',
    category: 'mentions',
    group: '今天',
    title: '林岚 在回测评审 #42 中提到了你',
    description: '建议核对 2× 交易成本压测下小盘因子的换手率上限。',
    timestamp: '5 分钟前',
    unread: true,
    avatar: { name: '林岚' },
    actions: [
      { id: 'open', label: '查看评审', tone: 'solid' },
      { id: 'dismiss', label: '稍后处理', tone: 'outline' },
    ],
  },
  {
    id: 'n2',
    category: 'system',
    group: '今天',
    title: '夜间批量回测已完成',
    description: '12 个候选策略全部通过防泄漏探针，3 个达到晋级标准。',
    timestamp: '38 分钟前',
    unread: true,
    status: 'success',
    actions: [{ id: 'report', label: '打开报告', tone: 'outline' }],
  },
  {
    id: 'n3',
    category: 'system',
    group: '昨天',
    title: '数据源行情同步延迟告警',
    description: '港股分钟线同步延迟超过 45 秒，已自动切换备用线路。',
    timestamp: '昨天 18:20',
    status: 'warning',
  },
]

const searchEntries: readonly AgentWebSearchEntry[] = [
  { id: 'q1', type: 'query', label: 'WAI-ARIA treegrid keyboard navigation pattern' },
  {
    id: 'p1',
    type: 'page',
    label: '阅读 W3C APG Tree View 与 Grid 键盘约定',
    sources: [
      { id: 's1', title: 'Tree View Pattern · W3C APG', url: 'https://www.w3.org/WAI/ARIA/apg/patterns/treeview/', note: '键盘方向键与展开状态' },
      { id: 's2', title: 'Grid Pattern · W3C APG', url: 'https://www.w3.org/WAI/ARIA/apg/patterns/grid/', note: '单元格二维焦点与编辑' },
    ],
  },
  {
    id: 'src',
    type: 'sources',
    label: '整理引用来源',
    sources: [
      { id: 's3', title: 'React Aria Tree', url: 'https://react-spectrum.adobe.com/react-aria/Tree.html', note: '无障碍树原语 API' },
      { id: 's4', title: 'MDN ARIA meter role', url: 'https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Roles/meter_role', note: '容量与上下限语义' },
    ],
  },
]

const contextSegments: readonly SteadyAgentContextSegment[] = [
  { id: 'sys', label: '系统提示与规则', tokens: 6400 },
  {
    id: 'tools',
    label: 'MCP 与内置工具定义',
    tokens: 18200,
    members: [
      { id: 't1', label: '文件与代码检索工具', tokens: 9600 },
      { id: 't2', label: '浏览器自动化工具', tokens: 8600 },
    ],
  },
  { id: 'history', label: '当前会话历史', tokens: 54800 },
  { id: 'deferred', label: '按需技能索引', tokens: 12400, deferred: true },
]

const usageLimits: readonly SteadyAgentUsageLimit[] = [
  { id: 'session', label: '5 小时窗口配额', used: 42, resetsAt: '2 小时 18 分钟后重置' },
  { id: 'weekly', label: '本周深度推理额度', used: 81, resetsAt: '周一 08:00 重置' },
]

export function MeterExample() {
  return <Stage id="meter">
    <div style={{ display: 'grid', gap: 14, width: '100%' }}>
      <SteadyMeter label="索引磁盘容量" value={68} max={100} low={60} high={85} optimum={20} description="建议保持在 85% 以下以留出回测缓存空间。" />
      <SteadyMeter label="内存峰值" value={92} max={100} tone="danger" size="lg" formatValue={(v, m) => `${v} / ${m} GB`} />
      <SteadyMeter
        label="上下文构成"
        max={200}
        sections={[
          { id: 'sys', label: '系统规则', value: 18 },
          { id: 'ctx', label: '代码上下文', value: 64 },
          { id: 'msg', label: '对话轮次', value: 42 },
        ]}
        formatValue={(v, m) => `${v}K / ${m}K`}
      />
    </div>
  </Stage>
}

export function TreeViewExample() {
  const [selected, setSelected] = useState<string[]>(['equity-semi'])
  const [lastAction, setLastAction] = useState('')
  const nodes: readonly SteadyTreeViewNode[] = treeNodes.map(root => root.id === 'workspace' ? {
    ...root,
    trailing: <SteadyButton size="compact" tone="ghost" onClick={() => setLastAction('已新建分组')}>新建</SteadyButton>,
  } : root)
  return <Stage id="tree-view">
    <div style={{ display: 'grid', gap: 8, width: '100%' }}>
      <SteadyTreeView
        label="研究目录树"
        items={nodes}
        defaultExpandedKeys={['workspace', 'macro', 'equity']}
        selectedKeys={selected}
        onSelectionChange={setSelected}
      />
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--cx-secondary)' }}>
        <span>当前选中：{selected.join(', ') || '无'}</span>
        {lastAction && <SteadyBadge tone="info">{lastAction}</SteadyBadge>}
      </div>
    </div>
  </Stage>
}

export function NotificationCenterExample() {
  const [items, setItems] = useState<readonly SteadyNotificationCenterItem[]>(initialNotifications)
  const [log, setLog] = useState('')
  return <Stage id="notification-center">
    <div style={{ display: 'grid', gap: 8, width: '100%', maxWidth: 440 }}>
      <SteadyNotificationCenter
        notifications={items}
        onMarkRead={id => setItems(list => list.map(item => item.id === id ? { ...item, unread: false } : item))}
        onMarkAllRead={() => setItems(list => list.map(item => ({ ...item, unread: false })))}
        onAction={(id, actionId) => setLog(`已触发 ${id} -> ${actionId}`)}
      />
      {log && <div style={{ fontSize: 12, color: 'var(--cx-secondary)' }}>{log}</div>}
    </div>
  </Stage>
}

export function AgentWebSearchExample() {
  return <Stage id="agent-web-search">
    <div style={{ display: 'grid', gap: 12, width: '100%' }}>
      <SteadyAgentWebSearch entries={searchEntries} defaultOpen />
      <SteadyAgentToolCard
        defaultOpen
        tool={{
          type: 'tool',
          name: 'web_search',
          label: '网页检索',
          status: 'completed',
          durationMs: 620,
          args: { query: 'WAI-ARIA treeview keyboard pattern' },
          sources: searchEntries[1].sources,
        }}
      />
    </div>
  </Stage>
}

export function AgentLimitsCardExample() {
  return <Stage id="agent-limits-card">
    <div style={{ width: '100%', maxWidth: 440 }}>
      <SteadyAgentLimitsCard capacity={200000} segments={contextSegments} limits={usageLimits} plan="Studio Pro" defaultExpanded />
    </div>
  </Stage>
}

type GridBudgetRow = { id: string; item: string; team: string; status: string; budget: number; spent: number }
const initialGridRows: GridBudgetRow[] = [
  { id: 'g1', item: '行情数据订阅', team: '投研组', status: '执行中', budget: 48000, spent: 31200 },
  { id: 'g2', item: 'GPU 算力节点', team: '模型组', status: '已审批', budget: 120000, spent: 84500 },
  { id: 'g3', item: '回测存储归档', team: '平台组', status: '待核对', budget: 26000, spent: 19400 },
  { id: 'g4', item: '因子研究外采', team: '投研组', status: '执行中', budget: 35000, spent: 22000 },
]
const gridColumns: readonly SteadyDataGridColumn<GridBudgetRow>[] = [
  { key: 'item', header: '预算项', width: 165, summary: 'count', formatSummary: n => `${n} 项` },
  { key: 'team', header: '团队', width: 112, type: 'select', options: ['投研组', '模型组', '平台组'], filterable: true },
  { key: 'status', header: '状态', width: 108, type: 'select', options: ['待核对', '已审批', '执行中'], filterable: true },
  { key: 'budget', header: '预算 (元)', width: 128, type: 'number', min: 0, summary: 'sum', format: v => `¥${Number(v).toLocaleString('zh-CN')}`, formatSummary: n => `¥${n.toLocaleString('zh-CN')}` },
  { key: 'spent', header: '已支出 (元)', width: 128, type: 'number', min: 0, summary: 'average', format: v => `¥${Number(v).toLocaleString('zh-CN')}`, formatSummary: n => `¥${Math.round(n).toLocaleString('zh-CN')}` },
]

export function DataGridExample() {
  const [rows, setRows] = useState(initialGridRows)
  return <Stage id="data-grid">
    <div style={{ width: '100%' }}>
      <SteadyDataGrid
        label="季度研发预算网格"
        data={rows}
        columns={gridColumns}
        getRowId={row => row.id}
        onDataChange={setRows}
        height={280}
        exportFileName="studio-budget-grid.csv"
      />
    </div>
  </Stage>
}

const kanbanLanes: readonly SteadyKanbanLane[] = [
  { id: 'todo', title: '待处理', tone: 'neutral', limit: 4 },
  { id: 'doing', title: '进行中', tone: 'info', limit: 2 },
  { id: 'done', title: '已完成', tone: 'success' },
]

const initialTickets: readonly SteadyKanbanTicket[] = [
  { id: 't1', code: 'STU-104', title: '补充 DataGrid 粘贴校验回归测试', laneId: 'todo', labels: ['表格', '质量'], assignee: '林岚', priority: 'P1' },
  { id: 't2', code: 'STU-108', title: '接入 AgentWebSearch 来源去重', laneId: 'doing', labels: ['AI 桌面'], assignee: '周川', priority: 'P0' },
  { id: 't3', code: 'STU-102', title: '核对双主题与 390px 窄屏边界', laneId: 'done', labels: ['设计系统'], assignee: '沈越', priority: 'P1' },
]

export function KanbanBoardExample() {
  const [tickets, setTickets] = useState<readonly SteadyKanbanTicket[]>(initialTickets)
  const [opened, setOpened] = useState<string>('')
  return <Stage id="kanban-board">
    <div style={{ display: 'grid', gap: 8, width: '100%' }}>
      <SteadyKanbanBoard
        lanes={kanbanLanes}
        tickets={tickets}
        onOpen={ticket => setOpened(`已打开 ${ticket.code} · ${ticket.title}`)}
        onMove={(id, toLaneId) => setTickets(list => list.map(t => t.id === id ? { ...t, laneId: toLaneId } : t))}
        onAdd={laneId => setTickets(list => [...list, { id: `t-${Date.now()}`, code: `STU-${110 + list.length}`, title: '新研发任务', laneId, assignee: '待分配' }])}
      />
      {opened && <div style={{ fontSize: 12, color: 'var(--cx-secondary)' }}>{opened}</div>}
    </div>
  </Stage>
}

const calendarEvents: readonly SteadyCalendarEvent[] = [
  { id: 'e1', date: '2026-12-08', title: '版本冻结评审', time: '10:00', location: '3F 会议室', tone: 'info', description: '确认 Studio 0.40.0 公开 API 列表与破坏性变更核对。' },
  { id: 'e2', date: '2026-12-17', title: '月度回测复盘', time: '14:00', location: '线上', tone: 'success', description: '复核 Q4 因子贡献与滑点敏感度。' },
  { id: 'e3', date: '2026-12-17', title: '设计系统双主题巡检', time: '16:30', tone: 'warning', description: '检查 1440px 与 390px 明暗模式边界。' },
  { id: 'e4', date: '2026-12-17', title: '发布包消费者验证', time: '19:00', tone: 'neutral', description: '执行 tarball 安装与 NodeNext 严格编译校验。' },
]

export function EventCalendarExample() {
  return <Stage id="event-calendar">
    <div style={{ width: '100%' }}>
      <SteadyEventCalendar events={calendarEvents} initialMonth="2026-12" todayDate="2026-12-17" />
    </div>
  </Stage>
}

export function CarouselExample() {
  return <Stage id="carousel">
    <div style={{ width: '100%', maxWidth: 540 }}>
      <SteadyCarousel label="策略摘要轮播">
        <SteadyCarouselItem>
          <SteadyCard title="动量轮动 · 2026 Q4" meta="夏普 1.84">
            <p style={{ margin: 0, fontSize: 13, color: 'var(--cx-secondary)' }}>按 20 日风险调整动量筛选前 15 只流动性标的，双周再平衡。</p>
          </SteadyCard>
        </SteadyCarouselItem>
        <SteadyCarouselItem>
          <SteadyCard title="低波红利 · 2026 Q4" meta="最大回撤 -5.2%">
            <p style={{ margin: 0, fontSize: 13, color: 'var(--cx-secondary)' }}>结合股息率稳定性与行业中性约束，控制尾部回撤。</p>
          </SteadyCard>
        </SteadyCarouselItem>
        <SteadyCarouselItem>
          <SteadyCard title="质量成长 · 2026 Q4" meta="年化 +18.6%">
            <p style={{ margin: 0, fontSize: 13, color: 'var(--cx-secondary)' }}>追踪 ROE 趋势与自由现金流覆盖率，过滤高估值异常点。</p>
          </SteadyCard>
        </SteadyCarouselItem>
      </SteadyCarousel>
    </div>
  </Stage>
}

const makeSvgSlide = (title: string, accent: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360"><rect width="640" height="360" rx="16" fill="#181a1f"/><rect x="32" y="32" width="576" height="296" rx="12" fill="#20232a" stroke="#313640"/><path d="M64 250 L180 210 L290 226 L410 148 L560 112" fill="none" stroke="${accent}" stroke-width="4" stroke-linecap="round"/><text x="64" y="88" fill="#e5e7eb" font-family="system-ui" font-size="22" font-weight="600">${title}</text></svg>`)}`

const galleryItems: readonly SteadyMediaGalleryItem[] = [
  { id: 'img-1', src: makeSvgSlide('收益曲线快照 · 2026 Q4', '#60a5fa'), title: '收益曲线快照', detail: '1440×810 · 深色工作台', downloadName: 'equity-curve.svg' },
  { id: 'img-2', src: makeSvgSlide('因子暴露热图 · 2026 Q4', '#34d399'), title: '因子暴露热图', detail: '1440×810 · 行业中性', downloadName: 'factor-exposure.svg' },
  { id: 'img-3', src: makeSvgSlide('组合回撤分布 · 2026 Q4', '#f59e0b'), title: '组合回撤分布', detail: '1440×810 · 压测样本', downloadName: 'drawdown.svg' },
]

export function MediaGalleryExample() {
  return <Stage id="media-gallery">
    <div style={{ width: '100%', maxWidth: 560 }}>
      <SteadyMediaGallery title="研究产物图库" items={galleryItems} />
    </div>
  </Stage>
}
