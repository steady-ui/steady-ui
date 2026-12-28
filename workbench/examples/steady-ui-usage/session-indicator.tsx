import { SessionIndicator, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return (
    <Theme theme="light" windowType="browser">
      <SessionIndicator status="needs-input" /> 等待回复
    </Theme>
  )
}
