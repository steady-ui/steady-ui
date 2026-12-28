import { Breadcrumbs, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return <Theme windowType="browser">
    <Breadcrumbs label="策略报告路径" items={[
      { label: '研究', href: '/research' },
      { label: '策略', href: '/research/strategies' },
      { label: '轮动策略报告' },
    ]} />
  </Theme>
}
