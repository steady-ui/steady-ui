import { message } from '../tokens/control-messages'
import { useSteadyConfig } from '../tokens/provider'
import { useRef, useState } from 'react'
import * as Popover from '@radix-ui/react-popover'
import { PrimitiveIcon } from '../tokens/primitive-icons'
import { isComposerImeEvent } from '../tokens/keyboard'
import { SteadyCalendar } from './calendar'
import { DateTimeClear, DateTimeField, DateTimePopover, useDateTimeValue, type DateTimeFieldProps, type DateTimeValueProps } from './date-time-field'
import { calendarDay, MAX_DAY, MIN_DAY } from './date-time-values'

export type SteadyDateInputProps = DateTimeFieldProps & DateTimeValueProps<string | null> & {
  min?: string
  max?: string
  placeholder?: string
  readOnly?: boolean
}

export function SteadyDateInput({
  label: fieldLabel, hideLabel, description, error, disabled, clearable, value, defaultValue = null, onChange,
  min, max, placeholder = 'YYYY-MM-DD', readOnly,
}: SteadyDateInputProps) {
  const { messages: t } = useSteadyConfig()
  const label = fieldLabel ?? t.date
  const [current, commit] = useDateTimeValue(value, defaultValue, onChange)
  const [draft, setDraft] = useState<{ base: string | null; text: string } | null>(null)
  const [open, setOpen] = useState(false)
  const [showError, setShowError] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const returnTo = useRef<HTMLInputElement>(null)
  const locked = disabled || readOnly
  if (draft && (draft.base !== current || locked)) setDraft(null)
  if (locked && open) setOpen(false)
  const text = !locked && draft?.base === current ? draft.text : current ?? ''
  const minimum = calendarDay(min) ?? calendarDay(MIN_DAY)!
  const maximum = calendarDay(max) ?? calendarDay(MAX_DAY)!
  const validRange = minimum.compare(maximum) <= 0

  function validation(text: string) {
    const date = calendarDay(text)
    if (!date) return t.invalidDate
    if (date.compare(minimum) < 0) return message(t.dateMin, { value: minimum.toString() })
    if (date.compare(maximum) > 0) return message(t.dateMax, { value: maximum.toString() })
  }
  function change(next: string | null) {
    setDraft(null)
    setShowError(false)
    commit(next)
  }
  function finish() {
    if (!draft || locked) return
    if (!text.trim()) change(null)
    else setShowError(true)
  }
  const visibleError = error || (showError && draft && text.trim() ? validation(text) : undefined)

  return <DateTimeField label={label} hideLabel={hideLabel} description={description} error={visibleError}>
    {attributes => <DateTimePopover open={open && !locked} onOpenChange={setOpen} label={message(t.calendarFor, { name: label })} returnTo={returnTo}
      field={<>
        <input {...attributes} ref={input} className="cx-date-time-text" value={text} placeholder={placeholder}
          disabled={disabled} readOnly={readOnly} autoComplete="off" spellCheck={false} onBlur={finish}
          onChange={event => {
            const next = event.currentTarget.value
            if (!validation(next)) change(next)
            else {
              setDraft({ base: current, text: next })
              setShowError(false)
            }
          }}
          onKeyDown={event => {
            if (locked || isComposerImeEvent(event.nativeEvent)) return
            if (event.key === 'ArrowDown' && event.altKey) {
              event.preventDefault()
              returnTo.current = input.current
              setOpen(true)
            } else if (event.key === 'Escape' && !open && draft) {
              event.preventDefault()
              event.stopPropagation()
              setDraft(null)
              setShowError(false)
            } else if (event.key === 'Enter' && draft) {
              event.preventDefault()
              finish()
            }
          }} />
        {clearable && text && !readOnly && <DateTimeClear label={message(t.clearField, { name: label })} disabled={disabled} onClick={() => {
          returnTo.current = input.current
          setOpen(false)
          change(null)
          input.current?.focus()
        }} />}
        <Popover.Trigger asChild>
          <button type="button" className="cx-date-time-icon" aria-label={message(t.openCalendarFor, { name: label })} disabled={locked}
            onClick={() => { returnTo.current = null }}>
            <PrimitiveIcon name="calendar" size={16} />
          </button>
        </Popover.Trigger>
      </>}>
      {validRange ? <SteadyCalendar value={calendarDay(current) ?? null} min={minimum} max={maximum}
        onChange={date => { change(date.toString()); setOpen(false) }} /> : <p className="cx-date-time-empty">{t.noDates}</p>}
    </DateTimePopover>}
  </DateTimeField>
}
