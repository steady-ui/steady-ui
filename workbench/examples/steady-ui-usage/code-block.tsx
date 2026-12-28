import { CodeBlock, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return (
    <Theme theme="light" windowType="browser">
      <CodeBlock
        filename="hello.ts"
        language="typescript"
        text={'export const greeting = "你好"'}
      />
    </Theme>
  )
}
