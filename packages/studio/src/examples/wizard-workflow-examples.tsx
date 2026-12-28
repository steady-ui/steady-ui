import { useState } from 'react'
import { Input } from '../core-entry'
import { Wizard } from '../primitives/business'
import { SteadyExampleStage } from './demo-stage'

export function WizardExample() {
  return <SteadyExampleStage id="wizard"><Example /></SteadyExampleStage>
}

function Example() {
  const [name, setName] = useState('每日摘要')
  const [done, setDone] = useState(false)
  if (done) return <output>已创建 {name}</output>
  return <Wizard label="创建报告" steps={[
    { id: 'title', label: '命名', content: <Input label="名称" value={name} onChange={e => setName(e.target.value)} />,
      validate: () => { if (!name.trim()) throw Error('请填写名称'); return true } },
    { id: 'confirm', label: '确认', content: <p>即将创建 {name}</p> },
  ]} onFinish={() => setDone(true)} />
}
