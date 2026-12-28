import { Badge, Breadcrumbs, Button, PageHeader, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return (
    <Theme theme="light" preset="studio">
      <PageHeader
        eyebrow={<Breadcrumbs items={[{ label: '策略中心', href: '#strategies' }, { label: '因子回测' }]} />}
        title="多因子周频回测"
        badge={<Badge tone="neutral">v2.4</Badge>}
        description="锁定标题字号、说明宽度与操作区右对齐，窄屏自动换行而不挤压标题。"
        actions={
          <>
            <Button tone="outline" size="compact">导出报告</Button>
            <Button tone="solid" size="compact">运行回测</Button>
          </>
        }
      />
    </Theme>
  )
}
