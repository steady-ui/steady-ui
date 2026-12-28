import { numberFormat } from '../tokens/number-formats'
import { useSteadyConfig } from '../tokens/provider'
import { useSteadyText } from '../tokens/locale'
import { useId } from 'react'
import { partColors, shareText, sharesOf, type PartDatum } from './chart-proportions'
import { useChartHighlight } from './chart-highlight'
import './sector-chart.css'

export type SectorDatum = PartDatum
export type PieChartProps = {
  /** Positive finite weights are normalized to their share of the whole. */
  data: readonly SectorDatum[]
  label?: string
  size?: number
  withLegend?: boolean
}
export type DonutChartProps = PieChartProps & {
  /** Ring thickness in pixels at the requested size. */
  thickness?: number
  chartLabel?: string | number
  variant?: 'full' | 'semi'
  /** Gap in degrees between adjacent sectors. */
  padAngle?: number
  roundCaps?: boolean
  formatValue?: (value: number) => string
}

function sectorsFor(data: readonly SectorDatum[], locale: string) {
  const positive = data.flatMap(({ label, value, color }, index) =>
    typeof value === 'number' && Number.isFinite(value) && value > 0
      ? [{ label, value, color: color ?? partColors[index % partColors.length] }] : [])
  const shares = sharesOf(positive.map(item => item.value))
  let end = 0
  return positive.map((item, i) => {
    const share = shares[i]
    const start = end
    end += share
    return { ...item, start, share, percent: shareText(share, locale) }
  })
}


function SectorChart({ data, label, size = 160, withLegend = true, thickness, chartLabel,
  variant = 'full', padAngle = 0, roundCaps = false, formatValue: overrideFormat }: DonutChartProps) {
  const translate = useSteadyText()
  const { locale } = useSteadyConfig()
  const formatValue = overrideFormat ?? numberFormat(locale, 'value').format
  const descriptionId = useId()
  const highlight = useChartHighlight()
  const interactive = thickness !== undefined
  const diameter = Number.isFinite(size) && size > 0 ? size : 160
  const outerRadius = diameter / 2
  const band = thickness === undefined ? outerRadius : Math.min(outerRadius, Math.max(1, thickness))
  const sectors = sectorsFor(data, locale)
  const semi = variant === 'semi'
  const height = semi ? outerRadius + band / 2 : diameter
  const labelY = semi ? outerRadius - band / 2 : outerRadius
  const angle = semi ? Math.PI : 2 * Math.PI
  const radius = outerRadius - band / 2
  const active = highlight.active === undefined ? undefined : sectors[highlight.active]
  const hasCenter = sectors.length > 0 && band < outerRadius
  const centerLabel = hasCenter ? active ? formatValue(active.value) : chartLabel : undefined
  const description = sectors.map(item => `${item.label} ${formatValue(item.value)}（${item.percent}）`).join('，')

  return <div className="cx-sector-chart" onKeyDown={interactive ? highlight.onEscape : undefined}>
    <svg width={diameter} height={height} viewBox={`0 0 ${diameter} ${height}`}
      role={interactive && semi ? 'group' : 'img'} aria-label={label} aria-describedby={descriptionId}>
      <desc id={descriptionId}>{hasCenter && chartLabel != null && `${chartLabel}。 `}{description || translate('No proportions', '暂无占比数据')}</desc>
      <g transform={`translate(${outerRadius} ${outerRadius})${semi ? '' : ' rotate(-90)'}`} fill="none" strokeWidth={band}>
        {sectors.map((item, index) => {
          const closed = !semi && item.share === 1
          const pad = closed || !Number.isFinite(padAngle) ? 0 : Math.min(item.share * .8, Math.max(0, padAngle) * Math.PI / 180 / angle)
          const rounded = roundCaps && !closed
          const cap = rounded ? Math.min((item.share - pad) * .49, Math.asin(band / (2 * radius)) / angle) : 0
          const start = item.start + pad / 2 + cap
          const length = item.share - pad - 2 * cap
          const position = (fraction: number) => `${-radius * Math.cos(fraction * angle)} ${-radius * Math.sin(fraction * angle)}`
          const Arc = semi ? 'path' : 'circle'
          const geometry = semi
            ? { d: `M ${position(start)} A ${radius} ${radius} 0 0 1 ${position(start + length)}` }
            : { r: radius, pathLength: 1, strokeDasharray: closed ? undefined : `${length} ${1 - length}`, strokeDashoffset: -start }
          return <Arc key={index} {...geometry} stroke={item.color} data-active={highlight.active === index || undefined}
            strokeWidth={rounded ? 2 * radius * Math.sin(cap * angle) : undefined} strokeLinecap={rounded ? 'round' : undefined}
            {...(interactive ? {
              ...highlight.preview(index), role: 'button', tabIndex: 0,
              'aria-label': `${item.label} · ${formatValue(item.value)} · ${item.percent}`,
              'aria-pressed': highlight.locked === index,
              onClick: () => highlight.select(index),
              onKeyDown: (event: React.KeyboardEvent) => {
                if (event.key !== 'Enter' && event.key !== ' ') return
                event.preventDefault()
                if (!event.repeat) highlight.select(index)
              },
            } : {})}>
            <title>{`${item.label} · ${item.percent}`}</title>
          </Arc>
        })}
      </g>
      {centerLabel != null && <text x="50%" y={semi ? labelY : '50%'} textAnchor="middle" dominantBaseline="central" className="cx-sector-center">{centerLabel}</text>}
      {!sectors.length && <text x="50%" y={semi ? height / 2 : '50%'} textAnchor="middle" dominantBaseline="central" className="cx-sector-empty">{translate('No proportions', '暂无占比数据')}</text>}
    </svg>
    {withLegend && sectors.length > 0 && <table aria-label={label + translate('Details', '明细')}>
      <thead><tr><th scope="col">{translate('Category', '类别')}</th><th scope="col">{translate('Value', '数值')}</th><th scope="col">{translate('Weight', '占比')}</th></tr></thead>
      <tbody>{sectors.map((item, index) => <tr key={index} data-active={highlight.active === index || undefined}
        {...(interactive ? { ...highlight.preview(index), onClick: () => highlight.select(index) } : {})}>
        <th scope="row"><i aria-hidden="true" style={{ backgroundColor: item.color }} />{interactive
          ? <button type="button" className="cx-sector-action" aria-pressed={highlight.locked === index}>{item.label}</button>
          : item.label}</th>
        <td>{formatValue(item.value)}</td><td>{item.percent}</td>
      </tr>)}</tbody>
    </table>}
  </div>
}

export function PieChart(inputProps: PieChartProps) {
  const translate = useSteadyText()
  const { label = translate('Pie chart', '饼图'), ...props } = inputProps
  return <SectorChart {...props} label={label} />
}

export function DonutChart(inputProps: DonutChartProps) {
  const translate = useSteadyText()
  const { label = translate('Donut chart', '环形图'), thickness = 24, ...props } = inputProps
  return <SectorChart {...props} label={label} thickness={Number.isFinite(thickness) ? thickness : 24} />
}
