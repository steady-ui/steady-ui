export type AnalyticsRange = '7d' | '30d' | '90d' | '1y'

export interface AnalyticsKpi {
  id: string
  labelZh: string
  labelEn: string
  value: string
  delta: string
  deltaTone: 'positive' | 'warning'
  captionZh: string
  captionEn: string
  color: string
  sparkline: readonly number[]
}

export interface AnalyticsTrendPoint {
  day: string
  requests: number
  completed: number
  aiTriggered: number
}

export interface AnalyticsChannelItem {
  labelZh: string
  labelEn: string
  value: number
  color: string
}

export interface AnalyticsServiceRow {
  id: string
  nameZh: string
  nameEn: string
  slug: string
  status: 'healthy' | 'warning'
  throughput: number
  successRate: number
  p95Ms: number
  wowDelta: number
}

export const analyticsKpisByRange: Record<AnalyticsRange, readonly AnalyticsKpi[]> = {
  '7d': [
    {
      id: 'throughput',
      labelZh: '日均事件吞吐',
      labelEn: 'Daily Throughput',
      value: '364,280',
      delta: '+11.8%',
      deltaTone: 'positive',
      captionZh: '较上周同期增加 38,420 次',
      captionEn: '+38,420 vs prior 7d',
      color: '#5893f8',
      sparkline: [42, 46, 44, 51, 55, 58, 63],
    },
    {
      id: 'conversion',
      labelZh: '端到端完成率',
      labelEn: 'Completion Rate',
      value: '97.12%',
      delta: '+1.4%',
      deltaTone: 'positive',
      captionZh: '核心链路连续 7 日达标',
      captionEn: 'SLA met for 7 consecutive days',
      color: '#4cc392',
      sparkline: [94, 95, 95.4, 96, 96.3, 96.8, 97.1],
    },
    {
      id: 'latency',
      labelZh: 'P95 响应耗时',
      labelEn: 'P95 Latency',
      value: '268 ms',
      delta: '-9.5%',
      deltaTone: 'positive',
      captionZh: 'P50 中位耗时 112 ms',
      captionEn: 'P50 median 112 ms',
      color: '#9b7ef5',
      sparkline: [320, 310, 305, 294, 286, 275, 268],
    },
    {
      id: 'workspaces',
      labelZh: '周活跃工作区',
      labelEn: 'Active Workspaces',
      value: '4,920',
      delta: '+6.2%',
      deltaTone: 'warning',
      captionZh: '次周留存 91.4%',
      captionEn: 'Weekly retention 91.4%',
      color: '#e6a84c',
      sparkline: [41, 43, 42, 45, 47, 48, 50],
    },
  ],
  '30d': [
    {
      id: 'throughput',
      labelZh: '日均事件吞吐',
      labelEn: 'Daily Throughput',
      value: '1,482,910',
      delta: '+18.4%',
      deltaTone: 'positive',
      captionZh: '较上月同期增加 230,412 次',
      captionEn: '+230,412 vs prior 30d',
      color: '#5893f8',
      sparkline: [32, 36, 35, 44, 42, 53, 59],
    },
    {
      id: 'conversion',
      labelZh: '端到端完成率',
      labelEn: 'Completion Rate',
      value: '96.84%',
      delta: '+2.6%',
      deltaTone: 'positive',
      captionZh: '核心链路连续 14 日达标',
      captionEn: 'SLA met for 14 consecutive days',
      color: '#4cc392',
      sparkline: [91, 92.5, 93.2, 94.1, 95.3, 96.1, 96.8],
    },
    {
      id: 'latency',
      labelZh: 'P95 响应耗时',
      labelEn: 'P95 Latency',
      value: '284 ms',
      delta: '-14.2%',
      deltaTone: 'positive',
      captionZh: 'P50 中位耗时 118 ms',
      captionEn: 'P50 median 118 ms',
      color: '#9b7ef5',
      sparkline: [358, 342, 336, 318, 304, 292, 284],
    },
    {
      id: 'workspaces',
      labelZh: '月度活跃工作区',
      labelEn: 'Active Workspaces',
      value: '12,640',
      delta: '+4.8%',
      deltaTone: 'warning',
      captionZh: '次月留存 89.2% · 净留存 124%',
      captionEn: 'Retention 89.2% · NRR 124%',
      color: '#e6a84c',
      sparkline: [38, 41, 40, 47, 46, 52, 56],
    },
  ],
  '90d': [
    {
      id: 'throughput',
      labelZh: '季度累计吞吐',
      labelEn: 'Quarterly Events',
      value: '4.38M',
      delta: '+24.1%',
      deltaTone: 'positive',
      captionZh: '峰值单日 62.4k 次',
      captionEn: 'Peak day 62.4k events',
      color: '#5893f8',
      sparkline: [24, 29, 34, 38, 45, 51, 58],
    },
    {
      id: 'conversion',
      labelZh: '端到端完成率',
      labelEn: 'Completion Rate',
      value: '96.40%',
      delta: '+3.1%',
      deltaTone: 'positive',
      captionZh: '季度平均无降级',
      captionEn: 'Zero critical degradations',
      color: '#4cc392',
      sparkline: [90, 91.8, 93, 94.2, 95, 95.8, 96.4],
    },
    {
      id: 'latency',
      labelZh: 'P95 响应耗时',
      labelEn: 'P95 Latency',
      value: '296 ms',
      delta: '-19.4%',
      deltaTone: 'positive',
      captionZh: '缓存命中率提升至 86%',
      captionEn: 'Cache hit ratio 86%',
      color: '#9b7ef5',
      sparkline: [385, 368, 350, 334, 318, 304, 296],
    },
    {
      id: 'workspaces',
      labelZh: '季活跃工作区',
      labelEn: 'Active Workspaces',
      value: '28,450',
      delta: '+12.9%',
      deltaTone: 'positive',
      captionZh: '付费团队占比 34.8%',
      captionEn: '34.8% team seats',
      color: '#e6a84c',
      sparkline: [26, 30, 34, 39, 43, 49, 54],
    },
  ],
  '1y': [
    {
      id: 'throughput',
      labelZh: '年度事件吞吐',
      labelEn: 'Annual Events',
      value: '16.92M',
      delta: '+61.2%',
      deltaTone: 'positive',
      captionZh: '全年可用性 99.96%',
      captionEn: 'Annual uptime 99.96%',
      color: '#5893f8',
      sparkline: [14, 20, 27, 35, 44, 52, 64],
    },
    {
      id: 'conversion',
      labelZh: '年度平均完成率',
      labelEn: 'Annual Completion',
      value: '96.15%',
      delta: '+4.9%',
      deltaTone: 'positive',
      captionZh: '全链路自动重试覆盖',
      captionEn: 'Auto-recovery enabled',
      color: '#4cc392',
      sparkline: [88, 90, 91.5, 93, 94.4, 95.3, 96.1],
    },
    {
      id: 'latency',
      labelZh: 'P95 响应耗时',
      labelEn: 'P95 Latency',
      value: '302 ms',
      delta: '-28.6%',
      deltaTone: 'positive',
      captionZh: '较年初下降 121 ms',
      captionEn: '-121 ms since Jan',
      color: '#9b7ef5',
      sparkline: [423, 400, 378, 356, 334, 315, 302],
    },
    {
      id: 'workspaces',
      labelZh: '累计活跃工作区',
      labelEn: 'Total Workspaces',
      value: '64,200',
      delta: '+48.5%',
      deltaTone: 'positive',
      captionZh: '年度净留存 129%',
      captionEn: 'Annual NRR 129%',
      color: '#e6a84c',
      sparkline: [18, 25, 31, 39, 47, 56, 65],
    },
  ],
}

