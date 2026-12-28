import { Table, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const positions = [
  { symbol: 'DEMO-A', name: '星河软件', shares: 200, price: 18.5 },
  { symbol: 'DEMO-B', name: '北辰装备', shares: 100, price: 26 },
]

export default function Example() {
  return <Theme windowType="browser">
    <Table caption="持仓明细" data={positions} rowKey={p => p.symbol} columns={[
      { key: 'stock', header: '标的', render: p => p.name },
      { key: 'shares', header: '持仓数量', render: p => p.shares, align: 'end' },
      { key: 'value', header: '持仓市值', render: p => (p.shares * p.price).toFixed(2) + ' 元', align: 'end' },
    ]} />
  </Theme>
}
