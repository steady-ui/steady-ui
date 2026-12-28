import { Alert, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return (
    <Theme theme="light" windowType="browser">
      <Alert tone="warning" title="草稿尚未保存">
        离开页面前请保存修改。
      </Alert>
    </Theme>
  )
}
