import { MessageBubble, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return (
    <Theme theme="light" windowType="browser">
      <MessageBubble message={{ id: '1', role: 'assistant', text: '两个测试均已通过。' }} />
    </Theme>
  )
}
