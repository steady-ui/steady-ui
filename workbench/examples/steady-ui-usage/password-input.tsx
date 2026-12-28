import { PasswordInput, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return <Theme windowType="browser">
    <PasswordInput label="演示密码" name="password" autoComplete="current-password" defaultValue="demo-1234" />
  </Theme>
}
