import { SteadyExampleStage } from './demo-stage'
import { SteadyResourceCard } from '../blocks/resource-card'
import { Sparkline } from '../charts/sparkline'
import { Table } from '../primitives/table'

const visits = [984, 1056, 1034, 1180, 1126, 1208, 1286]
const channels = [
  { name: '直接访问', history: [416, 448, 425, 488, 460, 510, 534] },
  { name: '搜索引擎', history: [362, 394, 389, null, 420, 401, 448] },
  { name: '合作推荐', history: [null, null, null, null, null, null, 76] },
  { name: '线下活动', history: [] },
]

export function SparklineExample() {
  return <SteadyExampleStage id="sparkline">
    <SteadyResourceCard className="cx-sparkline-metric">
      <div><span>今日访问量</span><strong>{visits.at(-1)!.toLocaleString('zh-CN')}</strong></div>
      <Sparkline data={visits} width={108} height={34} color="var(--cx-accent, currentColor)" label="近七日访问量，从 984 升至 1,286" />
    </SteadyResourceCard>
    <Table caption="分渠道访问量" captionHidden data={channels} rowKey={row => row.name} columns={[
      { key: 'name', header: '访问来源', render: row => row.name },
      { key: 'latest', header: '今日', align: 'end', render: row => row.history.at(-1) ?? '—' },
      { key: 'trend', header: '近七日走势', align: 'end', render: row =>
        <Sparkline data={row.history} width={88} height={24} color="var(--cx-accent, currentColor)" label={row.name + '近七日走势'} /> },
    ]} />
  </SteadyExampleStage>
}
