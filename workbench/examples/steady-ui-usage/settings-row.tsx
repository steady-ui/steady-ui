import { SettingsRow, Switch, Theme } from '@steady-ui/studio'
import { useState } from 'react'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [enabled, setEnabled] = useState(true)

  return (
    <Theme theme="light" windowType="browser">
      <SettingsRow title="桌面通知" description="在任务完成时提醒我">
        {(attributes) => (
          <Switch {...attributes} label="桌面通知" checked={enabled} onChange={setEnabled} />
        )}
      </SettingsRow>
    </Theme>
  )
}
