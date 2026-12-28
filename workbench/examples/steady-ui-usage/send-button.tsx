import { SendButton, Theme } from '@steady-ui/studio'
import { useState } from 'react'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [running, setRunning] = useState(false)

  return (
    <Theme theme="light" windowType="browser">
      <SendButton
        running={running}
        onSend={() => setRunning(true)}
        onStop={() => setRunning(false)}
      />
      <output>{running ? '发送中' : '就绪'}</output>
    </Theme>
  )
}
