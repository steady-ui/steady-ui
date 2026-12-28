import { AgentPreviewLayout, Input, Theme } from '@steady-ui/studio'
import { useState } from 'react'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [name, setName] = useState('代码助手')

  return (
    <Theme theme="light" windowType="browser">
      <AgentPreviewLayout open preview={<p>你好，我是{name}。</p>}>
        <Input label="助手名称" value={name} onChange={(event) => setName(event.target.value)} />
      </AgentPreviewLayout>
    </Theme>
  )
}
