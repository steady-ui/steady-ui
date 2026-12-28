import { ModelSelect, Theme } from '@steady-ui/studio'
import { useState } from 'react'
import '@steady-ui/studio/styles.css'

const models = [
  {
    id: 'reasoner',
    label: '推理模型',
    defaultEffort: 'medium',
    efforts: [
      { id: 'medium', label: '中' },
      { id: 'high', label: '高' },
    ],
  },
]

export default function Example() {
  const [model, setModel] = useState('reasoner')
  const [effort, setEffort] = useState('medium')

  return (
    <Theme theme="light" windowType="browser">
      <ModelSelect
        model={model}
        models={models}
        onModelChange={setModel}
        effort={{ value: effort, onChange: setEffort }}
      />
    </Theme>
  )
}
