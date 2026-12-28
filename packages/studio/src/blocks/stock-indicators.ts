import { finite, type Row, type Value } from '../charts/finance-chart'
import type { SeriesChart } from '../charts/finance-series'
import type { ComponentProps } from 'react'

export type MacdPoint = { day?: string; label: string; dif: Value; dea: Value }
export type RsiPoint = { day?: string; label: string; value: Value }
type IndicatorPlot = Pick<ComponentProps<typeof SeriesChart>, 'rows' | 'series' | 'domain' | 'reference'>

export function macdPlot(data: readonly MacdPoint[], isEnglish = false): IndicatorPlot {
  const rows = data.map(d => ({ day: d.day, label: d.label, values: [finite(d.dif) && finite(d.dea) ? 2 * (d.dif - d.dea) : null, d.dif, d.dea] }))
  function histogramColor(index: number) {
    const value = rows[index].values[0], previous = rows[index - 1]?.values[0]
    if (!finite(value) || value === 0) return 'var(--cx-secondary)'
    if (value > 0) return finite(previous) && value > previous ? 'var(--cx-market-red)' : 'var(--cx-market-red-soft)'
    return finite(previous) && value < previous ? 'var(--cx-market-teal)' : 'var(--cx-market-teal-soft)'
  }
  return { rows, series: [
    { label: isEnglish ? 'Histogram' : '柱值', color: 'var(--cx-secondary)', colorAt: histogramColor, mark: 'bar' },
    { label: 'DIF', color: 'var(--cx-market-blue)', mark: 'line' },
    { label: 'DEA', color: 'var(--cx-market-orange)', dashed: true },
  ] }
}

export function rsiPlot(data: readonly RsiPoint[]): IndicatorPlot {
  const rows: Row[] = data.map(d => ({
    day: d.day, label: d.label, values: [finite(d.value) && d.value >= 0 && d.value <= 100 ? d.value : null],
  }))
  return { rows, domain: [0, 100], reference: [30, 70],
    series: [{ label: 'RSI', color: 'var(--cx-market-purple)', mark: 'line' }] }
}
