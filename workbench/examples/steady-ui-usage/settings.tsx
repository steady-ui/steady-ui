import { Settings, type Preferences, type SettingsPage, Theme } from '@steady-ui/studio'
import { useState } from 'react'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [page, setPage] = useState<SettingsPage>('general')
  const [preferences, setPreferences] = useState<Preferences>({
    theme: 'light',
    language: 'zh-CN',
    alerts: true,
    sounds: false,
  })

  return (
    <Theme theme={preferences.theme === 'dark' ? 'dark' : 'light'} windowType="browser">
      <Settings page={page} onPage={setPage} value={preferences} onChange={setPreferences} />
    </Theme>
  )
}
