import { useState } from 'react'
import { NotificationCenter, Theme, type NotificationCenterItem } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const seed: readonly NotificationCenterItem[] = [
  {
    id: 'n1',
    category: 'mentions',
    group: '今天',
    title: '林岚 在评审 #42 中提到了你',
    description: '请复核小盘因子换手率约束。',
    timestamp: '5 分钟前',
    unread: true,
    avatar: { name: '林岚' },
    actions: [{ id: 'open', label: '查看评审', tone: 'solid' }],
  },
  {
    id: 'n2',
    category: 'system',
    group: '昨天',
    title: '夜间回测已完成',
    description: '全部 12 组策略通过防泄漏检验。',
    timestamp: '昨天 22:10',
    unread: true,
    status: 'success',
  },
]

export default function Example() {
  const [items, setItems] = useState(seed)
  const [lastAction, setLastAction] = useState('')
  const theme = typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  return (
    <Theme theme={theme} style={{ padding: 12, background: 'var(--cx-workspace-surface)' }}>
      <div style={{ maxWidth: 420 }}>
        <NotificationCenter
          notifications={items}
          onMarkRead={id => setItems(list => list.map(item => item.id === id ? { ...item, unread: false } : item))}
          onMarkAllRead={() => setItems(list => list.map(item => ({ ...item, unread: false })))}
          onAction={(id, actionId) => setLastAction(`${id}:${actionId}`)}
        />
        {lastAction && <div data-notification-action>{lastAction}</div>}
      </div>
    </Theme>
  )
}
