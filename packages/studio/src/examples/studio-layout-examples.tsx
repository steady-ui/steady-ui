import { useState } from 'react'
import { SteadyExampleStage as Stage } from './demo-stage'
import { SteadyBadge } from '../primitives/feedback'
import { SteadyButton, SteadySearchField } from '../primitives/forms'
import { SteadySegmented } from '../primitives/controls'
import { SteadyBreadcrumbs } from '../primitives/breadcrumbs'
import { Sparkline } from '../charts/sparkline'
import { SteadyCard, SteadyFilterBar, SteadyPageHeader, SteadyPageShell, SteadyStatCard, SteadyStatGrid } from '../primitives/studio-layout'

export function PageShellExample() {
  const [range, setRange] = useState('7d')
  return (
    <Stage id="page-shell">
      <SteadyPageShell
        embedded
        maxWidth="default"
        header={
          <SteadyPageHeader
            eyebrow={<SteadyBreadcrumbs items={[{ label: '工作台', href: '#steady-ui/components' }, { label: '运行概览' }]} />}
            title="模型调度概览"
            badge={<SteadyBadge tone="success">正常</SteadyBadge>}
            description="页面骨架自动约束工作台底布、留白、最大宽度与区块节奏。"
            actions={<SteadyButton tone="solid" size="compact">新建任务</SteadyButton>}
          />
        }
        footer={<span>数据更新时间：2026-12-01 19:30</span>}
      >
        <SteadyFilterBar
          actions={<SteadyButton tone="ghost" size="compact" onClick={() => setRange('7d')}>重置</SteadyButton>}
        >
          <SteadySegmented
            label="统计周期"
            value={range}
            onChange={setRange}
            options={[{ value: '24h', label: '24 小时' }, { value: '7d', label: '近 7 天' }, { value: '30d', label: '近 30 天' }]}
          />
        </SteadyFilterBar>
        <SteadyStatGrid columns={3}>
          <SteadyStatCard label="活跃任务" value="128" delta="+14.2%" deltaTone="positive" caption="较上一周期" />
          <SteadyStatCard label="平均延迟" value="412 ms" delta="-18 ms" deltaTone="positive" caption="P50 首字响应" />
          <SteadyStatCard label="失败率" value="0.38%" delta="+0.06%" deltaTone="negative" caption="近 24 小时" />
        </SteadyStatGrid>
      </SteadyPageShell>
    </Stage>
  )
}

export function PageHeaderExample() {
  return (
    <Stage id="page-header">
      <SteadyPageHeader
        eyebrow={<SteadyBreadcrumbs items={[{ label: '策略中心', href: '#steady-ui/components' }, { label: '因子回测' }]} />}
        title="多因子周频回测"
        badge={<SteadyBadge tone="neutral">v2.4</SteadyBadge>}
        description="锁定标题字号、说明宽度与操作区右对齐，窄屏自动换行而不挤压标题。"
        actions={
          <>
            <SteadyButton tone="outline" size="compact">导出报告</SteadyButton>
            <SteadyButton tone="solid" size="compact">运行回测</SteadyButton>
          </>
        }
      />
    </Stage>
  )
}

export function CardExample() {
  const [view, setView] = useState('summary')
  const [query, setQuery] = useState('')
  return (
    <Stage id="card">
      <div style={{ display: 'grid', gap: 14, width: '100%' }}>
        <SteadyCard
          title="默认卡片（Card）"
          meta="2026-12-14 · 12 项"
          actions={
            <>
              <SteadySearchField value={query} onChange={setQuery} placeholder="筛选明细" />
              <SteadySegmented
                label="卡片视图"
                value={view}
                onChange={setView}
                options={[{ value: 'summary', label: '摘要' }, { value: 'detail', label: '明细' }]}
              />
            </>
          }
          footer={<span>当前视图：{view === 'summary' ? '核心指标摘要' : '逐项字段明细'}</span>}
        >
          <p style={{ margin: 0, fontSize: 13, color: 'var(--cx-muted)', lineHeight: 1.6 }}>
            {view === 'summary'
              ? '短元信息通过 meta 与标题单行排布，轻量搜索与操作直接放进 actions，不额外叠出多行表头。'
              : '正文区域自动继承统一内边距，深浅模式下边界克制清晰。'}
          </p>
        </SteadyCard>
        <SteadyCard tone="elevated" padding="compact" title="浮层强调卡（elevated）" meta="仅用于浮起说明或高亮操作区">
          <span style={{ fontSize: 12.5, color: 'var(--cx-muted)' }}>使用 --cx-elevated 与轻量阴影。</span>
        </SteadyCard>
      </div>
    </Stage>
  )
}

export function FilterBarExample() {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  return (
    <Stage id="filter-bar">
      <SteadyFilterBar
        framed
        actions={
          <SteadyButton tone="ghost" size="compact" onClick={() => { setQuery(''); setStatus('all') }}>
            清空筛选
          </SteadyButton>
        }
      >
        <SteadySearchField value={query} onChange={setQuery} placeholder="搜索任务名或标的代码…" />
        <SteadySegmented
          label="状态筛选"
          value={status}
          onChange={setStatus}
          options={[{ value: 'all', label: '全部' }, { value: 'running', label: '运行中' }, { value: 'done', label: '已完成' }]}
        />
      </SteadyFilterBar>
    </Stage>
  )
}

export function StatCardExample() {
  return (
    <Stage id="stat-card">
      <SteadyStatGrid columns={3}>
        <SteadyStatCard
          label="总净值（CNY）"
          value="175,040.91"
          delta="+13.8%"
          deltaTone="positive"
          caption="年初至今累计收益"
          footer={<Sparkline data={[148, 152, 150, 159, 166, 171, 175]} label="净值走势" height={28} />}
        />
        <SteadyStatCard
          label="最大回撤"
          value="-4.12%"
          delta="-0.45%"
          deltaTone="negative"
          caption="近 90 个交易日"
          footer={<Sparkline data={[-1.2, -1.8, -2.5, -3.9, -4.12, -3.1, -2.6]} label="回撤走势" height={28} />}
        />
        <SteadyStatCard
          label="夏普比率"
          value="2.18"
          delta="稳健"
          deltaTone="neutral"
          caption="无风险利率 2.0%"
        />
      </SteadyStatGrid>
    </Stage>
  )
}
