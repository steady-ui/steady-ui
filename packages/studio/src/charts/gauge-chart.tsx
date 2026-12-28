import { numberFormat } from '../tokens/number-formats'
import { useSteadyConfig } from '../tokens/provider'
import { useSteadyText } from '../tokens/locale'
import { useId } from 'react'
import './gauge-chart.css'

export type GaugeChartSection = {
  /** Upper boundary of the section. */
  value: number
  label: string
  color?: string
}
export type GaugeChartProps = {
  title?: string
  value: number | null
  min?: number
  max?: number
  unit?: string
  ticks?: readonly number[]
  sections?: readonly GaugeChartSection[]
}

const colors = ['#3b9c89', '#6899ca', '#c88c3f', '#cb6964']
const radius = 78

function polar(fraction: number, distance: number) {
  const angle = Math.PI * (1 - fraction)
  return { x: 128 + Math.cos(angle) * distance, y: 114 - Math.sin(angle) * distance }
}

function arc(start: number, end: number) {
  const from = polar(start, radius), to = polar(end, radius)
  return `M ${from.x} ${from.y} A ${radius} ${radius} 0 0 1 ${to.x} ${to.y}`
}

export function GaugeChart(inputProps: GaugeChartProps) {
  const translate = useSteadyText()
  const { locale } = useSteadyConfig()
  const quantities = numberFormat(locale, 'value')
  const tickFormat = numberFormat(locale, 'tick')
  const { title = translate('Gauge', '仪表盘'), value, min = 0, max = 100, unit = '', ticks, sections = [] } = inputProps
  const titleId = useId()
  const [lower, upper] = Number.isFinite(min) && Number.isFinite(max) && min < max ? [min, max] : [0, 100]
  // Halve the terms if subtracting the endpoints would overflow.
  const factor = Number.isFinite(upper - lower) ? 1 : .5
  const position = (n: number) => (n * factor - lower * factor) / (upper * factor - lower * factor)
  const boundaries = [...new Map(sections.filter(section => Number.isFinite(section.value) && section.value > lower)
    .map(section => [section.value, section])).values()].sort((a, b) => a.value - b.value)
  const bands = boundaries.flatMap((section, i) => {
    const start = boundaries[i - 1]?.value ?? lower
    const end = Math.min(upper, section.value)
    return end > start ? [{ ...section, start, end, color: section.color ?? colors[i % colors.length] }] : []
  })
  const reading = value !== null && Number.isFinite(value) ? value : null
  const inRange = reading !== null && reading >= lower && reading <= upper
  const active = inRange ? bands.find(band => reading < band.end || (reading === upper && band.end === upper)) : undefined
  const status = reading === null ? translate('No data', '暂无数据') : !inRange ? translate('Out of range', '超出刻度') : active?.label ?? (bands.length ? translate('Undefined range', '未定义区间') : '')
  const points = [...new Set([lower, ...(ticks ?? [lower / 2 + upper / 2]).filter(tick => tick > lower && tick < upper), upper])]
    .sort((a, b) => a - b)
  const pointer = inRange ? [polar(position(reading), radius - 9), polar(position(reading), radius + 9)] : null

  // Keep both endpoint labels and give close custom ticks room by drawing their marks alone.
  let previousLabel = 0
  return <figure className="cx-gauge" aria-labelledby={titleId}>
    <figcaption id={titleId}>{title}</figcaption>
    <div className="cx-gauge-dial">
      <svg viewBox="0 0 256 128" role="img" aria-label={translate("Scale {value1} to {value2}{unit}", "刻度 {value1} 至 {value2}{unit}", { value1: quantities.format(lower), value2: quantities.format(upper), unit })}>
        <path className="cx-gauge-track" d={arc(0, 1)} />
        {bands.map(band => <path key={band.end} data-gauge-section={band.end} className="cx-gauge-section"
          d={arc(position(band.start), position(band.end))} stroke={band.color} />)}
        {points.map((tick, i) => {
          const fraction = position(tick)
          const start = polar(fraction, radius + 9), end = polar(fraction, radius + 14)
          const label = polar(fraction, radius + 24)
          const showLabel = i === 0 || i === points.length - 1 || (fraction - previousLabel >= .125 && fraction <= .875)
          if (showLabel) previousLabel = fraction
          const formattedTick = tickFormat.format(tick)
          return <g key={tick} data-gauge-tick={tick}>
            <line x1={start.x} y1={start.y} x2={end.x} y2={end.y} />
            {showLabel && <text x={label.x} y={label.y} dy=".35em" textAnchor="middle"
              textLength={formattedTick.length > 8 ? 44 : undefined} lengthAdjust="spacingAndGlyphs">{formattedTick}</text>}
          </g>
        })}
        {pointer && <>
          <line className="cx-gauge-pointer-halo" x1={pointer[0].x} y1={pointer[0].y} x2={pointer[1].x} y2={pointer[1].y} />
          <line data-gauge-pointer x1={pointer[0].x} y1={pointer[0].y} x2={pointer[1].x} y2={pointer[1].y} />
        </>}
      </svg>
      <div className="cx-gauge-readout">
        <strong className="cx-gauge-value">{reading === null ? '—' : quantities.format(reading)}{reading !== null && unit && <small>{unit}</small>}</strong>
        <span className="cx-gauge-status">{status}</span>
      </div>
    </div>
    {bands.length > 0 && <ul className="cx-gauge-legend" aria-label={translate('Bands', "分段区间")}>
      {bands.map(band => <li key={band.end}>
        <i aria-hidden="true" style={{ backgroundColor: band.color }} />
        <span>{band.label}</span>
        <span className="cx-gauge-interval">{quantities.format(band.start)}–{quantities.format(band.end)}{unit}</span>
      </li>)}
    </ul>}
  </figure>
}
