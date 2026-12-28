import { Approval, Theme } from '@steady-ui/studio'
import { useState } from 'react'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [status, setStatus] = useState<'pending' | 'allowed' | 'denied'>('pending')

  return (
    <Theme theme="light" windowType="browser">
      <Approval
        title="运行测试"
        description="允许执行项目测试吗？"
        command="npm test"
        status={status}
        onDecision={setStatus}
        onReset={() => setStatus('pending')}
      />
    </Theme>
  )
}
