import { Popover, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return (
    <Theme theme="light" windowType="browser">
      <Popover label="查看说明" title="统计范围">
        统计包含已完成和进行中的项目。
      </Popover>
    </Theme>
  )
}
