import { Calendar, CalendarDate, Theme } from '@steady-ui/studio'
import { useState } from 'react'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [date, setDate] = useState(() => new CalendarDate(2026, 11, 10))

  return (
    <Theme theme="light" windowType="browser">
      <Calendar value={date} onChange={setDate} locale="zh-CN" />
      <output>{date.toString()}</output>
    </Theme>
  )
}
