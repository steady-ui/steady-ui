import { useState } from 'react'
import { Card, Segmented, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [view, setView] = useState('summary')
  return (
    <Theme theme="light" preset="studio">
      <Card
        title="策略运行摘要"
        description="统一使用 --cx-card-surface 与 1px 细描边，深浅模式下边界克制清晰。"
        actions={
          <Segmented
            label="卡片视图"
            value={view}
            onChange={setView}
            options={[{ value: 'summary', label: '摘要' }, { value: 'detail', label: '明细' }]}
          />
        }
        footer={<span>当前视图：{view === 'summary' ? '核心指标' : '详细字段'}</span>}
      >
        <p>{view === 'summary' ? '所有常规内容面板共享统一卡片底色与描边。' : '支持顶部操作槽、底部状态条和无边距表格模式。'}</p>
      </Card>
    </Theme>
  )
}
