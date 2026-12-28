import { Cascader, Theme, type HierarchyOption } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const options: HierarchyOption[] = [
  { label: 'A股', value: 'cn', children: [{ label: '软件', value: 'software', children: [
    { label: '星河软件', value: 'star' }, { label: '远山数据', value: 'mountain' },
  ] }] },
  { label: 'ETF', value: 'etf', children: [{ label: '沪深 300 ETF', value: 'csi300' }] },
]

export default function Example() {
  return <Theme windowType="browser">
    <Cascader label="逐级筛选标的" options={options} />
  </Theme>
}
