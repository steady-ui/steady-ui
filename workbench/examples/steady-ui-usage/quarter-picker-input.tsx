import { QuarterPickerInput, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return <Theme windowType="browser">
    <QuarterPickerInput label="财报季度" defaultValue="2026-Q2" min="2025-Q3" max="2027-Q2" clearable />
  </Theme>
}
