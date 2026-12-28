import { useState } from 'react'
import { KanbanBoard, Theme, type KanbanLane, type KanbanTicket } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const lanes: readonly KanbanLane[] = [
  { id: 'todo', title: '待处理', tone: 'neutral', limit: 4 },
  { id: 'doing', title: '进行中', tone: 'info', limit: 2 },
  { id: 'done', title: '已完成', tone: 'success' },
]

const seed: readonly KanbanTicket[] = [
  { id: 't1', code: 'STU-104', title: '补充 DataGrid 粘贴校验', laneId: 'todo', labels: ['表格'], assignee: '林岚', priority: 'P1' },
  { id: 't2', code: 'STU-108', title: '接入网页搜索来源去重', laneId: 'doing', labels: ['AI 桌面'], assignee: '周川', priority: 'P0' },
  { id: 't3', code: 'STU-102', title: '完成双主题视觉巡检', laneId: 'done', labels: ['设计系统'], assignee: '沈越', priority: 'P1' },
]

export default function Example() {
  const [tickets, setTickets] = useState(seed)
  const [opened, setOpened] = useState('')
  const theme = typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  return (
    <Theme theme={theme} style={{ padding: 12, background: 'var(--cx-workspace-surface)' }}>
      <div style={{ display: 'grid', gap: 8 }}>
        <KanbanBoard
          lanes={lanes}
          tickets={tickets}
          onOpen={ticket => setOpened(ticket.code ?? ticket.id)}
          onMove={(id, toLaneId) => setTickets(list => list.map(t => t.id === id ? { ...t, laneId: toLaneId } : t))}
        />
        {opened && <div data-kanban-opened>{opened}</div>}
      </div>
    </Theme>
  )
}
