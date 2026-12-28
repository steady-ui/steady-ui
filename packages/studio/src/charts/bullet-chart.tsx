import { numberFormat } from '../tokens/number-formats'
import { useSteadyConfig } from '../tokens/provider'
import { useSteadyText } from '../tokens/locale'
import { useId } from 'react'
import './bullet-chart.css'

export type BulletChartRange = {
  /** Upper boundary of this band. Its lower boundary is the previous band's upper boundary. */
  value: number
  label?: string
  color?: string
}

export type BulletChartProps = {
  title?: string
  value: number | null
  target?: number | null
  ranges?: readonly BulletChartRange[]
  /** Bounds extend as needed to include zero, the readings, and all band boundaries. */
  min?: number
  max?: number
  unit?: string
}

const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
const backgroundColors = ['var(--cx-bullet-low)', 'var(--cx-bullet-middle)', 'var(--cx-bullet-high)']

export function BulletChart(inputProps: BulletChartProps) {
  const translate = useSteadyText()
  const { locale } = useSteadyConfig()
  const quantities = numberFormat(locale, 'value')
  const { title = translate('Bullet chart', '子弹图'), value, target, ranges = [], min = 0, max = 0, unit = '' } = inputProps
  const titleId = useId()
  const actual = finite(value) ? value : null
  const goal = finite(target) ? target : null
  const boundaries = [...new Map(ranges.filter(range => finite(range.value)).map(range => [range.value, range])).values()]
    .sort((a, b) => a.value - b.value)
  const lower = Math.min(0, finite(min) ? min : 0, actual ?? 0, goal ?? 0, boundaries[0]?.value ?? 0)
  const highest = Math.max(0, finite(max) ? max : 0, actual ?? 0, goal ?? 0, boundaries.at(-1)?.value ?? 0)
  const upper = highest > lower ? highest : 1
  // Halve the endpoints before subtraction if the full span would overflow.
  const factor = finite(upper - lower) ? 1 : .5
  const position = (n: number) => 100 * ((n * factor - lower * factor) / (upper * factor - lower * factor))
  const format = (n: number | null) => n === null ? '—' : quantities.format(n) + unit
  const bands = boundaries.flatMap((band, i) => {
    const start = boundaries[i - 1]?.value ?? lower
    return band.value > start ? [{ ...band, start, color: band.color ?? backgroundColors[Math.min(i, 2)] }] : []
  })
  const baseline = position(0)
  const end = position(actual ?? 0)

  return <figure className="cx-bullet" aria-labelledby={titleId}>
    <figcaption id={titleId}>{title}</figcaption>
    <dl className="cx-bullet-readings">
      <div><dt><i className="cx-bullet-actual-key" aria-hidden="true" />{translate('Actual', '实际')}</dt><dd>{format(actual)}</dd></div>
      <div><dt><i className="cx-bullet-target-key" aria-hidden="true" />{translate('Target', '目标')}</dt><dd>{format(goal)}</dd></div>
    </dl>
    <div className="cx-bullet-track" aria-hidden="true">
      <div className="cx-bullet-bands">
        {bands.map(band => <span key={band.value} data-bullet-band
          style={{ left: position(band.start) + '%', width: position(band.value) - position(band.start) + '%', backgroundColor: band.color }} />)}
      </div>
      {lower < 0 && upper > 0 && <span className="cx-bullet-zero" style={{ left: baseline + '%' }} />}
      {actual !== null && <span className="cx-bullet-actual"
        style={{ left: Math.min(baseline, end) + '%', width: Math.abs(end - baseline) + '%' }} />}
      {goal !== null && <span className="cx-bullet-target" style={{ left: `clamp(1px, ${position(goal)}%, 100% - 1px)` }} />}
    </div>
    <div className="cx-bullet-axis"><span>{format(lower)}</span><span>{format(upper)}</span></div>
    {bands.length > 0 && <ul className="cx-bullet-legend" aria-label={translate('Bands', "分段区间")}>
      {bands.map(({ start, value, label, color }) => <li key={value}>
        <i aria-hidden="true" style={{ backgroundColor: color }} />
        {label && <span>{label}</span>}
        <span className="cx-bullet-interval">{format(start)} {translate(' to ', '至')} {format(value)}</span>
      </li>)}
    </ul>}
  </figure>
}
