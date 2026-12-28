import { Spinner, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return (
    <Theme theme="light" windowType="browser">
      <Spinner label="正在加载项目" />
    </Theme>
  )
}
