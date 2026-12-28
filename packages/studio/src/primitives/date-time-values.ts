import { getLocalTimeZone, parseDate, today } from '@internationalized/date'

export const calendarToday = (timeZone?: string) => today(timeZone ?? getLocalTimeZone())
export function shortMonth(locale: string, index: number) {
  return new Date(Date.UTC(2024, index, 1)).toLocaleDateString(locale, { month: 'short', timeZone: 'UTC' })
}

export const MIN_DAY = '0001-01-01'
export const MAX_DAY = '9999-12-31'
export const padTimePart = (value: number) => String(value).padStart(2, '0')

export function calendarDay(text?: string | null) {
  if (!text || !/^\d{4}-\d{2}-\d{2}$/.test(text) || text.startsWith('0000')) return undefined
  try {
    const date = parseDate(text)
    return date.toString() === text ? date : undefined
  } catch {
    return undefined
  }
}

export function timeSeconds(text?: string) {
  if (!text || !/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(text)) return undefined
  const [hours, minutes, seconds = 0] = text.split(':').map(Number)
  return hours * 3600 + minutes * 60 + seconds
}

export function formatTime(seconds: number, withSeconds: boolean) {
  const parts = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
  return parts.slice(0, withSeconds ? 3 : 2).map(padTimePart).join(':')
}
