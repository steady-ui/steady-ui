import { Skeleton, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return (
    <Theme theme="light" windowType="browser">
      <Skeleton rows={3} label="正在加载项目列表" />
    </Theme>
  )
}
