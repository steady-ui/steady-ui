import { useSteadyConfig } from '../tokens/provider'
import { useState } from 'react'
import type { CalendarDate } from '@internationalized/date'
import { SteadyCalendar } from './calendar'
import { DateTimePickerField, useDateTimeValue, type DateTimeFieldProps, type DateTimeValueProps } from './date-time-field'
import { calendarDay, formatTime, MAX_DAY, MIN_DAY, timeSeconds } from './date-time-values'
import { TimeInputControl } from './time-input'

export type SteadyDateTimePickerProps = DateTimeFieldProps & DateTimeValueProps<string | null> & {
  withSeconds?: boolean
  /** Controls emitted values. Both space-separated and ISO local strings are accepted. */
  valueFormat?: 'space' | 'iso'
}

function DateTimePanel({ initialDate, initialTime, withSeconds, clearable, onConfirm, onClear }: {
  initialDate: CalendarDate | null
  initialTime: string
  withSeconds: boolean
  clearable: boolean
  onConfirm: (date: CalendarDate, time: string) => void
  onClear: () => void
}) {
  const { messages: t } = useSteadyConfig()
  const [date, setDate] = useState(initialDate)
  const [time, setTime] = useState(initialTime)
  const [draftTime, setDraftTime] = useState<string | null | undefined>(undefined)
  const chosenTime = draftTime === undefined ? time : draftTime
  return <>
    <SteadyCalendar value={date} min={calendarDay(MIN_DAY)} max={calendarDay(MAX_DAY)} onChange={setDate} />
    <div className="cx-date-time-footer">
      <TimeInputControl value={time} onChange={setTime} withSeconds={withSeconds} onDraftChange={setDraftTime} />
      <div className="cx-date-time-actions">
        {clearable && <button type="button" onClick={onClear}>{t.clearValue}</button>}
        <button type="button" data-primary disabled={!date || !chosenTime}
          onClick={() => { if (date && chosenTime) onConfirm(date, chosenTime) }}>{t.confirm}</button>
      </div>
    </div>
  </>
}

export function SteadyDateTimePicker({
  label: fieldLabel, value, defaultValue = null, onChange, withSeconds = false, clearable = true,
  valueFormat = 'space', ...field
}: SteadyDateTimePickerProps) {
  const { messages: t } = useSteadyConfig()
  const [current, commit] = useDateTimeValue(value, defaultValue, onChange)
  const [day, clock] = current?.split(/[ T]/) ?? []
  const date = calendarDay(day)
  const seconds = timeSeconds(clock)
  const valid = !!date && seconds !== undefined && current?.length === day.length + 1 + clock.length
  const time = formatTime(valid ? seconds : 0, withSeconds)
  const placeholder = 'YYYY-MM-DD HH:mm' + (withSeconds ? ':ss' : '')
  return <DateTimePickerField {...field} label={fieldLabel ?? t.dateTime} display={valid ? day + ' ' + time : ''} placeholder={placeholder}
    icon="calendarClock" onClear={() => commit(null)}>
    {close => <DateTimePanel key={String(withSeconds) + current} initialDate={valid ? date : null} initialTime={time}
      withSeconds={withSeconds} clearable={clearable}
      onConfirm={(nextDate, nextTime) => {
        commit(nextDate.toString() + (valueFormat === 'iso' ? 'T' : ' ') + nextTime)
        close()
      }} onClear={() => { commit(null); close() }} />}
  </DateTimePickerField>
}
