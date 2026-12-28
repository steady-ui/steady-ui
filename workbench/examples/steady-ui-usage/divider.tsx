import { Divider, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return (
    <Theme theme="light" windowType="browser">
      <p>本周任务</p>
      <Divider />
      <Divider labelPosition="start">已归档任务</Divider>
    </Theme>
  )
}
