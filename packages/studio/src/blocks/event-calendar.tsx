import { useSteadyConfig } from '../tokens/provider'
import { useSteadyText } from '../tokens/locale'
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  CalendarDate,
  endOfMonth,
  endOfWeek,
  getLocalTimeZone,
  isSameDay,
  isSameMonth,
  parseDate,
  startOfMonth,
  startOfWeek,
  today,
} from '@internationalized/date'
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, MapPin } from 'lucide-react'
import { SteadyButton, SteadyIconButton } from '../primitives/button'
import { SteadyPopover } from '../primitives/overlays'
import './event-calendar.css'

export type SteadyCalendarEventTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'

export type SteadyCalendarEvent = {
  id: string
  /** ISO date string (YYYY-MM-DD) or CalendarDate. */
  date: CalendarDate | string
  title: string
  time?: string
  location?: string
  description?: ReactNode
  tone?: SteadyCalendarEventTone
}

export type SteadyEventCalendarProps = {
  events: readonly SteadyCalendarEvent[]
  initialMonth?: CalendarDate | string
  /** Controlled displayed month (YYYY-MM-DD, YYYY-MM, or CalendarDate). */
  month?: CalendarDate | string
  onMonthChange?: (month: CalendarDate) => void
  onEventClick?: (event: SteadyCalendarEvent) => void
  onDateSelect?: (date: CalendarDate) => void
  todayDate?: CalendarDate | string
  locale?: string
  /** 0 = Sunday, 1 = Monday. Omit to follow locale default. */
  weekStartsOn?: 0 | 1
  label?: string
  actions?: ReactNode
  className?: string
}

function toCalendarDate(input: CalendarDate | string | undefined): CalendarDate | undefined {
  if (!input) return undefined
  if (typeof input !== 'string') return input
  const normalized = /^\d{4}-\d{2}$/.test(input.trim()) ? `${input.trim()}-01` : input.trim()
  try {
    return parseDate(normalized)
  } catch {
    return undefined
  }
}

function EventDetails({ event, dateLabel }: { event: SteadyCalendarEvent; dateLabel: string }) {
  return (
    <div className="cx-event-cal-details">
      <p><CalendarIcon size={13} aria-hidden="true" /><span>{dateLabel}</span></p>
      {event.time && <p><Clock size={13} aria-hidden="true" /><span>{event.time}</span></p>}
      {event.location && <p><MapPin size={13} aria-hidden="true" /><span>{event.location}</span></p>}
      {event.description != null && <div className="cx-event-cal-desc">{event.description}</div>}
    </div>
  )
}

