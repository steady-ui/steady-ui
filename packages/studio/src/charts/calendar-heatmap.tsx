import { numberFormat } from '../tokens/number-formats'
import { useSteadyConfig } from '../tokens/provider'
import { useSteadyText } from '../tokens/locale'
import { memo, useMemo, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { CalendarGrid, type CalendarTile } from '../primitives/calendar-grid'
import { monthCells } from '../primitives/calendar-month'
import { goalProgress } from './goal-progress'

/** A dated record can have details even before its numeric value is available. */
export type CalendarHeatmapRecord = {
  value: number | null
  target?: number
  fields?: readonly { label: string; value: string }[]
}
export type CalendarHeatmapData = Readonly<Record<string, number | CalendarHeatmapRecord | null | undefined>>
export type CalendarHeatmapProps = {
  /** Keys in data are YYYY-MM-DD. */
  data: CalendarHeatmapData
  variant?: 'heatmap' | 'rings'
  /** Default daily target in rings mode. A record can override it for a single day. */
  target?: number
  label?: string
  day?: string
  onDayChange?: (day: string) => void
  formatValue?: (value: number, day: string) => string
  color?: string
  negativeColor?: string
  withMonthLabel?: boolean
  /** 0 = Sunday (default), 1 = Monday. */
  weekStartsOn?: 0 | 1
} & (
  | { month: string; startDate?: string; endDate?: string }
  | { month?: never; startDate: string; endDate: string }
)

const dayMilliseconds = 86_400_000

function parseDay(key: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return NaN
  const time = Date.parse(key + 'T00:00:00Z')
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === key ? time : NaN
}

function rangeCells(startDate: string, endDate: string, weekStartsOn: 0 | 1 = 0, isEnglish = false) {
  const start = parseDay(startDate)
  const end = parseDay(endDate)
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end) return null

  const offset = (new Date(start).getUTCDay() - weekStartsOn + 7) % 7
  const count = (end - start) / dayMilliseconds + 1
  const columns = Math.ceil((offset + count) / 7)
  const dates: (string | null)[] = Array(columns * 7).fill(null)
  const months = new Map<number, string>()
  for (let i = 0; i < count; i++) {
    const date = new Date(start + i * dayMilliseconds).toISOString().slice(0, 10)
    const column = Math.floor((offset + i) / 7)
    dates[((offset + i) % 7) * columns + column] = date
    if (i === 0 || date.endsWith('-01')) {
      const month = Number(date.slice(5, 7))
      const previous = months.get(column)
      months.set(column, previous ? `${previous}/${month}` : String(month))
    }
  }
  return { dates, columns, months: Array.from(months, ([column, label]) => ({ column, label: isEnglish ? String(label) : label + '月' })) }
}

