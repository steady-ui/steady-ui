import { Markdown, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return (
    <Theme theme="light" windowType="browser">
      <Markdown>
        <h2>发布说明</h2>
        <p>
          在设置中启用<strong>桌面通知</strong>即可收到更新。
        </p>
      </Markdown>
    </Theme>
  )
}
