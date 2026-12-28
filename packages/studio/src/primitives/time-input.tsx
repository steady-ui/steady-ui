import { message } from '../tokens/control-messages'
import { useSteadyConfig } from '../tokens/provider'
import { useRef, useState } from 'react'
import { PrimitiveIcon } from '../tokens/primitive-icons'
import { isComposerImeEvent } from '../tokens/keyboard'
import { DateTimeClear, DateTimeField, useDateTimeValue, type DateTimeFieldProps, type DateTimeValueProps } from './date-time-field'
import { formatTime, timeSeconds } from './date-time-values'

export type SteadyTimeInputProps = DateTimeFieldProps & DateTimeValueProps<string> & {
  withSeconds?: boolean
  minTime?: string
  maxTime?: string
}

const segments = [
  { name: 'hour', placeholder: 'HH', max: 23, step: 3600 },
  { name: 'minute', placeholder: 'mm', max: 59, step: 60 },
  { name: 'second', placeholder: 'ss', max: 59, step: 1 },
] as const

export function TimeInputControl({
  label: fieldLabel, description, error, disabled, clearable, value, defaultValue = '', onChange,
  minTime, maxTime, withSeconds = false, onDraftChange,
}: SteadyTimeInputProps & { onDraftChange?: (value: string | null | undefined) => void }) {
  const { messages: t } = useSteadyConfig()
  const label = fieldLabel ?? t.time
  const [current, commit] = useDateTimeValue(value, defaultValue, onChange)
  const [draft, setDraft] = useState<{ base: string; withSeconds: boolean; parts: string[] } | null>(null)
  const [showError, setShowError] = useState(false)
  const firstInput = useRef<HTMLInputElement>(null)
  const visibleSegments = segments.slice(0, withSeconds ? 3 : 2)
  const currentSeconds = timeSeconds(current)
  const currentParts = currentSeconds === undefined ? visibleSegments.map(() => '') : formatTime(currentSeconds, withSeconds).split(':')
  const hasDraft = !!draft && draft.base === current && draft.withSeconds === withSeconds && !disabled
  if (draft && !hasDraft) setDraft(null)
  const parts = hasDraft ? draft.parts : currentParts
  const resolution = withSeconds ? 1 : 60
  const minimum = Math.ceil((timeSeconds(minTime) ?? 0) / resolution) * resolution
  const maximum = Math.floor((timeSeconds(maxTime) ?? 86399) / resolution) * resolution

  function validation(next: string[]) {
    if (next.some((part, index) => !part || Number(part) > visibleSegments[index].max)) return message(t.invalidTime, { format: withSeconds ? 'HH:mm:ss' : 'HH:mm' })
    const seconds = timeSeconds(next.map(part => part.padStart(2, '0')).join(':'))!
    if (minimum > maximum) return t.noTime
    if (seconds < minimum) return message(t.timeMin, { value: formatTime(minimum, withSeconds) })
    if (seconds > maximum) return message(t.timeMax, { value: formatTime(maximum, withSeconds) })
  }
  const formatParts = (next: string[]) => next.map(part => part.padStart(2, '0')).join(':')
  function change(next: string) {
    setDraft(null)
    setShowError(false)
    onDraftChange?.(undefined)
    commit(next)
  }
  function edit(index: number, text: string) {
    if (!/^\d{0,2}$/.test(text)) return
    const next = parts.map((part, i) => i === index ? text : part)
    if (next.every(part => !part)) change('')
    else if (next.every(part => part.length === 2) && !validation(next)) change(next.join(':'))
    else {
      setDraft({ base: current, withSeconds, parts: next })
      setShowError(false)
      onDraftChange?.(validation(next) ? null : formatParts(next))
    }
  }
  function finish() {
    if (!hasDraft) return
    if (validation(parts)) setShowError(true)
    else change(formatParts(parts))
  }
  const hasParts = parts.some(Boolean)
  const base = parts.reduce((sum, part, i) => sum + Math.min(Number(part), visibleSegments[i].max) * visibleSegments[i].step, 0)
  function step(unit: number, direction: number) {
    if (disabled || minimum > maximum) return
    const next = hasParts ? base + direction * unit : direction > 0 ? minimum : maximum
    change(formatTime(Math.max(minimum, Math.min(maximum, next)), withSeconds))
  }
  const visibleError = error || (hasDraft && showError ? validation(parts) : undefined)
  return <DateTimeField label={label} description={description} error={visibleError}>
    {attributes => <div className="cx-date-time-control" role="group" aria-labelledby={attributes.id + '-label'}
      aria-describedby={attributes['aria-describedby']} onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) finish()
      }}>
      <div className="cx-time-segments">
        {visibleSegments.map((segment, index) => <span className="cx-time-segment" key={segment.name}>
          {index > 0 && <span aria-hidden="true">:</span>}
          <input {...attributes} id={index === 0 ? attributes.id : undefined} ref={index === 0 ? firstInput : undefined}
            type="text" inputMode="numeric" autoComplete="off" maxLength={2} disabled={disabled} role="spinbutton"
            aria-label={t[segment.name]} aria-valuemin={0} aria-valuemax={segment.max}
            aria-valuenow={parts[index] && Number(parts[index]) <= segment.max ? Number(parts[index]) : undefined}
            placeholder={segment.placeholder} value={parts[index]} onFocus={event => event.currentTarget.select()}
            onChange={event => edit(index, event.currentTarget.value)}
            onKeyDown={event => {
              if (isComposerImeEvent(event.nativeEvent)) return
              if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
                event.preventDefault()
                step(segment.step, event.key === 'ArrowUp' ? 1 : -1)
                event.currentTarget.select()
              } else if (event.key === 'Enter' && hasDraft) {
                event.preventDefault()
                finish()
              }
            }} />
        </span>)}
      </div>
      {clearable && hasParts && <DateTimeClear label={message(t.clearField, { name: label })} disabled={disabled} onClick={() => {
        change('')
        firstInput.current?.focus()
      }} />}
      <button className="cx-date-time-icon" type="button" aria-label={t.minusMinute}
        disabled={disabled || minimum > maximum || (hasParts && base <= minimum)} onClick={() => step(60, -1)}>
        <PrimitiveIcon name="chevronDown" size={14} />
      </button>
      <button className="cx-date-time-icon" type="button" aria-label={t.plusMinute}
        disabled={disabled || minimum > maximum || (hasParts && base >= maximum)} onClick={() => step(60, 1)}>
        <PrimitiveIcon name="chevronUp" size={14} />
      </button>
    </div>}
  </DateTimeField>
}

export function SteadyTimeInput(props: SteadyTimeInputProps) {
  return <TimeInputControl {...props} />
}
