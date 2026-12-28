// Reuse Intl instances across chart cells and limit the cache for long-lived dashboards.
const cache = new Map<string, Intl.NumberFormat>()
const presets = {
  value: { maximumSignificantDigits: 15 },
  percent: { style: 'percent', maximumFractionDigits: 1 },
  compact: { notation: 'compact' },
  turnover: { notation: 'compact', maximumFractionDigits: 2 },
  tick: { notation: 'compact', maximumSignificantDigits: 4 },
  scale: { maximumSignificantDigits: 6 },
  currencyAmount: { minimumFractionDigits: 2, maximumFractionDigits: 2 },
  default: {},
} as const

export function numberFormat(locale: string, style: keyof typeof presets | number) {
  const key = locale + '/' + style
  let formatter = cache.get(key)
  if (!formatter) {
    const options = typeof style === 'number' ? { maximumFractionDigits: style } : presets[style]
    formatter = new Intl.NumberFormat(locale, options)
    if (cache.size >= 64) cache.delete(cache.keys().next().value!)
    cache.set(key, formatter)
  }
  return formatter
}
