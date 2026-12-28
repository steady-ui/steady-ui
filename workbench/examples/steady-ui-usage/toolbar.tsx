import { useState } from 'react'
import { Button, Toolbar, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [range, setRange] = useState('近一月')
  return <Theme windowType="browser">
    <Toolbar label="收益区间操作">
      {['近一月', '近一季', '近一年'].map(period => <Button key={period}
        tone={period === range ? 'solid' : 'outline'} aria-pressed={period === range}
        onClick={() => setRange(period)}>{period}</Button>)}
    </Toolbar>
    <output aria-label="当前区间">{range}</output>
  </Theme>
}
