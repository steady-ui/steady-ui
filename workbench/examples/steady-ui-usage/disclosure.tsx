import { Disclosure, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return <Theme windowType="browser">
    <Disclosure summary="展开执行口径与费用假设" badge="2 项">
      <p>默认 T+1 开盘价撮合，卖出按成交日期分段计算印花税。</p>
    </Disclosure>
  </Theme>
}
