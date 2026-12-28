import { message } from '../tokens/control-messages'
import { useSteadyConfig } from '../tokens/provider'
import { calendarToday, shortMonth, padTimePart } from './date-time-values'
import { useState, type KeyboardEvent } from 'react'
import { PrimitiveIcon } from '../tokens/primitive-icons'
import { DateTimePickerField, useDateTimeValue, type DateTimeFieldProps, type DateTimeValueProps } from './date-time-field'
import './fiscal-picker-input.css'

type FiscalPickerProps = DateTimeFieldProps & DateTimeValueProps<string | null> & { min?: string; max?: string }
export type SteadyQuarterPickerInputProps = FiscalPickerProps
export type SteadyWeekPickerInputProps = FiscalPickerProps

const formatYear = (year: number) => String(year).padStart(4, '0')
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

function navigateOptions(event: KeyboardEvent<HTMLDivElement>, columns: number) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  const offsets: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }
  const offset = offsets[event.key]
  if (!offset || !(event.target instanceof HTMLButtonElement)) return
  event.preventDefault()
  const options = Array.from(event.currentTarget.querySelectorAll('button'))
  for (let index = options.indexOf(event.target) + offset; index >= 0 && index < options.length; index += offset) {
    if (!options[index].disabled) {
      options[index].focus()
      return
    }
  }
}

function FiscalHeading({ label, unit, previous, next }: {
  label: string; unit: 'year' | 'month'; previous?: () => void; next?: () => void
}) {
  const { messages: t } = useSteadyConfig()
  return <div className="cx-period-heading">
    <button className="cx-date-time-icon" type="button" aria-label={unit === 'month' ? t.previousMonth : t.previousYear}
      disabled={!previous} onClick={previous}><PrimitiveIcon name="chevronLeft" size={16} /></button>
    <span aria-live="polite">{label}</span>
    <button className="cx-date-time-icon" type="button" aria-label={unit === 'month' ? t.nextMonth : t.nextYear}
      disabled={!next} onClick={next}><PrimitiveIcon name="chevronRight" size={16} /></button>
  </div>
}

function quarterIndex(value?: string | null) {
  if (!value || !/^\d{4}-Q[1-4]$/.test(value) || value.startsWith('0000')) return undefined
  return Number(value.slice(0, 4)) * 4 + Number(value.slice(6)) - 1
}

function QuarterPanel({ selected, min, max, onSelect }: {
  selected?: number; min: number; max: number; onSelect: (quarter: string) => void
}) {
  const { messages: t, locale, timeZone } = useSteadyConfig()
  const now = calendarToday(timeZone)
  const preferred = clamp(selected ?? now.year * 4 + Math.floor((now.month - 1) / 3), min, max)
  const firstYear = Math.floor(min / 4)
  const lastYear = Math.floor(max / 4)
  const [page, setPage] = useState(() => Math.floor(preferred / 4))
  const year = clamp(page, firstYear, lastYear)
  if (min > max) return <p className="cx-date-time-empty">{t.noQuarters}</p>
  const heading = message(t.yearHeading, { year: formatYear(year) })
  return <div className="cx-period-picker">
    <FiscalHeading label={heading} unit="year" previous={year > firstYear ? () => setPage(year - 1) : undefined}
      next={year < lastYear ? () => setPage(year + 1) : undefined} />
    <div className="cx-period-grid cx-quarter-grid" role="group" aria-label={heading} onKeyDown={event => navigateOptions(event, 2)}>
      {Array.from({ length: 4 }, (_, index) => {
        const quarter = year * 4 + index
        return <button key={quarter} type="button" disabled={quarter < min || quarter > max} aria-pressed={quarter === selected}
          data-picker-focus={quarter === preferred || undefined}
          onClick={() => onSelect(`${formatYear(year)}-Q${index + 1}`)}>
          <span>Q{index + 1}</span><span>{message(t.quarterRange, { start: index * 3 + 1, end: index * 3 + 3, first: shortMonth(locale,index * 3), last: shortMonth(locale,index * 3 + 2) })}</span>
        </button>
      })}
    </div>
  </div>
}

export function SteadyQuarterPickerInput({
  label, value, defaultValue = null, onChange, min, max, ...field
}: SteadyQuarterPickerInputProps) {
  const { messages: t } = useSteadyConfig()
  const [current, commit] = useDateTimeValue(value, defaultValue, onChange)
  const selected = quarterIndex(current)
  return <DateTimePickerField {...field} label={label ?? t.quarter} display={selected === undefined ? '' : current ?? ''} placeholder="YYYY-Q1"
    onClear={() => commit(null)}>
    {close => <QuarterPanel key={selected} selected={selected} min={quarterIndex(min) ?? 4} max={quarterIndex(max) ?? 9999 * 4 + 3}
      onSelect={quarter => { commit(quarter); close() }} />}
  </DateTimePickerField>
}

