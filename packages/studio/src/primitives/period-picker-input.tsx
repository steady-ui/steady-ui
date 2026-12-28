import { message } from '../tokens/control-messages'
import { useSteadyConfig } from '../tokens/provider'
import { useState, type KeyboardEvent } from 'react'
import { PrimitiveIcon } from '../tokens/primitive-icons'
import { DateTimePickerField, useDateTimeValue, type DateTimeFieldProps, type DateTimeValueProps } from './date-time-field'
import { calendarToday, shortMonth, padTimePart } from './date-time-values'

export type SteadyMonthPickerInputProps = DateTimeFieldProps & DateTimeValueProps<string | null> & {
  min?: string
  max?: string
}

export type SteadyYearPickerInputProps = DateTimeFieldProps & DateTimeValueProps<number | null> & {
  minYear?: number
  maxYear?: number
}

const formatYear = (year: number) => String(year).padStart(4, '0')
const isYear = (value?: number | null): value is number => value != null && Number.isInteger(value) && value >= 1 && value <= 9999

function monthIndex(value?: string | null) {
  if (!value || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value) || value.startsWith('0000')) return undefined
  return Number(value.slice(0, 4)) * 12 + Number(value.slice(5)) - 1
}

function navigateGrid(event: KeyboardEvent<HTMLDivElement>) {
  if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return
  const offsets: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 }
  const step = offsets[event.key]
  if (!step || !(event.target instanceof HTMLButtonElement)) return
  const cells = Array.from(event.currentTarget.children)
  let index = cells.indexOf(event.target) + step
  for (; index >= 0 && index < cells.length; index += step) {
    const cell = cells[index]
    if (cell instanceof HTMLButtonElement && !cell.disabled) {
      event.preventDefault()
      cell.focus()
      return
    }
  }
}

function PeriodPanel({ unit, selected, min, max, onSelect }: {
  unit: 'month' | 'year'
  selected?: number
  min: number
  max: number
  onSelect: (value: number) => void
}) {
  const { messages: t, locale, timeZone } = useSteadyConfig()
  const month = unit === 'month'
  const today = calendarToday(timeZone)
  const current = month ? today.year * 12 + today.month - 1 : today.year
  const size = month ? 12 : 10
  const page = (value: number) => Math.floor(value / size) * size
  const clamp = (value: number) => Math.max(min, Math.min(max, value))
  const preferred = clamp(selected ?? current)
  const [pageStart, setPageStart] = useState(() => page(preferred))
  if (min > max) return <p className="cx-date-time-empty">{month ? t.noMonths : t.noYears}</p>
  const start = page(clamp(pageStart))
  const heading = month ? message(t.yearHeading, { year: formatYear(start / 12) }) : formatYear(Math.max(1, start)) + '–' + formatYear(start + 9)
  const first = month ? start : start - 1
  return <div className="cx-period-picker">
    <div className="cx-period-heading">
      <button className="cx-date-time-icon" type="button" aria-label={month ? t.previousYear : t.previousDecade}
        disabled={start <= page(min)} onClick={() => setPageStart(start - size)}><PrimitiveIcon name="chevronLeft" size={16} /></button>
      <span aria-live="polite">{heading}</span>
      <button className="cx-date-time-icon" type="button" aria-label={month ? t.nextYear : t.nextDecade}
        disabled={start >= page(max)} onClick={() => setPageStart(start + size)}><PrimitiveIcon name="chevronRight" size={16} /></button>
    </div>
    <div className="cx-period-grid" role="group" aria-label={heading} onKeyDown={navigateGrid}>
      {Array.from({ length: 12 }, (_, index) => {
        const value = first + index
        if (!month && !isYear(value)) return <span key={value} aria-hidden="true" />
        return <button key={value} type="button" disabled={value < min || value > max} aria-pressed={value === selected}
          data-adjacent={!month && (index === 0 || index === 11) || undefined}
          data-picker-focus={value === preferred || undefined} onClick={() => onSelect(value)}>
          {month ? shortMonth(locale, index) : formatYear(value)}
        </button>
      })}
    </div>
  </div>
}

export function SteadyMonthPickerInput({
  label, value, defaultValue = null, onChange, min, max, ...field
}: SteadyMonthPickerInputProps) {
  const { messages: t } = useSteadyConfig()
  const [current, commit] = useDateTimeValue(value, defaultValue, onChange)
  const selected = monthIndex(current)
  return <DateTimePickerField {...field} label={label ?? t.month} display={current ?? ''} placeholder="YYYY-MM" onClear={() => commit(null)}>
    {close => <PeriodPanel key={selected} unit="month" selected={selected}
      min={monthIndex(min) ?? 12} max={monthIndex(max) ?? 9999 * 12 + 11}
      onSelect={index => { commit(formatYear(Math.floor(index / 12)) + '-' + padTimePart(index % 12 + 1)); close() }} />}
  </DateTimePickerField>
}

export function SteadyYearPickerInput({
  label, value, defaultValue = null, onChange, minYear, maxYear, ...field
}: SteadyYearPickerInputProps) {
  const { messages: t } = useSteadyConfig()
  const [current, commit] = useDateTimeValue(value, defaultValue, onChange)
  const selected = isYear(current) ? current : undefined
  return <DateTimePickerField {...field} label={label ?? t.year} display={selected === undefined ? '' : formatYear(selected)} placeholder="YYYY" onClear={() => commit(null)}>
    {close => <PeriodPanel key={selected} unit="year" selected={selected} min={isYear(minYear) ? minYear : 1} max={isYear(maxYear) ? maxYear : 9999}
      onSelect={year => { commit(year); close() }} />}
  </DateTimePickerField>
}
