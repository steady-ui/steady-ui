import { Tooltip, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return (
    <Theme theme="light" windowType="browser">
      <Tooltip label="帮助" icon={<span aria-hidden>?</span>} text="只展示当前项目的数据" />
    </Theme>
  )
}
