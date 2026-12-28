import { RingProgress, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return <Theme windowType="browser">
    <RingProgress aria-label="文档索引进度" label="72%" thickness={10} roundCaps
      sections={[{ value: 48, tooltip: '已更新 48%' }, { value: 24, tooltip: '无需变更 24%' }]} />
  </Theme>
}
