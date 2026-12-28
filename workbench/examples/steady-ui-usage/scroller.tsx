import { useState } from 'react'
import { Button, Scroller, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const strategies = ['质量与动量', 'ETF 相对强弱', '低波动组合', '行业轮动', '等权基准', '防御组合']

export default function Example() {
  const [strategy, setStrategy] = useState(strategies[0])
  return <Theme windowType="browser">
    <Scroller label="研究策略" scrollAmount={240} style={{ maxWidth: 385 }}>
      {strategies.map(name => <Button key={name} aria-pressed={strategy === name} onClick={() => setStrategy(name)}>
        {name}
      </Button>)}
    </Scroller>
    <output aria-label="选中策略">{strategy}</output>
  </Theme>
}