export const analyticsTrendByRange: Record<AnalyticsRange, readonly AnalyticsTrendPoint[]> = {
  '7d': [
    { day: '12-23', requests: 44.2, completed: 42.6, aiTriggered: 18.4 },
    { day: '12-24', requests: 46.8, completed: 45.1, aiTriggered: 20.1 },
    { day: '12-25', requests: 45.5, completed: 44.0, aiTriggered: 19.6 },
    { day: '12-26', requests: 50.4, completed: 48.9, aiTriggered: 22.8 },
    { day: '12-27', requests: 52.9, completed: 51.4, aiTriggered: 24.2 },
    { day: '12-28', requests: 55.6, completed: 54.1, aiTriggered: 26.5 },
    { day: '12-29', requests: 58.2, completed: 56.8, aiTriggered: 28.1 },
  ],
  '30d': [
    { day: '12-01', requests: 31.4, completed: 29.8, aiTriggered: 12.6 },
    { day: '12-04', requests: 34.8, completed: 33.1, aiTriggered: 14.2 },
    { day: '12-07', requests: 36.2, completed: 34.6, aiTriggered: 15.1 },
    { day: '12-10', requests: 41.5, completed: 39.8, aiTriggered: 18.4 },
    { day: '12-13', requests: 40.2, completed: 38.7, aiTriggered: 17.6 },
    { day: '12-16', requests: 46.9, completed: 45.3, aiTriggered: 21.5 },
    { day: '12-19', requests: 49.4, completed: 47.8, aiTriggered: 23.2 },
    { day: '12-21', requests: 54.8, completed: 53.2, aiTriggered: 26.8 },
    { day: '12-24', requests: 51.6, completed: 50.1, aiTriggered: 24.9 },
    { day: '12-27', requests: 56.4, completed: 54.9, aiTriggered: 28.4 },
    { day: '12-29', requests: 59.2, completed: 57.7, aiTriggered: 30.6 },
  ],
  '90d': [
    { day: '10-05', requests: 26.4, completed: 24.9, aiTriggered: 9.8 },
    { day: '10-20', requests: 30.8, completed: 29.2, aiTriggered: 11.9 },
    { day: '11-04', requests: 35.6, completed: 34.0, aiTriggered: 14.8 },
    { day: '11-19', requests: 42.1, completed: 40.4, aiTriggered: 18.6 },
    { day: '12-04', requests: 48.5, completed: 46.8, aiTriggered: 22.4 },
    { day: '12-19', requests: 54.8, completed: 53.2, aiTriggered: 26.8 },
    { day: '12-29', requests: 59.2, completed: 57.7, aiTriggered: 30.6 },
  ],
  '1y': [
    { day: '2026-02', requests: 18.2, completed: 17.0, aiTriggered: 6.4 },
    { day: '2026-04', requests: 24.6, completed: 23.2, aiTriggered: 9.2 },
    { day: '2026-06', requests: 31.8, completed: 30.3, aiTriggered: 12.8 },
    { day: '2026-08', requests: 39.4, completed: 37.8, aiTriggered: 16.9 },
    { day: '2026-10', requests: 47.6, completed: 45.9, aiTriggered: 21.8 },
    { day: '2026-12', requests: 59.2, completed: 57.7, aiTriggered: 30.6 },
  ],
}

