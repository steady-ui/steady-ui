import { CalendarHeatmap, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const activity = { '2026-02-02': 3, '2026-02-03': 8, '2026-02-04': 0, '2026-02-05': null }

export default function Example() {
  return <Theme windowType="browser">
    <CalendarHeatmap month="2026-02" data={activity} label="每日活动次数" formatValue={v => v + ' 次'} />
  </Theme>
}
