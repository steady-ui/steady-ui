import { Combobox, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return <Theme windowType="browser">
    <Combobox label="查找策略" options={[
      { value: 'quality', label: '质量与动量' },
      { value: 'archived', label: '已归档策略', disabled: true },
      { value: 'rotation', label: 'ETF 相对强弱' },
    ]} />
  </Theme>
}
