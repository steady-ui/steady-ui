import { useState } from 'react'
import { SteadyButton } from '../primitives/button'
import { Drawer } from '../primitives/drawer'
import { Tabs } from '../primitives/tabs'
import { SteadyExampleStage as Stage } from './demo-stage'
import { SteadyInput } from '../primitives/forms'

export function DrawerExample() {
  const [query, setQuery] = useState('')
  return <Stage id="drawer">
    <Drawer title="筛选" trigger={<SteadyButton type="button">筛选</SteadyButton>}>
      <SteadyInput label="标的" placeholder="名称或代码" value={query} onChange={e => setQuery(e.target.value)} />
    </Drawer>
  </Stage>
}

export function TabsExample() {
  return <Stage id="tabs"><Tabs label="订单视图" items={[
    { value: 'pending', label: '待处理', content: '订单 A · 待确认' },
    { value: 'done', label: '已完成', content: '订单 B · 已结算' },
  ]} /></Stage>
}