// UTC day numbers keep week boundaries independent of time zones and daylight saving.
const dayMs = 86_400_000
function utcDay(year: number, month: number, date: number) {
  const utc = new Date(0)
  return utc.setUTCFullYear(year, month, date) / dayMs
}
const fromDay = (day: number) => new Date(day * dayMs)
const mondayOf = (day: number) => day - (fromDay(day).getUTCDay() + 6) % 7
const firstIsoMonday = (year: number) => mondayOf(utcDay(year, 0, 4))

function weekMonday(value?: string | null) {
  if (!value || !/^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$/.test(value) || value.startsWith('0000')) return undefined
  const year = Number(value.slice(0, 4))
  const day = firstIsoMonday(year) + (Number(value.slice(6)) - 1) * 7
  return day < firstIsoMonday(year + 1) ? day : undefined
}

function isoWeek(monday: number) {
  // The Thursday of the row determines its ISO week-year.
  const year = fromDay(monday + 3).getUTCFullYear()
  const number = (monday - firstIsoMonday(year)) / 7 + 1
  return `${formatYear(year)}-W${padTimePart(number)}`
}

function monthIndex(day: number) {
  const date = fromDay(day)
  return date.getUTCFullYear() * 12 + date.getUTCMonth()
}

function WeekPanel({ selected, min, max, onSelect }: {
  selected?: number; min: number; max: number; onSelect: (week: string) => void
}) {
  const { messages: t, locale, timeZone } = useSteadyConfig()
  const now = calendarToday(timeZone)
  const preferred = clamp(selected ?? mondayOf(utcDay(now.year, (now.month - 1), now.day)), min, max)
  const firstMonth = monthIndex(min + 3)
  const lastMonth = monthIndex(max + 3)
  const [page, setPage] = useState(() => monthIndex(preferred + 3))
  const month = clamp(page, firstMonth, lastMonth)
  if (min > max) return <p className="cx-date-time-empty">{t.noWeeks}</p>
  const year = Math.floor(month / 12)
  const monthOfYear = month % 12
  const heading = fromDay(utcDay(year, monthOfYear, 1)).toLocaleDateString(locale, { year: 'numeric', month: 'long', timeZone: 'UTC' })
  const shortDay = (date: Date) => date.toLocaleDateString(locale, { month:'short', day:'numeric', timeZone:'UTC' })
  const weekdays = Array.from({length:7}, (_, day) => new Date(Date.UTC(2024,0,1 + day))
    .toLocaleDateString(locale, { weekday: 'narrow', timeZone: 'UTC' }))
  const start = mondayOf(utcDay(year, monthOfYear, 1))
  const end = mondayOf(utcDay(year, monthOfYear + 1, 0))
  return <div className="cx-period-picker cx-week-picker">
    <FiscalHeading label={heading} unit="month" previous={month > firstMonth ? () => setPage(month - 1) : undefined}
      next={month < lastMonth ? () => setPage(month + 1) : undefined} />
    <div className="cx-week-columns" aria-hidden="true"><span>{t.weekShort}</span>{weekdays.map((day, i) => <span key={i}>{day}</span>)}</div>
    <div className="cx-period-grid cx-week-grid" role="group" aria-label={heading} onKeyDown={event => navigateOptions(event, 1)}>
      {Array.from({ length: (end - start) / 7 + 1 }, (_, index) => {
        const monday = start + index * 7
        const week = isoWeek(monday)
        const dates = weekdays.map((_, offset) => fromDay(monday + offset))
        return <button className="cx-week-row" key={monday} type="button"
          aria-pressed={monday === selected} disabled={monday < min || monday > max}
          aria-label={message(t.weekRange, { week, start: shortDay(dates[0]), end: shortDay(dates[6]) })}
          data-picker-focus={monday === preferred || undefined} onClick={() => onSelect(week)}>
          <span>{week.slice(-2)}</span>
          {dates.map((date, offset) => <span key={offset} data-adjacent={date.getUTCMonth() !== monthOfYear || undefined}>
            {date.getUTCDate()}
          </span>)}
        </button>
      })}
    </div>
  </div>
}

export function SteadyWeekPickerInput({
  label, value, defaultValue = null, onChange, min, max, ...field
}: SteadyWeekPickerInputProps) {
  const { messages: t } = useSteadyConfig()
  const [current, commit] = useDateTimeValue(value, defaultValue, onChange)
  const selected = weekMonday(current)
  return <DateTimePickerField {...field} label={label ?? t.week} display={selected === undefined ? '' : current ?? ''} placeholder="YYYY-Www"
    onClear={() => commit(null)}>
    {close => <WeekPanel key={selected} selected={selected} min={weekMonday(min) ?? firstIsoMonday(1)}
      max={weekMonday(max) ?? firstIsoMonday(10000) - 7} onSelect={week => { commit(week); close() }} />}
  </DateTimePickerField>
}
