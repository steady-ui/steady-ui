import { CalendarHeatmap, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const activity = Object.fromEntries(Array.from({ length: 365 }, (_, index) => {
  const date = new Date(Date.UTC(2026, 0, index + 1))
  const value = index % 19 === 0 ? null : date.getUTCDay() % 6 === 0 ? 0 : (index * 13 % 17) + 1
  return [date.toISOString().slice(0, 10), value]
}))

export default function Example() {
  return <Theme windowType="browser">
    <CalendarHeatmap startDate="2026-01-01" endDate="2026-12-31" data={activity}
      label="每日构建次数" formatValue={value => value + ' 次'} />
  </Theme>
}
