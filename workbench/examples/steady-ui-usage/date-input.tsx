import { useState } from 'react'
import { DateInput, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [date, setDate] = useState<string | null>('2026-03-06')
  return <Theme windowType="browser">
    <DateInput label="回测基准日" description="日期格式为 YYYY-MM-DD。" value={date} onChange={setDate}
      min="2026-03-01" max="2026-06-30" clearable />
  </Theme>
}
