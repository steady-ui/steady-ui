import { useSteadyText } from '../tokens/locale'
import { blue, finite, type ChartContext, type Value } from './finance-chart'
import { SeriesChart } from './finance-series'

export type HistogramChartProps = ChartContext & {
  data: readonly Value[]
  bins?: number
  unit?: string
  countLabel?: string
  countUnit?: string
}
export function HistogramChart(inputProps: HistogramChartProps) {
  const translate = useSteadyText()
  const { data, bins = 10, title = translate('Histogram', '直方图'), unit = '', countLabel = translate('Observations', '观测数'), countUnit = translate(' times', '次'),
  ...context } = inputProps
  const values = data.filter(finite)
  let low = Infinity, high = -Infinity
  for (const v of values) { low = Math.min(low,v); high = Math.max(high,v) }
  const count = !values.length ? 0 : high === low ? 1 : Math.max(1, Math.min(100, Math.floor(finite(bins) ? bins : 10)))
  const counts = Array<number>(count).fill(0), step = count ? (high-low)/count : 0
  for (const v of values) counts[step ? Math.min(count-1, Math.floor((v-low)/step)) : 0]++
  const digits = step ? Math.max(2, Math.min(12, 2 - Math.floor(Math.log10(step)))) : 6
  const bound = (v: number) => String(Number(v.toFixed(digits)))
  const rows = counts.map((n,i) => {
    const a = low + step*i, b = i === count-1 ? high : low+step*(i+1)
    return { label: step ? '[' + bound(a) + ', ' + bound(b) + (i === count-1 ? ']' : ')') + unit : bound(low) + unit, values: [n] }
  })
  return <SeriesChart {...context} title={title} rows={rows} histogram={[bound(low)+unit, bound(high)+unit]} series={[{ label: countLabel, unit: countUnit, color: blue, mark: 'bar' }]} />
}
