import { WeekPickerInput, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return <Theme windowType="browser">
    <WeekPickerInput label="周报周期" defaultValue="2026-W10" min="2025-W50" max="2026-W53" clearable />
  </Theme>
}
