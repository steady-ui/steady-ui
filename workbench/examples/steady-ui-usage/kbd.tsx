import { Kbd, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return <Theme windowType="browser">
    <p>搜索命令 <Kbd>⌘</Kbd> + <Kbd>K</Kbd>，按 <Kbd>Esc</Kbd> 关闭面板。</p>
  </Theme>
}
