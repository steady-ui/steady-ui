import { Mark, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return <Theme windowType="browser">
    <p>回测使用 <Mark>复权收盘价</Mark>，其中 3 个交易日 <Mark tone="danger">缺少报价</Mark>。</p>
  </Theme>
}
