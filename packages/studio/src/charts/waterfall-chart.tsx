import { useSteadyText } from '../tokens/locale'
import { Axis, FinanceChart, Labels, blue, center, extent, finite, project, purple, slot, valid } from './finance-chart'
import type { ChartContext, Value } from './finance-chart'

export type WaterfallItem = { label: string; kind: 'total' | 'change'; value: Value }
export type WaterfallChartProps = ChartContext & {
  data: readonly WaterfallItem[]
  unit?: string
  valueLabel?: string
  totalLabel?: string
  positiveColor?: string
  negativeColor?: string
}
export function WaterfallChart(inputProps: WaterfallChartProps) {
  const translate = useSteadyText()
  const { data, unit = '', title = translate('Waterfall', '瀑布图'), valueLabel = translate('Change', '变化量'), totalLabel = translate('Cumulative', '累计'),
  positiveColor = blue, negativeColor = purple, ...context } = inputProps
  let balance: Value = 0
  const bars = data.map(d => {
    const start = d.kind === 'total' ? 0 : balance
    balance = finite(start) && finite(d.value) ? start + d.value : null
    return { start, end: balance }
  })
  const domain = extent(bars.flatMap(b => [b.start, b.end]), true)
  const rows = data.map((d, i) => ({ label: d.label, values: [valid(d.value), bars[i].end] }))
  return <FinanceChart {...context} title={title} rows={rows} columns={[{ label: valueLabel, unit }, { label: totalLabel, unit }]}>
    {({ width, active }) => {
      const bar = Math.min(52, slot(width, data.length) * .66)
      const y = (v: number) => project(v, domain, 150, 14)
      return <><Axis width={width} domain={domain} />
        {bars.map(({ start, end }, i) => {
          if (!finite(start) || !finite(end)) return null
          const x = center(width, data.length, i)
          const color = data[i].kind === 'total' ? blue : end === start ? 'var(--cx-secondary)' : end > start ? positiveColor : negativeColor
          return <g key={i} opacity={active === i ? 1 : .92}>
            {i + 1 < data.length && data[i+1].kind === 'change' && finite(bars[i+1].end) &&
              <line x1={x + bar / 2} x2={center(width, data.length, i+1) - bar / 2} y1={y(end)} y2={y(end)} className="cx-fchart-guide" />}
            <rect data-readout-anchor={active === i || undefined} x={x - bar / 2} width={bar} y={Math.min(y(start),y(end))} height={Math.max(1, Math.abs(y(start)-y(end)))} rx="2" fill={color} />
          </g>
        })}<Labels labels={data.map(d => d.label)} width={width} /></>
    }}
  </FinanceChart>
}