export const analyticsChannelsByRange: Record<AnalyticsRange, readonly AnalyticsChannelItem[]> = {
  '7d': [
    { labelZh: 'API 网关', labelEn: 'API Gateway', value: 152, color: '#5893f8' },
    { labelZh: '桌面工作台', labelEn: 'Studio Desktop', value: 108, color: '#4cc392' },
    { labelZh: 'Web 控制台', labelEn: 'Web Console', value: 68, color: '#9b7ef5' },
    { labelZh: '定时调度', labelEn: 'Scheduled Jobs', value: 36, color: '#e6a84c' },
  ],
  '30d': [
    { labelZh: 'API 网关', labelEn: 'API Gateway', value: 622, color: '#5893f8' },
    { labelZh: '桌面工作台', labelEn: 'Studio Desktop', value: 431, color: '#4cc392' },
    { labelZh: 'Web 控制台', labelEn: 'Web Console', value: 280, color: '#9b7ef5' },
    { labelZh: '定时调度', labelEn: 'Scheduled Jobs', value: 149, color: '#e6a84c' },
  ],
  '90d': [
    { labelZh: 'API 网关', labelEn: 'API Gateway', value: 1840, color: '#5893f8' },
    { labelZh: '桌面工作台', labelEn: 'Studio Desktop', value: 1290, color: '#4cc392' },
    { labelZh: 'Web 控制台', labelEn: 'Web Console', value: 820, color: '#9b7ef5' },
    { labelZh: '定时调度', labelEn: 'Scheduled Jobs', value: 430, color: '#e6a84c' },
  ],
  '1y': [
    { labelZh: 'API 网关', labelEn: 'API Gateway', value: 7120, color: '#5893f8' },
    { labelZh: '桌面工作台', labelEn: 'Studio Desktop', value: 4980, color: '#4cc392' },
    { labelZh: 'Web 控制台', labelEn: 'Web Console', value: 3140, color: '#9b7ef5' },
    { labelZh: '定时调度', labelEn: 'Scheduled Jobs', value: 1680, color: '#e6a84c' },
  ],
}

export const analyticsServices: readonly AnalyticsServiceRow[] = [
  {
    id: 'agent-runtime',
    nameZh: '智能体对话编排',
    nameEn: 'Agent Orchestration',
    slug: 'agent-runtime',
    status: 'healthy',
    throughput: 518420,
    successRate: 98.4,
    p95Ms: 246,
    wowDelta: 21.5,
  },
  {
    id: 'query-gateway',
    nameZh: '实时数据查询引擎',
    nameEn: 'Realtime Query Gateway',
    slug: 'query-gateway',
    status: 'healthy',
    throughput: 412090,
    successRate: 96.9,
    p95Ms: 192,
    wowDelta: 12.4,
  },
  {
    id: 'diff-indexer',
    nameZh: '代码审查与 Diff 索引',
    nameEn: 'Code Diff Indexer',
    slug: 'diff-indexer',
    status: 'healthy',
    throughput: 298740,
    successRate: 99.1,
    p95Ms: 318,
    wowDelta: 8.7,
  },
  {
    id: 'notes-vector',
    nameZh: '知识归档与向量检索',
    nameEn: 'Notes Vector Search',
    slug: 'notes-vector',
    status: 'warning',
    throughput: 253660,
    successRate: 91.6,
    p95Ms: 405,
    wowDelta: -3.1,
  },
]
