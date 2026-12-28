import { Sparkline, Table, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const channels = [
  { name: '直接访问', history: [416, 448, 425, 488, 460, 510, 534] },
  { name: '搜索引擎', history: [362, 394, 389, null, 420, 401, 448] },
  { name: '合作推荐', history: [null, null, null, null, null, null, 76] },
  { name: '线下活动', history: [] },
]

export default function Example() {
  return <Theme windowType="browser">
    <Table caption="分渠道访问量" data={channels} rowKey={row => row.name} columns={[
      { key: 'name', header: '访问来源', render: row => row.name },
      { key: 'latest', header: '今日', align: 'end', render: row => row.history.at(-1) ?? '—' },
      { key: 'trend', header: '近七日走势', align: 'end', render: row =>
        <Sparkline data={row.history} width={88} height={24} label={row.name + '近七日走势'} /> },
    ]} />
  </Theme>
}
