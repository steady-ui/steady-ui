import { DataList, NumberFormatter, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return <Theme windowType="browser">
    <DataList aria-label="持仓读数" items={[
      { label: '组合市值', value: <NumberFormatter value={1253468.2} options={{ style: 'currency', currency: 'CNY' }} /> },
      { label: '仓位', value: <NumberFormatter value={0.628} options={{ style: 'percent', maximumFractionDigits: 1 }} /> },
      { label: '费用', value: <NumberFormatter value={0} /> },
      { label: '区间收益', value: <NumberFormatter value={null} /> },
    ]} />
  </Theme>
}
