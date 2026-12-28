import { monthDays, monthCells } from '../primitives/calendar-month'
import { accountDays, type SteadyAccountSnapshot } from './investment-account'
import { isoDay } from './investment-ui'

export const calendarScales = ['日', '周', '月', '年'] as const
export type CalendarScale = (typeof calendarScales)[number]

export function calendarEntries(snapshots: readonly SteadyAccountSnapshot[], isEnglish = false) {
  const days = accountDays(snapshots)
  return days.map((row, i) => {
    const start = days[i - 1]?.day ?? row.day
    const elapsed = (Date.parse(row.day) - Date.parse(start)) / 86400000
    let detail = start + ' → ' + row.day
    if (!i) detail = isEnglish ? 'Start' : '统计起点'
    else if (row.netFlow === null) detail += isEnglish ? ' · Cash flow missing' : ' · 资金变动待补充'
    else if (row.gain === null) detail += isEnglish ? ' · Valuation missing' : ' · 资产估值待补充'
    else if (elapsed > 1) detail += isEnglish ? ' · ' + elapsed + ' days' : ' · 跨 ' + elapsed + ' 天'
    return { day: row.day, gain: row.gain, rate: row.rate, baseline: i === 0, detail }
  })
}
export type CalendarEntry = ReturnType<typeof calendarEntries>[number]
export function summarize(entries: readonly CalendarEntry[]) {
  const intervals = entries.filter((e) => !e.baseline)
  const partial = intervals.some((e) => e.gain === null)
  const rateUnavailable = intervals.some((e) => e.gain !== null && e.rate === null)
  const amount =
    intervals.length && !partial
      ? intervals.reduce((sum, e) => sum + Math.round(e.gain! * 100), 0) / 100
      : null
  const percent =
    intervals.length && intervals.every((e) => e.rate !== null)
      ? (intervals.reduce((total, e) => total * (1 + e.rate!), 1) - 1) * 100
      : null
  return {
    amount,
    percent,
    count: intervals.length,
    partial,
    rateUnavailable,
    lastDay: entries.at(-1)?.day,
  }
}
export function shiftMonth(month: string, offset: number) {
  const [year, monthNumber] = month.split('-').map(Number)
  return isoDay(new Date(Date.UTC(year, monthNumber - 1 + offset, 1))).slice(0, 7)
}
export function calendarPeriods(
  entries: readonly CalendarEntry[],
  scale: Exclude<CalendarScale, '日'>,
  month: string,
  isEnglish = false,
) {
  const year = Number(month.slice(0, 4))
  const period = (name: string, start: string, end: string) => ({
    name,
    start,
    end,
    ...summarize(entries.filter((e) => e.day >= start && e.day <= end)),
  })
  if (scale === '月')
    return Array.from({ length: 12 }, (_, i) => {
      const key = year + '-' + String(i + 1).padStart(2, '0')
      return period(isEnglish ? key : i + 1 + '月', key + '-01', key + '-' + monthDays(key))
    })
  if (scale === '年') {
    const first = Number(entries[0].day.slice(0, 4)),
      last = Number(entries[entries.length - 1].day.slice(0, 4))
    return Array.from({ length: last - first + 1 }, (_, i) =>
      period(isEnglish ? String(first + i) : first + i + '年', first + i + '-01-01', first + i + '-12-31'),
    )
  }
  const cells = monthCells(month),
    weeks = []
  for (let i = 0; i < cells.length; i += 7) {
    const dates = cells.slice(i, i + 7).filter((d): d is string => d !== null)
    weeks.push(period(isEnglish ? 'Week ' + (weeks.length + 1) : '第 ' + (weeks.length + 1) + ' 周', dates[0], dates[dates.length - 1]))
  }
  return weeks
}
