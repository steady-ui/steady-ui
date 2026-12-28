import { TimeInput, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return <Theme windowType="browser">
    <TimeInput label="任务执行时间" description="用方向键调整聚焦的时间段。" defaultValue="09:30:00"
      minTime="09:00" maxTime="16:00" withSeconds clearable />
  </Theme>
}
