import { Switch, Theme } from '@steady-ui/studio'
import { useState } from 'react'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [enabled, setEnabled] = useState(true)

  return (
    <Theme theme="light" windowType="browser">
      <label htmlFor="notifications">桌面通知</label>
      <Switch id="notifications" label="桌面通知" checked={enabled} onChange={setEnabled} />
    </Theme>
  )
}
