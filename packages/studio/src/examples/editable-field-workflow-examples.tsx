import { useState } from 'react'
import { EditableField } from '../primitives/business'
import { SteadyExampleStage } from './demo-stage'

export function EditableFieldExample() {
  return <SteadyExampleStage id="editable-field"><Example /></SteadyExampleStage>
}

function Example() {
  const [name, setName] = useState('策略评审')
  return <EditableField label="任务名称" value={name} onSave={setName}
    validate={value => value.trim() ? undefined : '请填写名称'} />
}
