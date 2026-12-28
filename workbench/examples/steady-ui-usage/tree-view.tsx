import { useState } from 'react'
import { Button, Theme, TreeView, type TreeViewNode } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const items: readonly TreeViewNode[] = [
  {
    id: 'docs',
    label: '研究目录',
    badge: '2 项',
    children: [
      { id: 'macro', label: '宏观专题', description: '月度更新' },
      { id: 'semi', label: '半导体跟踪', badge: '14 篇' },
    ],
  },
  { id: 'notes', label: '会议纪要' },
]

export default function Example() {
  const [selected, setSelected] = useState<string[]>(['semi'])
  const [message, setMessage] = useState('')
  const withAction = items.map(node => node.id === 'docs'
    ? { ...node, trailing: <Button size="compact" tone="ghost" onClick={() => setMessage('已点击新建')}>新建</Button> }
    : node)

  return (
    <Theme theme="light">
      <div style={{ display: 'grid', gap: 8, maxWidth: 420 }}>
        <TreeView
          label="研究目录树"
          items={withAction}
          defaultExpandedKeys={['docs']}
          selectedKeys={selected}
          onSelectionChange={setSelected}
        />
        <div data-tree-selected>{selected.join(', ')}{message ? ` · ${message}` : ''}</div>
      </div>
    </Theme>
  )
}
