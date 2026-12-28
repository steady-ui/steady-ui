import { useState } from 'react'
import { YearPickerInput, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [year, setYear] = useState<number | null>(2026)
  return <Theme windowType="browser">
    <YearPickerInput label="报告年度" value={year} onChange={setYear} minYear={2018} maxYear={2032} clearable />
  </Theme>
}
