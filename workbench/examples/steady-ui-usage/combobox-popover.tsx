import { useState } from 'react'
import { ComboboxPopover, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [symbol, setSymbol] = useState('CSI300')
  return <Theme windowType="browser">
    <div>
      <ComboboxPopover label="切换对照基准" searchLabel="搜索基准" value={symbol} onChange={setSymbol} options={[
        { value: 'CSI300', label: '沪深 300' },
        { value: 'CSI500', label: '中证 500' },
        { value: 'STAR50', label: '科创 50' },
        { value: 'ARCHIVED', label: '旧基准', disabled: true },
      ]} />
    </div>
    <output aria-label="基准代码">{symbol}</output>
  </Theme>
}
