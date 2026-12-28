import { message } from '../tokens/control-messages'
import { useSteadyConfig } from '../tokens/provider'
import { useId, useRef, useState } from 'react'
import type { CalendarDate } from '@internationalized/date'
import { Button, CalendarCell, CalendarGrid, Dialog, DialogTrigger, Popover, Heading, I18nProvider, RangeCalendar } from 'react-aria-components'
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useSteadyPortalTheme } from '../tokens/theme'
import { calendarDay } from './date-time-values'
import './date-picker-input.css'

/** Inclusive calendar days, written as YYYY-MM-DD. */
export type DateRange = readonly [start: string, end: string]
export type DatePickerInputProps = {
  label?: string
  value?: DateRange | null
  defaultValue?: DateRange | null
  onChange?: (value: DateRange | null) => void
  min?: string
  max?: string
  disabled?: boolean
}

function rangeError(t: ReturnType<typeof useSteadyConfig>['messages'], [start, end]: DateRange, min?: string, max?: string) {
  if (!start && !end) return ''
  if (!start || !end) return t.rangeIncomplete
  if (!calendarDay(start) || !calendarDay(end)) return t.invalidRange
  if (end < start) return t.rangeOrder
  if (min && start < min) return message(t.rangeMin, { value: min })
  if (max && end > max) return message(t.rangeMax, { value: max })
  return ''
}

export function DatePickerInput({ label: fieldLabel, value, defaultValue = null, onChange, min, max, disabled }: DatePickerInputProps) {
  const { messages: t, locale, portalContainer } = useSteadyConfig()
  const label = fieldLabel ?? t.dateRange
  const [local, setLocal] = useState(defaultValue)
  const selected = value === undefined ? local : value
  const [draft, setDraft] = useState<{ base: string; dates: DateRange } | null>(null)
  const [showError, setShowError] = useState(false)
  const [open, setOpen] = useState(false)
  const base = selected?.join('/') ?? ''
  // External edits (including a chart brush) replace any unfinished text.
  if (draft && draft.base !== base) setDraft(null)
  const dates: DateRange = draft?.base === base ? draft.dates : selected ?? ['', '']
  const error = draft && showError ? rangeError(t, dates, min, max) : ''
  const startInput = useRef<HTMLInputElement>(null)
  const errorId = useId()
  const theme = useSteadyPortalTheme()
  const start = calendarDay(selected?.[0]), end = calendarDay(selected?.[1])
  function commit(next: DateRange | null) {
    setDraft(null)
    setShowError(false)
    if (value === undefined) setLocal(next)
    if (next?.[0] !== selected?.[0] || next?.[1] !== selected?.[1]) onChange?.(next)
  }
  function edit(index: number, text: string) {
    const next: DateRange = index === 0 ? [text, dates[1]] : [dates[0], text]
    setShowError(false)
    if (!rangeError(t, next, min, max)) commit(next[0] ? next : null)
    else setDraft({ base, dates: next })
  }
  return <div className="cx-date-range" role="group" aria-label={label}>
    <span className="cx-date-label">{label}</span>
    <div className="cx-date-fields" onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setShowError(true)
    }}>
      {([t.startDate, t.endDate] as const).map((name, i) => <span className="cx-date-part" key={name}>
        {i === 1 && <span aria-hidden="true" className="cx-date-separator">–</span>}
        <input aria-label={name} ref={i === 0 ? startInput : undefined} value={dates[i]}
          disabled={disabled} placeholder="YYYY-MM-DD" autoComplete="off" spellCheck={false}
          aria-invalid={error ? true : undefined} aria-describedby={error ? errorId : undefined}
          onChange={e => edit(i, e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter') { e.preventDefault(); setShowError(true) }
            if (e.key === 'Escape') { setDraft(null); setShowError(false) }
          }} />
      </span>)}
      <button type="button" className="cx-date-clear" data-empty={!dates[0] && !dates[1] || undefined}
        disabled={disabled || (!dates[0] && !dates[1])} aria-label={t.clearRange}
        onClick={() => { commit(null); startInput.current?.focus() }}><X size={14} /></button>
      <DialogTrigger isOpen={open && !disabled} onOpenChange={setOpen}>
        <Button isDisabled={disabled} aria-label={t.openCalendar}><CalendarDays size={15} /></Button>
        <Popover {...theme} UNSTABLE_portalContainer={portalContainer ?? undefined} className={theme.className + ' cx-range-popover'} placement="bottom end" offset={5} containerPadding={8}>
          <Dialog aria-label={label}>
            <I18nProvider locale={locale}><RangeCalendar<CalendarDate> aria-label={label} autoFocus
              minValue={calendarDay(min)} maxValue={calendarDay(max)}
              value={start && end ? { start, end } : null}
              onChange={r => { commit([r.start.toString(), r.end.toString()]); setOpen(false) }}>
              <header><Button slot="previous" aria-label={t.previousMonth}><ChevronLeft size={16} /></Button>
                <Heading /><Button slot="next" aria-label={t.nextMonth}><ChevronRight size={16} /></Button></header>
              <CalendarGrid>{date => <CalendarCell date={date} />}</CalendarGrid>
            </RangeCalendar></I18nProvider>
          </Dialog>
        </Popover>
      </DialogTrigger>
    </div>
    {error && <small id={errorId} role="alert">{error}</small>}
  </div>
}
export { DatePickerInput as SteadyDatePickerInput }
