import { Badge, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return (
    <Theme theme="light" windowType="browser">
      <Badge tone="success">已完成</Badge>
    </Theme>
  )
}
