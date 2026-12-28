import { RunLog, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return (
    <Theme theme="light" windowType="browser">
      <RunLog title="运行测试" status="已完成" output={'npm test\n2 tests passed'} />
    </Theme>
  )
}
