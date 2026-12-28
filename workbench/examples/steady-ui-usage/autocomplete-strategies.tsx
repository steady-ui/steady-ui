import { useState } from 'react'
import { Autocomplete, Table, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const strategies = [
  { name: '质量与动量', market: 'A股' },
  { name: 'ETF 相对强弱', market: 'ETF' },
  { name: '行业轮动', market: 'A股' },
]

export default function Example() {
  const [query, setQuery] = useState('')
  const visible = strategies.filter(row => (row.name + ' ' + row.market).toLowerCase().includes(query.trim().toLowerCase()))
  return <Theme windowType="browser">
    <Autocomplete label="搜索策略" placeholder="策略名称或市场" value={query} onChange={setQuery}
      options={strategies.flatMap(row => [row.name, row.market])} />
    <Table caption="策略" data={visible} rowKey={row => row.name} columns={[
      { key: 'name', header: '策略', render: row => row.name },
      { key: 'market', header: '市场', render: row => row.market },
    ]} />
  </Theme>
}
