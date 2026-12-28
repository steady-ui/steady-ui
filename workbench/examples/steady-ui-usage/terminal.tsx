import { Terminal, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return (
    <Theme theme="light" windowType="browser">
      <Terminal output={'$ npm test\n2 tests passed\n'} />
    </Theme>
  )
}
