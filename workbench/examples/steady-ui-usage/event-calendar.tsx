import { EventCalendar, Theme, type CalendarEvent } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const events: readonly CalendarEvent[] = [
  { id: 'e1', date: '2026-12-08', title: '版本冻结评审', time: '10:00', location: '3F 会议室', tone: 'info', description: '确认公开组件契约与变更记录。' },
  { id: 'e2', date: '2026-12-17', title: '月度回测复盘', time: '14:00', tone: 'success' },
  { id: 'e3', date: '2026-12-17', title: '明暗主题巡检', time: '16:30', tone: 'warning' },
  { id: 'e4', date: '2026-12-17', title: '打包消费者校验', time: '19:00', tone: 'neutral' },
]

export default function Example() {
  const theme = typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  return (
    <Theme theme={theme} style={{ padding: 12, background: 'var(--cx-workspace-surface)' }}>
      <EventCalendar events={events} initialMonth="2026-12" todayDate="2026-12-17" />
    </Theme>
  )
}
