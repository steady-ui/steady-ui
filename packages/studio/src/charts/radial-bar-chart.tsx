import { numberFormat } from '../tokens/number-formats'
import { useSteadyConfig } from '../tokens/provider'
import { useSteadyText } from '../tokens/locale'
import { useId, type ReactNode } from 'react'
import { useChartHighlight } from './chart-highlight'
import { sharesOf } from './chart-proportions'
import { goalProgress, goalSegments } from './goal-progress'
import './radial-bar-chart.css'

export type RadialBarDatum = { label: string; value: number | null; max?: number; target?: number; unit?: string; color?: string }
export type RadialBarChartProps = {
  title?: string
  unit?: string
  valueLabel?: string
  roundCaps?: boolean
} & (
  | { variant?: 'rings' | 'semi'; data: readonly RadialBarDatum[]; max?: number; centerLabel?: ReactNode }
  | {
      /** Each segment spans its share of total target, then fills to value / target. */
      variant: 'segmented'
      data: readonly (RadialBarDatum & { target: number })[]
      /** Pinned item in the original data. Use null for a controlled, unpinned chart. */
      selectedIndex?: number | null
      onSelectionChange?: (index: number | null) => void
    }
)

const diameter = 168
const center = diameter / 2
const outerRadius = center - 2
const innerRadius = 27
const colors = ['var(--cx-radial-blue)', 'var(--cx-radial-teal)', 'var(--cx-radial-purple)', 'var(--cx-radial-amber)']
const isNonnegative = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0
const ringLimit = ({ max, target }: RadialBarDatum) =>
  [max, target].find(candidate => isNonnegative(candidate) && candidate > 0)

export function RadialBarChart(props: RadialBarChartProps) {
  return props.variant === 'segmented' ? <SegmentedGoals {...props} /> : <ConcentricBars {...props} />
}

function SegmentedGoals(inputProps: Extract<RadialBarChartProps, { variant: 'segmented' }>) {
  const translate = useSteadyText()
  const { locale } = useSteadyConfig()
  const quantities = numberFormat(locale, 'value')
  const { data, title = translate('Goal progress', '目标达成'), unit = '', valueLabel = translate('Actual', '实际'), roundCaps = true,
  selectedIndex, onSelectionChange } = inputProps
  const titleId = useId()
  const highlight = useChartHighlight(selectedIndex, onSelectionChange)
  const items = data.map(({ label, value, target, color, unit: itemUnit }, i) => ({
    label, color: color ?? colors[i % colors.length], unit: itemUnit ?? unit, ...goalProgress(value, target, numberFormat(locale, 'percent')),
  }))
  const goals = items.map(item => item.goal ?? 0)
  const arcs = goalSegments(sharesOf(goals), roundCaps)
  const valid = items.filter(item => item.goal !== null)
  const sum = valid.reduce((acc, item) => acc + (item.actual ?? 0), 0)
  const total = goalProgress(valid.every(item => item.actual !== null) ? sum : null, goals.reduce((a, b) => a + b, 0), numberFormat(locale, 'percent'))
  const active = highlight.active === undefined ? undefined : items[highlight.active]
  const reading = active?.goal ? active : total
  const number = (v: number | null) => v === null ? '—' : quantities.format(v)
  return <figure className="cx-radial" data-segmented="" aria-labelledby={titleId} onKeyDown={highlight.onEscape}>
    <figcaption>
      <strong id={titleId}>{title}</strong>
      {valid.length > 0 && <span className="cx-radial-scale">{translate('Overall progress', '总达成率')} {total.percent}</span>}
    </figcaption>
    <div className="cx-radial-body">
      {valid.length ? <div className="cx-radial-plot">
        <svg width="240" height="132" viewBox="0 0 240 132" role="group" aria-label={title + translate('Goal segments', '分段目标')}>
          <g transform="translate(120 120)" fill="none" strokeLinecap={roundCaps ? 'round' : 'butt'}>
            {arcs.map((arc, i) => {
              if (!arc) return null
              const { label, actual, goal, fraction, percent, color } = items[i]
              return <g key={i} role="button" tabIndex={0} aria-pressed={highlight.locked === i}
                aria-label={`${label} · ${number(actual)} / ${number(goal)} · ${percent}`}
                strokeWidth={arc.thickness} data-active={highlight.active === i || undefined}
                {...highlight.preview(i)} onClick={() => highlight.select(i)}
                onKeyDown={event => {
                  if (event.key !== 'Enter' && event.key !== ' ') return
                  event.preventDefault()
                  if (!event.repeat) highlight.select(i)
                }}>
                <path d={arc.d} className="cx-radial-track" />
                {fraction !== null && fraction > 0 && <path d={arc.d} data-radial-bar="" pathLength="1"
                  stroke={color} strokeDasharray={`${fraction} 1`} />}
                <path d={arc.d} stroke="transparent" strokeWidth={arc.thickness + 8} />
              </g>
            })}
          </g>
        </svg>
        <div className="cx-goal-reading">
          <span>{active?.goal ? active.label : translate('Total', '合计')}</span>
          <strong>{number(reading.actual)}<small> / {number(reading.goal)}</small></strong>
        </div>
      </div> : <p className="cx-radial-empty">{translate('No valid goals', '暂无有效目标')}</p>}
      {items.length > 0 && <table aria-label={title + translate('Details', '明细')}>
        <thead><tr><th scope="col">{translate('Metric', '指标')}</th><th scope="col">{valueLabel}</th><th scope="col">{translate('Target', '目标')}</th><th scope="col">{translate('Progress', '达成率')}</th></tr></thead>
        <tbody>{items.map(({ label, color, actual, goal, percent, unit: suffix }, i) =>
          <tr key={i} data-active={highlight.active === i || undefined}
            {...(goal !== null ? { ...highlight.preview(i), onClick: () => highlight.select(i) } : {})}>
            <th scope="row">
              <button type="button" className="cx-radial-entry" disabled={goal === null} aria-pressed={highlight.locked === i}>
                <i aria-hidden="true" style={{ backgroundColor: color }} />{label}
              </button>
            </th>
            <td>{actual === null ? '—' : number(actual) + suffix}</td>
            <td>{goal === null ? '—' : number(goal) + suffix}</td>
            <td>{percent}</td>
          </tr>)}</tbody>
      </table>}
    </div>
  </figure>
}

