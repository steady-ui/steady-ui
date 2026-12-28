/** Civil month keys are interpreted in UTC, including years below 0100. */
export function monthDays(month: string) {
  const last = new Date(month + '-01T00:00:00Z')
  last.setUTCMonth(last.getUTCMonth() + 1, 0)
  return last.getUTCDate()
}
export function monthCells(month: string, weekStartsOn: 0 | 1 = 0) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return []
  const rawDay = new Date(month + '-01T00:00:00Z').getUTCDay()
  const offset = (rawDay - weekStartsOn + 7) % 7
  const count = monthDays(month)
  return Array.from({ length: Math.ceil((offset + count) / 7) * 7 }, (_, i) => {
    const n = i - offset + 1
    return n >= 1 && n <= count ? month + '-' + String(n).padStart(2, '0') : null
  })
}
