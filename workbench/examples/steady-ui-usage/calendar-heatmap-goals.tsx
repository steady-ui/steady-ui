import { useState } from 'react'
import { CalendarHeatmap, Theme, type CalendarHeatmapData } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const reviews: CalendarHeatmapData = Object.fromEntries(Array.from({ length: 90 }, (_, i) => {
  const date = new Date(Date.UTC(2028, 1, i + 1)).toISOString().slice(0, 10)
  const value = [6, 0, null, 12, 8, 4, 9, 7, 3, 5, 10, 8, 6, 9][i % 14]
  return [date, i % 14 === 3 ? { value, target: 10 } : value]
}))

export default function Example() {
  const [day, setDay] = useState('2028-02-01')
  const dark = typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches
  return <Theme theme={dark ? 'dark' : 'light'} windowType="browser"
    style={{ maxWidth: 760, padding: 16, background: 'var(--cx-card-surface)' }}>
    <CalendarHeatmap variant="rings" label="每日复核目标" data={reviews} target={8}
      startDate="2028-02-01" endDate="2028-04-30" weekStartsOn={1} formatValue={v => v + ' 项'}
      day={day} onDayChange={setDay} />
  </Theme>
}
