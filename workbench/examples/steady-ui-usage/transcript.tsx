import { Transcript, type Message, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const messages: Message[] = [
  { id: '1', role: 'user', text: '测试结果如何？' },
  { id: '2', role: 'assistant', text: '两个测试均已通过。' },
]

export default function Example() {
  return (
    <Theme theme="light" windowType="browser">
      <Transcript messages={messages} />
    </Theme>
  )
}
