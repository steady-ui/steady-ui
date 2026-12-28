import { Toast, Button, Theme } from '@steady-ui/studio'
import { useState } from 'react'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [visible, setVisible] = useState(false)

  return (
    <Theme theme="light" windowType="browser">
      <Button type="button" onClick={() => setVisible(true)}>
        保存草稿
      </Button>
      {visible && <Toast text="草稿已保存" onDismiss={() => setVisible(false)} />}
    </Theme>
  )
}
