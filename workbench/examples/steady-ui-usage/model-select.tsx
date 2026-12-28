import { ModelSelect, Theme } from '@steady-ui/studio'
import { useState } from 'react'
import '@steady-ui/studio/styles.css'

const models = [
  { id: 'fast', label: '快速模型' },
  { id: 'deep', label: '推理模型' },
]

export default function Example() {
  const [model, setModel] = useState('fast')

  return (
    <Theme theme="light" windowType="browser">
      <ModelSelect model={model} models={models} onModelChange={setModel} />
    </Theme>
  )
}
