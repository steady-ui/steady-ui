import { useState } from 'react'
import { Button, Stepper, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const steps = [
    { id: 'data', label: '选择数据' },
    { id: 'rules', label: '配置规则' },
    { id: 'review', label: '核对参数' },
  ]
  const [index, setIndex] = useState(0)
  return <Theme windowType="browser">
    <Stepper label="策略创建流程" steps={steps} active={steps[index].id}
      onChange={id => setIndex(steps.findIndex(step => step.id === id))} />
    <Button disabled={index === 2} onClick={() => setIndex(index + 1)}>下一步</Button>
  </Theme>
}
