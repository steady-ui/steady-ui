import { Sparkline, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return <Theme windowType="browser">
    <Sparkline data={[12, 18, null, 14, 21]} label="访问量，中间一天缺少记录" />
  </Theme>
}
