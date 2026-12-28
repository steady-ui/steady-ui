import { HoverCard, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return <Theme windowType="browser">
    <div>
      <HoverCard trigger="最大回撤" label="最大回撤说明">
        <strong>最大回撤</strong>
        <p style={{ marginBlock: '6px 0' }}>回测期间净值从历史高点到随后低点的最大下跌幅度。</p>
      </HoverCard>
    </div>
  </Theme>
}
