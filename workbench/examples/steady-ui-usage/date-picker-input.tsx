import { useState } from 'react'
import { DatePickerInput, Theme, type DateRange } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [range, setRange] = useState<DateRange | null>(['2026-03-02', '2026-03-06'])
  return <Theme windowType="browser">
    <DatePickerInput value={range} onChange={setRange} />
  </Theme>
}