export function CalendarHeatmap(inputProps: CalendarHeatmapProps) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const { month, startDate, endDate, data, variant = 'heatmap', target,
  label = variant === 'rings' ? translate('Daily goals', '每日目标') : translate('Calendar heatmap', '日历热图'), day, onDayChange,
  formatValue = String, color, negativeColor, withMonthLabel = true, weekStartsOn = 0 } = inputProps
  const [localDay, setLocalDay] = useState('')
  const hasRange = startDate !== undefined || endDate !== undefined
  const monthlyDates = month === undefined || (startDate !== undefined && endDate !== undefined) ? [] : monthCells(month, weekStartsOn)
  const start = startDate ?? monthlyDates.find(Boolean) ?? ''
  const end = endDate ?? monthlyDates.filter(Boolean).at(-1) ?? ''
  const select = (next: string) => {
    if (day === undefined) setLocalDay(next)
    onDayChange?.(next)
  }
  if (variant === 'rings') {
    if (!Number.isFinite(parseDay(start)) || !Number.isFinite(parseDay(end)) || start > end) {
      return <p className="cx-heatmap-empty">{hasRange ? translate('Invalid date range', '无效日期范围') : translate('Invalid month', '无效月份')}</p>
    }
    return <GoalCalendar key={start + end + weekStartsOn} start={start} end={end} data={data} target={target}
      label={label} day={day ?? localDay} onSelect={select} formatValue={formatValue} color={color}
      withMonthLabel={withMonthLabel} weekStartsOn={weekStartsOn} />
  }
  const range = hasRange ? rangeCells(start, end, weekStartsOn, isEnglish) : null
  const dates = hasRange ? range?.dates ?? [] : monthlyDates
  const columns = range?.columns ?? 7
  const tiles = dates.map((date, index): CalendarTile | null => {
    if (!date) return null
    const entry = data[date]
    const record = entry !== null && typeof entry === 'object' ? entry : undefined
    const raw = record ? record.value : entry
    const value = typeof raw === 'number' && Number.isFinite(raw) ? raw : null
    const reading = value === null ? '—' : formatValue(value, date)
    const available = value !== null || record !== undefined
    const slot = range ? Math.floor(index / columns) : index % 7
    const weekday = (slot + weekStartsOn) % 7
    return {
      key: date, label: String(Number(date.slice(-2))), heading: date, value, reading, available,
      selected: available && date === (day ?? localDay), weekend: weekday === 0 || weekday === 6,
      fields: record?.fields ?? (available ? [{ label, value: reading }] : [{ label: translate('Record', '记录'), value: translate('No record', '未记录') }]),
    }
  })
  const peak = tiles.reduce((max, tile) => Math.max(max, Math.abs(tile?.value ?? 0)), 0)
  for (const tile of tiles) {
    if (tile && tile.value !== null && tile.value !== 0) tile.strength = 9 + 30 * (Math.abs(tile.value) / peak)
  }
  if (!dates.length) return <p className="cx-heatmap-empty">{hasRange ? translate('Invalid date range', '无效日期范围') : translate('Invalid month', '无效月份')}</p>
  const grid = <CalendarGrid key={range ? `${month}/${startDate}/${endDate}/${weekStartsOn}` : `${month}/${weekStartsOn}`}
    tiles={tiles} daily columns={columns} label={label} weekStartsOn={weekStartsOn}
    monthLabels={range ? (withMonthLabel ? range.months : []) : undefined} onSelect={select} />
  return <div className="cx-calendar-heatmap" style={{ '--cx-cal-positive': color, '--cx-cal-negative': negativeColor } as CSSProperties}>
    {!range && withMonthLabel && month && <div className="cx-heatmap-month">{isEnglish ? month : month.slice(0, 4) + ' 年 ' + Number(month.slice(5)) + ' 月'}</div>}
    {range ? <div className="cx-heatmap-scroll">{grid}</div> : grid}
  </div>
}

/** Continue arrow navigation at the row and month boundaries of the individual grids. */
function moveBetweenDates(event: KeyboardEvent<HTMLDivElement>) {
  if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return
  const button = event.target
  if (!(button instanceof HTMLButtonElement) || !button.dataset.day) return
  const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key]
  if (!delta) return
  const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button[data-day]'))
  const step = Math.sign(delta)
  const date = parseDay(button.dataset.day)
  for (let i = buttons.indexOf(button) + step; i >= 0 && i < buttons.length; i += step) {
    const next = buttons[i]
    if (Math.abs(delta) === 7 && (parseDay(next.dataset.day!) - date) % (7 * dayMilliseconds)) continue
    event.preventDefault()
    next.focus()
    return
  }
}

type GoalCalendarProps = Pick<CalendarHeatmapProps, 'data' | 'color' | 'target'> & {
  start: string
  end: string
  label: string
  day: string
  onSelect: (key: string) => void
  formatValue: (value: number, key: string) => string
  withMonthLabel: boolean
  weekStartsOn: 0 | 1
}

type GoalDay = {
  key: string
  reading: string
  target: string
  percent: string
  fields: CalendarTile['fields']
}