function DayAgenda({
  events,
  dateLabel,
  onEventClick,
}: {
  events: readonly SteadyCalendarEvent[]
  dateLabel: string
  onEventClick?: (event: SteadyCalendarEvent) => void
}) {
  const translate = useSteadyText()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const lastSelectedRef = useRef<string | null>(null)
  const backRef = useRef<HTMLButtonElement>(null)
  const buttonRefs = useRef(new Map<string, HTMLButtonElement>())

  const active = events.find(item => item.id === selectedId)

  useLayoutEffect(() => {
    if (active) {
      backRef.current?.focus()
    } else if (lastSelectedRef.current) {
      buttonRefs.current.get(lastSelectedRef.current)?.focus()
    }
  }, [active])

  if (active) {
    return (
      <div className="cx-event-cal-agenda-detail">
        <strong className="cx-event-cal-agenda-title">{active.title}</strong>
        <EventDetails event={active} dateLabel={dateLabel} />
        <div className="cx-event-cal-agenda-footer">
          <button
            ref={backRef}
            type="button"
            className="cx-event-cal-back-btn"
            onClick={() => setSelectedId(null)}
          >
            {translate('Back to daily agenda', '返回当日议程')}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="cx-event-cal-agenda">
      {events.map(event => (
        <button
          key={event.id}
          type="button"
          className="cx-event-cal-pill"
          data-tone={event.tone ?? 'info'}
          ref={node => {
            if (node) buttonRefs.current.set(event.id, node)
            else buttonRefs.current.delete(event.id)
          }}
          onClick={() => {
            lastSelectedRef.current = event.id
            setSelectedId(event.id)
            onEventClick?.(event)
          }}
        >
          <span className="cx-event-cal-pill-title">{event.title}</span>
          {event.time && <small className="cx-event-cal-pill-time">{event.time}</small>}
        </button>
      ))}
    </div>
  )
}

export function SteadyEventCalendar(inputProps: SteadyEventCalendarProps) {
  const translate = useSteadyText()
  const config = useSteadyConfig()
  const {
  events,
  initialMonth,
  month: controlledMonth,
  onMonthChange,
  onEventClick,
  onDateSelect,
  todayDate,
  locale = config.locale,
  weekStartsOn,
  label = translate('Event calendar', '事件日历'),
  actions,
  className = '',
} = inputProps
  const resolvedToday = useMemo(
    () => toCalendarDate(todayDate) ?? today(config.timeZone ?? getLocalTimeZone()),
    [todayDate, config.timeZone],
  )
  const resolvedControlled = toCalendarDate(controlledMonth)
  const [localMonth, setLocalMonth] = useState<CalendarDate>(() =>
    startOfMonth(toCalendarDate(initialMonth) ?? resolvedToday),
  )

  const month = startOfMonth(resolvedControlled ?? localMonth)
  const firstDayOfWeek = weekStartsOn === 0 ? 'sun' : weekStartsOn === 1 ? 'mon' : undefined
  const firstDay = startOfWeek(month, locale, firstDayOfWeek)
  const lastDay = endOfWeek(endOfMonth(month), locale, firstDayOfWeek)

  const weeks = useMemo(() => {
    const spanMs = lastDay.toDate('UTC').getTime() - firstDay.toDate('UTC').getTime()
    const rowCount = Math.max(1, Math.round((spanMs / 86_400_000 + 1) / 7))
    return Array.from({ length: rowCount }, (_, weekIndex) =>
      Array.from({ length: 7 }, (_, dayOffset) => firstDay.add({ days: weekIndex * 7 + dayOffset })),
    )
  }, [firstDay, lastDay])

  const monthFormat = useMemo(
    () => new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long', timeZone: 'UTC' }),
    [locale],
  )
  const shortDayFormat = useMemo(
    () => new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }),
    [locale],
  )
  const longDayFormat = useMemo(
    () => new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' }),
    [locale],
  )
  const fullDateFormat = useMemo(
    () => new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone: 'UTC' }),
    [locale],
  )

  const monthLabel = monthFormat.format(month.toDate('UTC'))

  const eventsByDate = useMemo(() => {
    const map = new Map<string, SteadyCalendarEvent[]>()
    for (const event of events) {
      const parsed = toCalendarDate(event.date)
      if (!parsed) continue
      const key = parsed.toString()
      const list = map.get(key)
      if (list) list.push(event)
      else map.set(key, [event])
    }
    return map
  }, [events])

  function changeMonth(next: CalendarDate) {
    const normalized = startOfMonth(next)
    if (!resolvedControlled) setLocalMonth(normalized)
    onMonthChange?.(normalized)
  }

  return (
    <section className={['cx-event-calendar', className].filter(Boolean).join(' ')} aria-label={label}>
      <header className="cx-event-cal-header">
        <h3 className="cx-event-cal-title" aria-live="polite">{monthLabel}</h3>
        <div className="cx-event-cal-controls">
          <SteadyIconButton
            label={translate('Previous month', "上个月")}
            icon={<ChevronLeft size={15} />}
            onClick={() => changeMonth(month.subtract({ months: 1 }))}
          />
          <SteadyButton size="compact" tone="outline" onClick={() => changeMonth(resolvedToday)}>
            {translate('Today', '今天')}
          </SteadyButton>
          <SteadyIconButton
            label={translate('Next month', "下个月")}
            icon={<ChevronRight size={15} />}
            onClick={() => changeMonth(month.add({ months: 1 }))}
          />
          {actions}
        </div>
      </header>

      <table className="cx-event-cal-table" aria-label={monthLabel} key={month.toString()}>
        <thead>
          <tr>
            {weeks[0]?.map(day => (
              <th key={day.toString()} scope="col" aria-label={longDayFormat.format(day.toDate('UTC'))}>
                {shortDayFormat.format(day.toDate('UTC'))}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map(week => (
            <tr key={week[0].toString()}>
              {week.map(day => {
                const key = day.toString()
                const dayEvents = eventsByDate.get(key) ?? []
                const dateLabel = fullDateFormat.format(day.toDate('UTC'))
                const isToday = isSameDay(day, resolvedToday)
                const outside = !isSameMonth(day, month)

                return (
                  <td key={key} className="cx-event-cal-cell" data-outside={outside || undefined}>
                    <div className="cx-event-cal-day-head">
                      {onDateSelect ? (
                        <button
                          type="button"
                          className="cx-event-cal-day-btn"
                          aria-label={dateLabel}
                          aria-current={isToday ? 'date' : undefined}
                          onClick={() => onDateSelect(day)}
                        >
                          {day.day}
                        </button>
                      ) : (
                        <time
                          className="cx-event-cal-day-num"
                          dateTime={key}
                          aria-label={dateLabel}
                          aria-current={isToday ? 'date' : undefined}
                        >
                          {day.day}
                        </time>
                      )}
                    </div>

                    {dayEvents.length > 0 && (
                      <>
                        <div className="cx-event-cal-day-events">
                          {dayEvents.slice(0, 2).map(event => (
                            <SteadyPopover
                              key={event.id}
                              size="sm"
                              side="bottom"
                              align="start"
                              title={event.title}
                              trigger={
                                <button
                                  type="button"
                                  className="cx-event-cal-pill"
                                  data-tone={event.tone ?? 'info'}
                                  onClick={() => onEventClick?.(event)}
                                >
                                  <span className="cx-event-cal-pill-title">{event.title}</span>
                                </button>
                              }
                            >
                              <EventDetails event={event} dateLabel={dateLabel} />
                            </SteadyPopover>
                          ))}
                          {dayEvents.length > 2 && (
                            <SteadyPopover
                              size="sm"
                              side="bottom"
                              align="start"
                              title={dateLabel}
                              trigger={
                                <button
                                  type="button"
                                  className="cx-event-cal-more"
                                  aria-label={translate("{dateLabel} · {value2} more events", "{dateLabel} 其余 {value2} 项事件", { dateLabel, value2: dayEvents.length - 2 })}
                                >
                                  +{dayEvents.length - 2} {translate('More', '更多')}
                                </button>
                              }
                            >
                              <DayAgenda events={dayEvents} dateLabel={dateLabel} onEventClick={onEventClick} />
                            </SteadyPopover>
                          )}
                        </div>
                        <div className="cx-event-cal-day-compact">
                          <SteadyPopover
                            size="sm"
                            side="bottom"
                            align="start"
                            title={dateLabel}
                            trigger={
                              <button
                                type="button"
                                className="cx-event-cal-count-pill"
                                aria-label={translate("{dateLabel} · {length} events", "{dateLabel} 共 {length} 项事件", { dateLabel, length: dayEvents.length })}
                              >
                                {dayEvents.length} {translate(' items', '项')}
                              </button>
                            }
                          >
                            <DayAgenda events={dayEvents} dateLabel={dateLabel} onEventClick={onEventClick} />
                          </SteadyPopover>
                        </div>
                      </>
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

export {
  SteadyEventCalendar as EventCalendar,
  type SteadyEventCalendarProps as EventCalendarProps,
  type SteadyCalendarEvent as CalendarEvent,
  type SteadyCalendarEventTone as CalendarEventTone,
}
