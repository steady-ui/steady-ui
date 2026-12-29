import { useMemo, useState } from 'react'
import {
  Activity,
  BarChart3,
  Bell,
  Clock,
  Database,
  Download,
  Layers,
  Menu,
  Moon,
  Sun,
  Table2,
} from 'lucide-react'
import { useSteadyText } from '../tokens/locale'
import { SteadyTheme, type SteadyThemeMode } from '../tokens/theme'
import { SteadyBadge } from '../primitives/feedback'
import { SteadyButton } from '../primitives/button'
import { SteadyDialog, SteadySegmented } from '../primitives/controls'
import { Table, type TableColumn } from '../primitives/table'
import { CompositeChart } from '../charts/composite-chart'
import { DonutChart } from '../charts/sector-chart'
import { Sparkline } from '../charts/sparkline'
import {
  analyticsChannelsByRange,
  analyticsKpisByRange,
  analyticsServices,
  analyticsTrendByRange,
  type AnalyticsRange,
  type AnalyticsServiceRow,
} from './analytics-dashboard-data'
import './analytics-dashboard.css'

export interface SteadyAnalyticsDashboardTemplateProps {
  initialTheme?: SteadyThemeMode
  backHref?: string
}

/** High-density SaaS & operational analytics dashboard composed from public Studio charts, KPI cards, and Table primitives. */
export function SteadyAnalyticsDashboardTemplate({
  initialTheme = 'dark',
  backHref = '/#steady-ui/templates/analytics-dashboard',
}: SteadyAnalyticsDashboardTemplateProps) {
  const translate = useSteadyText()
  const isEnglish = translate.english

  const [theme, setTheme] = useState<SteadyThemeMode>(initialTheme)
  const [section, setSection] = useState<'overview' | 'funnel' | 'retention' | 'sla'>('overview')
  const [range, setRange] = useState<AnalyticsRange>('30d')
  const [statusFilter, setStatusFilter] = useState<'all' | 'healthy' | 'warning'>('all')
  const [query, setQuery] = useState('')
  const [sortBy, setSortBy] = useState<'throughput' | 'p95Ms'>('throughput')
  const [sortDir, setSortDir] = useState<'descending' | 'ascending'>('descending')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [notice, setNotice] = useState('')

  const kpis = analyticsKpisByRange[range]
  const trend = analyticsTrendByRange[range]
  const channels = useMemo(
    () =>
      analyticsChannelsByRange[range].map((item) => ({
        label: isEnglish ? item.labelEn : item.labelZh,
        value: item.value,
        color: item.color,
      })),
    [range, isEnglish],
  )
  const totalChannelK = channels.reduce((sum, item) => sum + item.value, 0)
  const centerLabel = totalChannelK >= 1000 ? `${(totalChannelK / 1000).toFixed(2)}M` : `${totalChannelK}k`

  const filteredServices = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = analyticsServices.filter((row) => {
      if (statusFilter !== 'all' && row.status !== statusFilter) return false
      if (!q) return true
      return (
        row.nameZh.toLowerCase().includes(q) ||
        row.nameEn.toLowerCase().includes(q) ||
        row.slug.toLowerCase().includes(q)
      )
    })
    return [...list].sort((a, b) => {
      const diff = a[sortBy] - b[sortBy]
      return sortDir === 'ascending' ? diff : -diff
    })
  }, [query, statusFilter, sortBy, sortDir])

  function toggleSort(column: 'throughput' | 'p95Ms') {
    if (sortBy === column) {
      setSortDir((prev) => (prev === 'descending' ? 'ascending' : 'descending'))
    } else {
      setSortBy(column)
      setSortDir('descending')
    }
  }

  const columns: readonly TableColumn<AnalyticsServiceRow>[] = [
    {
      key: 'service',
      header: translate('Service Module', '服务模块'),
      render: (row) => (
        <div className="cx-an-svc-name">
          <strong>{isEnglish ? row.nameEn : row.nameZh}</strong>
          <span className="cx-an-mono cx-an-svc-slug">{row.slug}</span>
        </div>
      ),
    },
    {
      key: 'status',
      header: translate('Status', '运行状态'),
      render: (row) => (
        <SteadyBadge variant={row.status === 'healthy' ? 'success' : 'warning'}>
          {row.status === 'healthy' ? translate('Healthy', '正常') : translate('Spike', '峰值波动')}
        </SteadyBadge>
      ),
    },
    {
      key: 'throughput',
      header: translate('Daily Volume', '日吞吐量'),
      align: 'end',
      sortDirection: sortBy === 'throughput' ? sortDir : undefined,
      onSort: () => toggleSort('throughput'),
      render: (row) => <span className="cx-an-mono">{row.throughput.toLocaleString()}</span>,
    },
    {
      key: 'successRate',
      header: translate('Completion', '完成率进度'),
      render: (row) => (
        <span className="cx-an-meter-cell">
          <span className="cx-an-meter-track" aria-hidden="true">
            <span
              className="cx-an-meter-fill"
              style={{
                width: `${row.successRate}%`,
                background: row.status === 'healthy' ? (row.successRate > 97 ? '#4cc392' : '#5893f8') : '#e6a84c',
              }}
            />
          </span>
          <span className="cx-an-mono">{row.successRate.toFixed(1)}%</span>
        </span>
      ),
    },
    {
      key: 'p95Ms',
      header: translate('P95 Latency', 'P95 耗时'),
      align: 'end',
      sortDirection: sortBy === 'p95Ms' ? sortDir : undefined,
      onSort: () => toggleSort('p95Ms'),
      render: (row) => <span className="cx-an-mono">{row.p95Ms} ms</span>,
    },
    {
      key: 'wow',
      header: translate('WoW', '周环比'),
      align: 'end',
      render: (row) => (
        <span className={`cx-an-mono ${row.wowDelta >= 0 ? 'cx-an-delta-pos' : 'cx-an-delta-neg'}`}>
          {row.wowDelta >= 0 ? `+${row.wowDelta.toFixed(1)}%` : `${row.wowDelta.toFixed(1)}%`}
        </span>
      ),
    },
  ]

  const navContent = (
    <>
      <div className="cx-an-nav-group">
        <div className="cx-an-nav-title">{translate('Analytics', '分析视图')}</div>
        <button
          type="button"
          className="cx-an-nav-btn"
          aria-current={section === 'overview' ? 'page' : undefined}
          onClick={() => {
            setSection('overview')
            setMobileNavOpen(false)
          }}
        >
          <span>
            <BarChart3 aria-hidden="true" />
            {translate('Core Metrics', '核心指标总览')}
          </span>
          <span className="cx-an-nav-meta cx-an-mono">Live</span>
        </button>
        <button
          type="button"
          className="cx-an-nav-btn"
          aria-current={section === 'funnel' ? 'page' : undefined}
          onClick={() => {
            setSection('funnel')
            setMobileNavOpen(false)
          }}
        >
          <span>
            <Layers aria-hidden="true" />
            {translate('Conversion Funnel', '流量与转化漏斗')}
          </span>
          <span className="cx-an-nav-meta cx-an-mono">12</span>
        </button>
        <button
          type="button"
          className="cx-an-nav-btn"
          aria-current={section === 'retention' ? 'page' : undefined}
          onClick={() => {
            setSection('retention')
            setMobileNavOpen(false)
          }}
        >
          <span>
            <Activity aria-hidden="true" />
            {translate('Channel Cohorts', '渠道留存队列')}
          </span>
          <span className="cx-an-nav-meta cx-an-mono">8</span>
        </button>
        <button
          type="button"
          className="cx-an-nav-btn"
          aria-current={section === 'sla' ? 'page' : undefined}
          onClick={() => {
            setSection('sla')
            setMobileNavOpen(false)
          }}
        >
          <span>
            <Clock aria-hidden="true" />
            {translate('Service SLA', '服务 SLA 监控')}
          </span>
          <span className="cx-an-nav-meta cx-an-mono">99.9%</span>
        </button>
      </div>

      <div className="cx-an-nav-group">
        <div className="cx-an-nav-title">{translate('Data Assets', '数据资产')}</div>
        <button
          type="button"
          className="cx-an-nav-btn"
          onClick={() => {
            setStatusFilter('all')
            setMobileNavOpen(false)
          }}
        >
          <span>
            <Table2 aria-hidden="true" />
            {translate('Event Explorer', '多维明细表')}
          </span>
          <span className="cx-an-nav-meta cx-an-mono">48k</span>
        </button>
        <button
          type="button"
          className="cx-an-nav-btn"
          onClick={() => {
            setStatusFilter('warning')
            setMobileNavOpen(false)
          }}
        >
          <span>
            <Bell aria-hidden="true" />
            {translate('Anomaly Alerts', '异常告警记录')}
          </span>
          <span className="cx-an-nav-meta cx-an-mono">1</span>
        </button>
        <button
          type="button"
          className="cx-an-nav-btn"
          onClick={() => {
            setNotice(translate('6 scheduled reports active', '6 项定时报表任务运行中'))
            setMobileNavOpen(false)
          }}
        >
          <span>
            <Database aria-hidden="true" />
            {translate('Scheduled Exports', '定时报表任务')}
          </span>
          <span className="cx-an-nav-meta cx-an-mono">6</span>
        </button>
      </div>
    </>
  )

  return (
    <SteadyTheme theme={theme} className="cx-an" windowType="browser">
      <aside className="cx-an-side" aria-label={translate('Analytics navigation', '分析导航')}>
        <a
          className="cx-an-brand"
          href={backHref}
          aria-label={translate('Back to template details', '返回模板详情')}
          title={translate('Back to template details', '返回模板详情')}
        >
          <span className="cx-an-brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
              <path d="M4.5 3.5H27.5V10.5H11.5V13.2H20.5V17.5H27.5V28.5H4.5V21.5H20.5V18.8H11.5V14.5H4.5V3.5Z" fill="currentColor" />
            </svg>
          </span>
          <span>Steady Studio</span>
          <span className="cx-an-brand-pill">BI</span>
        </a>
        {navContent}
        <footer className="cx-an-side-foot">
          <span>{translate('Source: ClickHouse', '数据源：ClickHouse')}</span>
          <span className="cx-an-mono">2ms</span>
        </footer>
      </aside>

      <main className="cx-an-main" id="main" tabIndex={-1}>
        <header className="cx-an-topbar">
          <div className="cx-an-topbar-left">
            <button
              type="button"
              className="cx-an-icon-btn cx-an-mobile-nav"
              aria-label={translate('Open navigation', '打开导航')}
              onClick={() => setMobileNavOpen(true)}
            >
              <Menu />
            </button>
            <h1>{translate('Business Analytics Console', '业务数据分析后台')}</h1>
            <SteadyBadge variant="success">{translate('Live Sync', '实时同步')}</SteadyBadge>
          </div>

          <div className="cx-an-topbar-right">
            <SteadySegmented
              label={translate('Time range', '时间范围')}
              value={range}
              onChange={(next) => setRange(next as AnalyticsRange)}
              options={[
                { value: '7d', label: translate('7D', '近 7 天') },
                { value: '30d', label: translate('30D', '近 30 天') },
                { value: '90d', label: translate('90D', '近 90 天') },
                { value: '1y', label: translate('1Y', '全年') },
              ]}
            />
            <SteadyButton
              size="compact"
              tone="solid"
              onClick={() => setNotice(translate('Exported CSV snapshot (demo)', '已导出当前范围 CSV 快照（本地示例）'))}
            >
              <Download size={13} aria-hidden="true" />
              {translate('Export', '导出报表')}
            </SteadyButton>
            <button
              type="button"
              className="cx-an-icon-btn"
              aria-label={theme === 'dark' ? translate('Switch to light', '切换为浅色') : translate('Switch to dark', '切换为深色')}
              title={theme === 'dark' ? translate('Switch to light', '切换为浅色') : translate('Switch to dark', '切换为深色')}
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            >
              {theme === 'dark' ? <Sun /> : <Moon />}
            </button>
          </div>
        </header>

        <div className="cx-an-body">
          <section className="cx-an-kpi-grid" aria-label={translate('Key metrics', '核心指标')}>
            {kpis.map((kpi) => (
              <article key={kpi.id} className="cx-an-card">
                <div className="cx-an-kpi-top">
                  <span className="cx-an-kpi-label">{isEnglish ? kpi.labelEn : kpi.labelZh}</span>
                  <SteadyBadge variant={kpi.deltaTone === 'positive' ? 'success' : 'warning'}>{kpi.delta}</SteadyBadge>
                </div>
                <div className="cx-an-kpi-row">
                  <strong className="cx-an-kpi-value">{kpi.value}</strong>
                  <Sparkline data={kpi.sparkline} width={74} height={24} color={kpi.color} strokeWidth={1.8} />
                </div>
                <p className="cx-an-kpi-caption">{isEnglish ? kpi.captionEn : kpi.captionZh}</p>
              </article>
            ))}
          </section>

          <section className="cx-an-charts-row" aria-label={translate('Trend and channel breakdown', '趋势与渠道分布')}>
            <CompositeChart
              title={translate('Traffic & Completion Trend (k)', '流量趋势与任务完成量（千次）')}
              data={trend}
              xKey="day"
              height={240}
              series={[
                { key: 'aiTriggered', label: translate('AI Assisted', 'AI 辅助触发'), mark: 'bar', color: '#9b7ef5', unit: 'k', digits: 1 },
                { key: 'requests', label: translate('Total Requests', '总请求量'), mark: 'line', color: '#5893f8', unit: 'k', digits: 1 },
                { key: 'completed', label: translate('Completed', '成功完成'), mark: 'line', color: '#4cc392', unit: 'k', digits: 1 },
              ]}
            />

            <article className="cx-an-card cx-an-chart-card">
              <div className="cx-an-card-head">
                <h2>{translate('Channel Share', '渠道流量占比')}</h2>
                <span className="cx-an-card-meta cx-an-mono">{range.toUpperCase()}</span>
              </div>
              <div className="cx-an-donut-host">
                <DonutChart
                  label={translate('Channel traffic share', '渠道流量占比')}
                  data={channels}
                  size={168}
                  thickness={22}
                  padAngle={2}
                  chartLabel={centerLabel}
                  formatValue={(val) => `${val}k`}
                />
              </div>
            </article>
          </section>

          <section className="cx-an-card" aria-label={translate('Service module details', '核心业务模块明细')}>
            <div className="cx-an-card-head">
              <div>
                <h2>{translate('Core Service Modules', '核心业务模块明细')}</h2>
                {notice && (
                  <span className="cx-an-card-meta" role="status">
                    {notice}
                  </span>
                )}
              </div>
              <div className="cx-an-table-tools">
                <SteadySegmented
                  label={translate('Status filter', '状态筛选')}
                  value={statusFilter}
                  onChange={(val) => setStatusFilter(val as 'all' | 'healthy' | 'warning')}
                  options={[
                    { value: 'all', label: translate('All', '全部') },
                    { value: 'healthy', label: translate('Healthy', '正常') },
                    { value: 'warning', label: translate('Spike', '波动') },
                  ]}
                />
                <input
                  type="search"
                  className="cx-an-search"
                  value={query}
                  onChange={(event) => setQuery(event.currentTarget.value)}
                  placeholder={translate('Filter services…', '搜索服务模块…')}
                  aria-label={translate('Filter services', '搜索服务模块')}
                />
              </div>
            </div>
            <div className="cx-an-table-wrap">
              <Table
                caption={translate('Core service module metrics', '核心业务模块指标明细')}
                captionHidden
                data={filteredServices}
                columns={columns}
                rowKey={(row) => row.id}
                density="compact"
              />
            </div>
          </section>
        </div>
      </main>

      <SteadyDialog
        title={translate('Analytics navigation', '分析导航')}
        open={mobileNavOpen}
        onOpenChange={setMobileNavOpen}
      >
        {navContent}
      </SteadyDialog>
    </SteadyTheme>
  )
}
