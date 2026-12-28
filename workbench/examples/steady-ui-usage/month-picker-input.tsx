import { MonthPickerInput, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return <Theme windowType="browser">
    <MonthPickerInput label="结算月份" defaultValue="2026-03" min="2025-10" max="2026-09" clearable />
  </Theme>
}
