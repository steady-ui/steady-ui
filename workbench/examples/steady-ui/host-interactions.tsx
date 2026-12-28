import { useRef, useState } from 'react'
import { Calendar, CalendarDate, CommandPalette, RebalanceReplay } from '@steady-ui/studio'

export type HostInteraction = 'calendar' | 'palette' | 'replay'

export function HostInteractions({ view, record }: {
  view: HostInteraction
  record: (name: string, value?: unknown) => void
}) {
  const [selection, setSelection] = useState<{ day: string }>()
  const notifications = useRef(0)
  if (view === 'calendar') return (
    <form onSubmit={event => { event.preventDefault(); record('submit') }}>
      <Calendar value={new CalendarDate(2026, 11, 10)} onChange={date => record('date', date.toString())} />
    </form>
  )
  if (view === 'palette') return (
    <CommandPalette open onOpenChange={open => record('open', open)} onSelect={item => record('command', item.id)}
      commands={[{ id: 'open', group: 'files', label: 'Open File' }, { id: 'run', group: 'jobs', label: 'Run Job' }]} />
  )
  return <>
    <output>{selection?.day}</output>
    <RebalanceReplay rounds={['2026-11-20', '2026-11-23'].map(day => ({ day, signalDay: day, signals: [], orders: [] }))}
      onDayChange={day => {
        record('replay', day)
        if (++notifications.current > 6) throw Error('Repeated day notification')
        setSelection({ day })
      }} />
  </>
}
