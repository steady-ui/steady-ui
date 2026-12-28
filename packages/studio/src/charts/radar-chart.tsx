import { numberFormat } from '../tokens/number-formats'
import { useSteadyConfig } from '../tokens/provider'
import { useSteadyText } from '../tokens/locale'
import { FinanceChart, finite, type Value } from './finance-chart'
import { seriesDasharray } from './finance-series'
import { seriesPlotData, type ChartSeries, type SeriesChartProps } from './series-chart'
import './radar-chart.css'

export type RadarSeries<T> = Pick<ChartSeries<T>, 'key' | 'label' | 'color'>
export type RadarChartProps<T> = Omit<SeriesChartProps<T>, 'xKey' | 'series' | 'includeZero'> & {
  dimensionKey: SeriesChartProps<T>['xKey']
  series: readonly RadarSeries<T>[]
  /** All dimensions start at zero. The scale expands if a value exceeds max. */
  max?: number
  unit?: string
}

const height = 248
const fullTurn = 2 * Math.PI
type Point = { x: number; y: number }

function geometry(width: number, dimensions: number) {
  const center = { x: width / 2, y: height / 2 }
  const radius = Math.max(0, Math.min(88, width / 2 - Math.min(65, width * .27)))
  const spokes = Array.from({ length: dimensions }, (_, i) => {
    const angle = i * fullTurn / dimensions - Math.PI / 2
    return { x: Math.cos(angle), y: Math.sin(angle) }
  })
  const point = (i: number, ratio: number) => ({
    x: center.x + spokes[i].x * radius * ratio,
    y: center.y + spokes[i].y * radius * ratio,
  })
  return { center, radius, spokes, point }
}

function axisLabel(label: string, budget: number) {
  let used = 0, end = 0
  for (const char of label) {
    used += char.charCodeAt(0) > 255 ? 12 : 7
    if (used > budget) {
      const prefix = Array.from(label.slice(0, end))
      return prefix.slice(0, -1).join('') + '…'
    }
    end += char.length
  }
  return label
}

function plotSeries(points: readonly (Point | null)[], active: number | null) {
  const complete = points.length >= 3 && points.every(point => point !== null)
  return <>
    {complete
      ? <polygon data-radar-shape points={points.map(point => point.x + ',' + point.y).join(' ')} fill="currentColor" fillOpacity=".12" />
      : points.flatMap((point, i) => {
        if (!point) return []
        const next = points[(i + 1) % points.length]
        return next && (points.length > 2 || (points.length === 2 && i === 0))
          ? <line key={i} x1={point.x} x2={next.x} y1={point.y} y2={next.y} /> : []
      })}
    {points.map((point, i) => point && <circle key={i} cx={point.x} cy={point.y} r={i === active ? 4.5 : 2.5}
      data-readout-anchor={i === active || undefined} data-radar-point={i} fill="currentColor" stroke="var(--cx-elevated)" strokeWidth={i === active ? 1.5 : .75} />)}
  </>
}

/** One row per dimension, in clockwise order starting at the top. */
export function RadarChart<T>(inputProps: RadarChartProps<T>) {
  const translate = useSteadyText()
  const { locale } = useSteadyConfig()
  const scaleFormat = numberFormat(locale, 'scale')
  const { data, dimensionKey, series, max, unit, title = translate('Radar chart', '雷达图'), subtitle, ...context } = inputProps
  const plot = seriesPlotData(data, dimensionKey, series)
  const columns = plot.series.map((item, i) => ({ ...item, unit, dashed: i % 2 === 1 }))
  const rows = plot.rows.map(row => ({ ...row, values: row.values.map((value): Value => finite(value) && value >= 0 ? value : null) }))
  let highest = 0
  for (const row of rows) for (const value of row.values) highest = Math.max(highest, value ?? 0)
  const ceiling = Math.max(finite(max) ? max : 0, highest) || 1
  const scale = '0–' + scaleFormat.format(ceiling) + (unit ?? '')
  const locate = (x: number, y: number, width: number) => {
    const angle = Math.atan2(y - height / 2, x - width / 2) + Math.PI / 2
    return Math.round((angle + fullTurn) * rows.length / fullTurn) % rows.length
  }
  return <FinanceChart {...context} title={title} subtitle={subtitle ? subtitle + ' · ' + scale : scale}
    rows={rows} columns={columns} seriesKey={columns} keyBelowTitle height={height} initialIndex={0} locate={locate}
    description={translate('Use arrow keys to inspect each dimension and series.', "用方向键切换维度并读取各组数值。")}>
    {({ width, active }) => {
      const { center, radius, spokes, point } = geometry(width, rows.length)
      return <g className="cx-radar">
        <g className="cx-radar-grid">
          {[.25, .5, .75, 1].map(level => rows.length < 3
            ? <circle key={level} cx={center.x} cy={center.y} r={radius * level} />
            : <polygon key={level} points={spokes.map((_, i) => {
              const p = point(i, level)
              return p.x + ',' + p.y
            }).join(' ')} />)}
          {spokes.map((_, i) => {
            const end = point(i, 1)
            return <line key={i} data-radar-axis={i} data-active={active === i || undefined}
              x1={center.x} y1={center.y} x2={end.x} y2={end.y} />
          })}
        </g>
        {columns.map(({ color, dashed }, j) => <g key={j} data-radar-series={j} className="cx-radar-series"
          color={color} strokeDasharray={dashed ? seriesDasharray : undefined}>
          {plotSeries(rows.map((row, i) => {
            const value = row.values[j]
            return value === null ? null : point(i, value / ceiling)
          }), active)}
        </g>)}
        {spokes.map((spoke, i) => {
          const end = point(i, 1)
          const x = end.x + spoke.x * 8
          const y = end.y + spoke.y * 13
          const anchor = spoke.x > .25 ? 'start' : spoke.x < -.25 ? 'end' : 'middle'
          const budget = anchor === 'start' ? width - x : anchor === 'end' ? x : Math.min(x, width - x) * 2
          const label = axisLabel(rows[i].label, budget - 5)
          return <text key={i} data-radar-label={i} data-active={active === i || undefined} textAnchor={anchor} x={x} y={y} dy=".35em">
            {label}{label !== rows[i].label && <title>{rows[i].label}</title>}
          </text>
        })}
      </g>
    }}
  </FinanceChart>
}
