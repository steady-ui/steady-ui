import { useState } from 'react'
import { Button, Input, LoadingOverlay, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [busy, setBusy] = useState(false)
  return <Theme windowType="browser">
    <Button onClick={() => setBusy(!busy)}>{busy ? '结束模拟' : '模拟回测'}</Button>
    <LoadingOverlay visible={busy} label="正在回测…">
      <Input label="收益对照基准" defaultValue="沪深 300" />
    </LoadingOverlay>
  </Theme>
}
