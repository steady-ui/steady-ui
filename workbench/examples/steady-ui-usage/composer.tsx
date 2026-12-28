import { Composer, Theme } from '@steady-ui/studio'
import { useState } from 'react'
import '@steady-ui/studio/styles.css'

const models = [
  { id: 'fast', label: '快速模型' },
  { id: 'deep', label: '推理模型' },
]

export default function Example() {
  const [draft, setDraft] = useState('')
  const [sent, setSent] = useState('')
  const [running, setRunning] = useState(false)
  const [model, setModel] = useState('fast')

  return (
    <Theme theme="light" windowType="browser">
      <Composer
        value={draft}
        onChange={setDraft}
        model={model}
        models={models}
        onModelChange={setModel}
        running={running}
        onStop={() => setRunning(false)}
        onSend={() => {
          setSent(draft)
          setDraft('')
          setRunning(true)
        }}
      />
      {sent && <p>已发送：{sent}</p>}
    </Theme>
  )
}