function ConcentricBars(inputProps:
  Exclude<RadialBarChartProps, { variant: 'segmented' }>) {
  const translate = useSteadyText()
  const { locale } = useSteadyConfig()
  const quantities = numberFormat(locale, 'value')
  const { data, title = translate('Radial bar chart', '径向柱图'), max, unit = '', valueLabel = translate('Value', '数值'), centerLabel, roundCaps, variant } = inputProps
  const semiCircle = variant === 'semi'
  const titleId = useId()
  const highlight = useChartHighlight()
  const items = data.map((item, i) => ({
    ...item, value: isNonnegative(item.value) ? item.value : null, color: item.color ?? colors[i % colors.length], limit: ringLimit(item),
  }))
  const highest = items.reduce((largest, { value, limit }) => limit === undefined ? Math.max(largest, value ?? 0) : largest, 0)
  const upper = Math.max(isNonnegative(max) ? max : 0, highest) || 1
  const hasValues = items.some(({ value }) => value !== null)
  const band = items.length ? Math.min(17, (outerRadius - innerRadius) / items.length) : 0
  const individual = items.some(item => item.limit !== undefined)
  const hasTargets = items.some(item => isNonnegative(item.target))
  const height = semiCircle ? center + 10 : diameter

  const plot = hasValues ? <svg width={diameter} height={height} viewBox={`0 0 ${diameter} ${height}`}>
    <g transform={`translate(${center} ${center})${semiCircle ? '' : ' rotate(-90)'}`} fill="none" strokeWidth={band * .72}>
      {items.map(({ label, value, color, limit, unit: itemUnit = unit }, i) => {
        const radius = outerRadius - (i + .5) * band
        const fraction = Math.min(1, (value ?? 0) / (limit ?? upper))
        const Arc = semiCircle ? 'path' : 'circle'
        const geometry = semiCircle ? { d: `M ${-radius} 0 A ${radius} ${radius} 0 0 1 ${radius} 0` } : { r: radius }
        return <g key={i} tabIndex={0} role="img" aria-label={`${label} ${value === null ? '—' : quantities.format(value) + itemUnit}`}
          data-active={highlight.active === i || undefined} {...highlight.preview(i)}>
          <Arc {...geometry} className="cx-radial-track" />
          {fraction > 0 && <Arc {...geometry} data-radial-bar stroke={color} pathLength="1"
            strokeLinecap={roundCaps ? 'round' : undefined}
            strokeDasharray={fraction < 1 ? `${fraction} ${semiCircle && roundCaps ? 1 : 1 - fraction}` : undefined} />}
        </g>
      })}
    </g>
  </svg> : <p className="cx-radial-empty">{translate('No data to plot', '暂无可绘制数据')}</p>
  return <figure className="cx-radial" aria-labelledby={titleId}>
    <figcaption>
      <strong id={titleId}>{title}</strong>
      <span className="cx-radial-scale">{individual ? translate('Normalized per ring', '按环归一化') : `0–${quantities.format(upper)}${unit}`}</span>
    </figcaption>
    <div className="cx-radial-body">
      {hasValues && centerLabel != null ? <div className="cx-radial-plot">
        {plot}<div className="cx-radial-center" data-semi={semiCircle || undefined}>{centerLabel}</div>
      </div> : plot}
      {items.length > 0 && <table aria-label={title + translate('Data table', '数据表')}>
        <thead><tr><th scope="col">{translate('Metric', '指标')}</th><th scope="col">{valueLabel}</th>{hasTargets && <th scope="col">{translate('Target', '目标')}</th>}</tr></thead>
        <tbody>{items.map(({ label, value, color, target, unit: itemUnit = unit }, i) => <tr key={i} tabIndex={0}
          data-active={highlight.active === i || undefined} {...highlight.preview(i)}>
          <th scope="row">
            <span className="cx-radial-entry">
              <i aria-hidden="true" style={{ backgroundColor: color }} />{label}
            </span>
          </th>
          <td>{value === null ? '—' : quantities.format(value) + itemUnit}</td>
          {hasTargets && <td>{isNonnegative(target) ? quantities.format(target) + itemUnit : '—'}</td>}
        </tr>)}</tbody>
      </table>}
    </div>
  </figure>
}