function goalMonths({ start, end, data, target, day, formatValue, weekStartsOn }:
  Pick<GoalCalendarProps, 'start' | 'end' | 'data' | 'target' | 'day' | 'formatValue' | 'weekStartsOn'>, translate: ReturnType<typeof useSteadyText>, locale: string) {
  const records = new Map<string, GoalDay>()
  const percentages = numberFormat(locale, 'percent')
  let reached = 0, tracked = 0
  const months = []
  const cursor = new Date(parseDay(start))
  cursor.setUTCDate(1)
  const until = parseDay(end)
  while (cursor.getTime() <= until) {
    const month = cursor.toISOString().slice(0, 7)
    const heading = translate.english ? month : `${month.slice(0, 4)} 年 ${cursor.getUTCMonth() + 1} 月`
    const tiles = monthCells(month, weekStartsOn).map((key): CalendarTile | null => {
      if (!key || key < start || key > end) return null
      const raw = data[key]
      const entry = typeof raw === 'number' ? { value: raw } : raw
      const { actual, goal, fraction, percent } = goalProgress(entry?.value ?? null, entry?.target ?? target, percentages)
      if (fraction !== null) {
        tracked++
        if (fraction === 1) reached++
      }
      const reading = actual === null ? translate('No record', '未记录') : formatValue(actual, key)
      const available = actual !== null || !!entry?.fields?.length
      const targetLabel = goal === null ? translate('No target', '未设目标') : formatValue(goal, key)
      const fields = entry?.fields ?? []
      if (available) records.set(key, { key, reading, target: targetLabel, percent, fields })
      return {
        key, heading: key, label: String(Number(key.slice(-2))), value: actual, reading,
        available, selected: available && key === day, progress: fraction,
        fields: available ? [{ label: translate('Actual', '实际'), value: reading }, { label: translate('Target', '目标'), value: targetLabel },
          { label: translate('Progress', '达成率'), value: percent }, ...fields] : [{ label: translate('Record', '记录'), value: reading }],
      }
    })
    months.push({ month, heading, tiles })
    cursor.setUTCMonth(cursor.getUTCMonth() + 1)
  }
  return { months, reached, tracked, records }
}

// Moving between dates should update the readout without rebuilding a year of grids.
const GoalMonthGrid = memo(CalendarGrid)

function GoalCalendar({ start, end, label, data, target, day, onSelect, formatValue, color, withMonthLabel, weekStartsOn }: GoalCalendarProps) {
  const translate = useSteadyText()
  const { locale } = useSteadyConfig()
  const [preview, setPreview] = useState<string>()
  const { months, reached, tracked, records } = useMemo(
    () => goalMonths({ start, end, data, target, day, formatValue, weekStartsOn }, translate, locale),
    [start, end, data, target, day, formatValue, weekStartsOn, translate, locale],
  )
  const current = records.get(preview ?? '') ?? records.get(day)
  return <div className="cx-calendar-heatmap cx-goal-calendar" style={{ '--cx-cal-positive': color } as CSSProperties}>
    <div className="cx-goal-header"><strong>{label}</strong><span>{translate('Goal met', '达标')} {reached} / {tracked} {translate(' days', '天')}</span></div>
    <div className="cx-goal-months" onKeyDown={moveBetweenDates}>
      {months.map(({ month, heading, tiles }) => <section key={month}>
        {withMonthLabel && <div className="cx-heatmap-month">{heading}</div>}
        <GoalMonthGrid daily columns={7} weekStartsOn={weekStartsOn} label={label + ' · ' + heading}
          tiles={tiles} onInspect={setPreview} onSelect={onSelect} />
      </section>)}
    </div>
    <div className="cx-goal-detail" aria-live="polite" aria-atomic="true">
      {current ? <>
        <time dateTime={current.key}>{current.key}</time>
        <span>{current.reading} / {current.target}</span>
        <strong>{current.percent}</strong>
        {current.fields.map(({ label, value }, i) => <span key={i}>{label} {value}</span>)}
      </> : <span>{records.size ? translate('Select a date to view progress', '选择日期查看进度') : translate('No records', '暂无记录')}</span>}
    </div>
  </div>
}
