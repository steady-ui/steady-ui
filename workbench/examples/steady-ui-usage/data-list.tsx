import { DataList, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return <Theme windowType="browser">
    <DataList aria-label="回测冻结参数" withDivider labelWidth={120} items={[
      { id: 'strategy', label: '策略', value: <strong>质量与动量</strong> },
      { id: 'holdings', label: '持仓数量', value: 10 },
      { id: 'cost', label: '单边费用（bp）', value: 0 },
      { id: 'data', label: '数据版本', value: <code>market-daily-2026-11-28</code> },
    ]} />
  </Theme>
}
