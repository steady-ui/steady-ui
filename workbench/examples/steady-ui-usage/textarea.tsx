import { Textarea, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return (
    <Theme theme="light" windowType="browser">
      <Textarea label="说明" placeholder="填写项目说明" rows={1} autoResize maxRows={4}
        maxLength={120} showCount footer={<span>交接备注</span>} />
    </Theme>
  )
}
