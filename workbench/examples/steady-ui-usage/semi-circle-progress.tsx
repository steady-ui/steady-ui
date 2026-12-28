import { SemiCircleProgress, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return <Theme windowType="browser">
    <SemiCircleProgress aria-label="研究存储使用率" value={64} label="64%" labelPosition="center"
      size={144} thickness={10} fillDirection="left-to-right" />
  </Theme>
}
