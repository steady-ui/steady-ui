import { useState } from 'react'
import { Badge, Breadcrumbs, Button, FilterBar, PageHeader, PageShell, Segmented, StatCard, StatGrid, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [range, setRange] = useState('7d')
  return (
    <Theme theme="light" preset="studio">
      <PageShell
        maxWidth="default"
        header={
          <PageHeader
            eyebrow={<Breadcrumbs items={[{ label: '工作台', href: '#home' }, { label: '运行概览' }]} />}
            title="模型调度概览"
            badge={<Badge tone="success">正常</Badge>}
            description="页面骨架自动约束工作台底布、留白、最大宽度与区块节奏。"
            actions={<Button tone="solid" size="compact">新建任务</Button>}
          />
        }
        footer={<span>数据更新时间：2026-12-01 19:30</span>}
      >
        <FilterBar actions={<Button tone="ghost" size="compact" onClick={() => setRange('7d')}>重置</Button>}>
          <Segmented
            label="统计周期"
            value={range}
            onChange={setRange}
            options={[{ value: '24h', label: '24 小时' }, { value: '7d', label: '近 7 天' }, { value: '30d', label: '近 30 天' }]}
          />
        </FilterBar>
        <StatGrid columns={3}>
          <StatCard label="活跃任务" value="128" delta="+14.2%" deltaTone="positive" caption="较上一周期" />
          <StatCard label="平均延迟" value="412 ms" delta="-18 ms" deltaTone="positive" caption="P50 首字响应" />
          <StatCard label="失败率" value="0.38%" delta="+0.06%" deltaTone="negative" caption="近 24 小时" />
        </StatGrid>
      </PageShell>
    </Theme>
  )
}
