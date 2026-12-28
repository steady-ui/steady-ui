import { useState } from 'react'
import { Autocomplete, Select, Table, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const positions = [
  { account: '主账户', symbol: 'XH', name: '星河科技' },
  { account: '主账户', symbol: 'SL', name: '松岭能源' },
  { account: '长期账户', symbol: 'HZ', name: '海舟制造' },
]

export default function Example() {
  const [account, setAccount] = useState('')
  const [query, setQuery] = useState('')
  const holdings = positions.filter(row => !account || row.account === account)
  const visible = holdings.filter(row => (row.name + ' ' + row.symbol).toLowerCase().includes(query.trim().toLowerCase()))
  return <Theme windowType="browser">
    <Select label="账户" value={account} onChange={setAccount}
      options={['', '主账户', '长期账户'].map(value => ({ value, label: value || '全部账户' }))} />
    <Autocomplete label="筛选标的" placeholder="名称或代码" value={query} onChange={setQuery}
      options={holdings.map(row => ({ value: row.symbol, label: row.name + ' · ' + row.symbol }))} />
    <Table caption="持仓" data={visible} rowKey={row => row.symbol} columns={[
      { key: 'name', header: '标的', render: row => row.name },
      { key: 'account', header: '账户', render: row => row.account },
    ]} />
  </Theme>
}
