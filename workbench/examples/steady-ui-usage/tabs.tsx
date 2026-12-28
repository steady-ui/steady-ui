import { Table, Tabs, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const orders = Array.from({ length: 14 }, (_, i) => ({ id: i + 1, label: '订单 ' + (i + 1) }))

export default function Example() {
  return <Theme windowType="browser">
    <Tabs label="订单视图" items={[
      { value: 'pending', label: '待处理', content: <Table caption="待确认" data={orders} rowKey={row => row.id}
        columns={[{ key: 'order', header: '订单编号', render: row => row.label }]} /> },
      { value: 'done', label: '已完成', content: <p>订单 B · 已结算</p> },
    ]} />
  </Theme>
}
