import { useState } from 'react'
import { Chip, Fieldset, Input, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [locked, setLocked] = useState(false)
  return <Theme windowType="browser">
    <Chip checked={locked} onChange={event => setLocked(event.target.checked)}>锁定参数</Chip>
    <Fieldset legend="回测配置" disabled={locked}>
      <Input label="策略名称" defaultValue="质量与动量" />
      <Input label="对照基准" defaultValue="沪深 300" />
    </Fieldset>
  </Theme>
}
