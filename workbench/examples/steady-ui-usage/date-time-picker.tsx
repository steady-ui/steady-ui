import { useState } from 'react'
import { DateTimePicker, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [value, setValue] = useState<string | null>('2026-03-06T09:30')
  return <Theme windowType="browser">
    <DateTimePicker label="计划执行时间" value={value} onChange={setValue} valueFormat="iso" />
  </Theme>
}
