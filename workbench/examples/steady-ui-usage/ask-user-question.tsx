import { AskUserQuestion, Theme } from '@steady-ui/studio'
import { useState, type ComponentProps } from 'react'
import '@steady-ui/studio/styles.css'

type Props = ComponentProps<typeof AskUserQuestion>
const question: Props['questions'][number] = {
  question: '先审查哪一端？',
  type: 'single_select',
  inputKind: 'text',
  options: ['前端', '后端'],
  allowCustomText: false,
  freeTextPlaceholder: '',
}

export default function Example() {
  const [answers, setAnswers] = useState<Props['value']>([])
  const [active, setActive] = useState(0)
  const [reply, setReply] = useState('')

  return (
    <Theme theme="light" windowType="browser">
      <AskUserQuestion
        questions={[question]}
        value={answers}
        onChange={setAnswers}
        activeQuestion={active}
        onActiveQuestionChange={setActive}
        sourceMessageId="review-1"
        onSubmit={(result) => setReply(result.prompt)}
      />
      {reply && <p>{reply}</p>}
    </Theme>
  )
}
