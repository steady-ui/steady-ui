import { useState } from 'react'
import { Pagination, Select, Table, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const trades = [
  { id: 'T1', time: '09:35', name: '星河软件', side: '买入', shares: 200 },
  { id: 'T2', time: '10:12', name: '北辰装备', side: '卖出', shares: 100 },
  { id: 'T3', time: '13:20', name: '远山数据', side: '买入', shares: 300 },
]
const pageSize = 2

export default function Example() {
  const [page, setPage] = useState(1)
  const [side, setSide] = useState('全部')
  const rows = trades.filter(t => side === '全部' || t.side === side)
  return <Theme windowType="browser">
    <Select label="交易方向" value={side} onChange={next => { setSide(next); setPage(1) }}
      options={['全部', '买入', '卖出'].map(value => ({ value, label: value }))} />
    <Table caption="成交记录" rowKey={t => t.id} data={rows.slice((page - 1) * pageSize, page * pageSize)}
      columns={[
        { key: 'time', header: '成交时间', render: t => t.time },
        { key: 'name', header: '标的', render: t => t.name },
        { key: 'side', header: '方向', render: t => t.side },
        { key: 'shares', header: '成交数量', render: t => t.shares, align: 'end' },
      ]} />
    <Pagination label="成交记录分页" total={Math.ceil(rows.length / pageSize)} value={page} onChange={setPage} />
  </Theme>
}
