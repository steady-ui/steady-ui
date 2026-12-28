import { useSteadyText } from '../tokens/locale'
import type { ReactNode } from 'react'
import { partColors } from '../charts/chart-proportions'
import { SourceTooltipAnchor } from './tooltip'
import './ring-progress.css'

export type SteadyRingProgressSection = {
  value: number
  color?: string
  tooltip?: string
}

export type SteadyRingProgressProps = {
  sections: readonly SteadyRingProgressSection[]
  size?: number
  thickness?: number
  roundCaps?: boolean
  label?: ReactNode
  rootColor?: string
  'aria-label'?: string
}

export type SteadySemiCircleProgressProps = ({ value: number; sections?: readonly SteadyRingProgressSection[] } |
  { value?: number; sections: readonly SteadyRingProgressSection[] }) & {
  size?: number
  thickness?: number
  fillDirection?: 'left-to-right' | 'right-to-left'
  orientation?: 'up' | 'down'
  label?: ReactNode
  labelPosition?: 'center' | 'bottom'
  color?: string
  emptySegmentColor?: string
  roundCaps?: boolean
  'aria-label'?: string
}

const trackColor = 'var(--cx-circular-progress-track)'

function percent(value: number) {
  return Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0
}

function dimensions(size: number, thickness: number, defaultSize: number) {
  const diameter = Number.isFinite(size) && size > 0 ? size : defaultSize
  const band = Math.min(diameter / 4, Number.isFinite(thickness) && thickness > 0 ? thickness : 12)
  return { diameter, band, radius: (diameter - band) / 2 }
}

function progressSegments(sections: readonly SteadyRingProgressSection[]) {
  let total = 0
  const segments = sections.flatMap((section, index) => {
    const start = total
    const value = Math.min(percent(section.value), 100 - start)
    total += value
    if (!value) return []
    return [{ ...section, index, start, value, color: section.color ?? partColors[index % partColors.length] }]
  })
  return { total, segments }
}

export function SteadyRingProgress(inputProps: SteadyRingProgressProps) {
  const translate = useSteadyText()
  const {
  sections, size = 120, thickness = 12, roundCaps = false, label, rootColor = trackColor,
  'aria-label': accessibleLabel = translate('Ring progress', '环形进度'),
} = inputProps
  const { diameter, band, radius } = dimensions(size, thickness, 120)
  const center = diameter / 2
  const { total, segments } = progressSegments(sections)

  return <div className="cx-circular-progress" style={{ width: diameter }}>
    <svg width={diameter} height={diameter} viewBox={`0 0 ${diameter} ${diameter}`}>
      <g role="progressbar" aria-label={accessibleLabel} aria-valuemin={0} aria-valuemax={100} aria-valuenow={total}>
        <circle cx={center} cy={center} r={radius} fill="none" stroke={rootColor} strokeWidth={band} />
      </g>
      <g transform={`rotate(-90 ${center} ${center})`} fill="none">
        {segments.map(({ index, start, value, color, tooltip }) => {
          const rounded = roundCaps && value < 100
          // Keep each round cap inside its section, including sections shorter than the band is wide.
          const cap = rounded ? Math.min(value * 0.49, Math.asin(band / (2 * radius)) / (2 * Math.PI) * 100) : 0
          const strokeWidth = rounded ? 2 * radius * Math.sin(cap * 2 * Math.PI / 100) : band
          const length = value - 2 * cap
          const segment = <circle key={index} cx={center} cy={center} r={radius} stroke={color} strokeWidth={strokeWidth}
            pathLength={100} strokeDasharray={value < 100 ? `${length} ${100 - length}` : undefined}
            strokeDashoffset={-(start + cap)} strokeLinecap={rounded ? 'round' : 'butt'}
            tabIndex={tooltip ? 0 : undefined} role={tooltip ? 'img' : undefined}
            aria-label={tooltip} aria-hidden={tooltip ? undefined : true} />
          return tooltip
            ? <SourceTooltipAnchor key={index} content={tooltip}>{segment}</SourceTooltipAnchor>
            : segment
        })}
      </g>
    </svg>
    {label != null && <div className="cx-circular-progress-label">{label}</div>}
  </div>
}

export function SteadySemiCircleProgress(inputProps: SteadySemiCircleProgressProps) {
  const translate = useSteadyText()
  const {
  value = 0, sections, roundCaps = false, size = 160, thickness = 12, fillDirection = 'left-to-right', orientation = 'up',
  label, labelPosition = 'bottom', color = partColors[0], emptySegmentColor = trackColor,
  'aria-label': accessibleLabel = translate('Semicircle progress', '半环进度'),
} = inputProps
  const { diameter, band, radius } = dimensions(size, thickness, 160)
  const { total: progress, segments } = progressSegments(sections ?? [{ value, color }])
  const rightToLeft = fillDirection === 'right-to-left'
  const down = orientation === 'down'
  const y = down ? 0 : diameter / 2
  const start = rightToLeft ? diameter - band / 2 : band / 2
  const end = diameter - start
  const arc = `M ${start} ${y} A ${radius} ${radius} 0 0 ${down === rightToLeft ? 1 : 0} ${end} ${y}`
  const progressAttributes = { role: 'progressbar', 'aria-label': accessibleLabel,
    'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': progress }
  const hasTooltips = segments.some(segment => segment.tooltip)
  const track = <path d={arc} fill="none" stroke={emptySegmentColor} strokeWidth={band} />

  return <div className="cx-circular-progress" data-shape="semi-circle" data-orientation={orientation}
    style={{ width: diameter }}>
    <svg width={diameter} height={diameter / 2} viewBox={`0 0 ${diameter} ${diameter / 2}`}
      {...(hasTooltips ? {} : progressAttributes)}>
      {hasTooltips ? <g {...progressAttributes}>{track}</g> : track}
      {segments.map(({ index, start, value, color, tooltip }) => {
        const cap = roundCaps ? Math.min(value * .49, Math.asin(band / (2 * radius)) / Math.PI * 100) : 0
        const length = value - 2 * cap
        const segment = <path key={index} d={arc} fill="none" stroke={color}
          strokeWidth={roundCaps ? 2 * radius * Math.sin(cap * Math.PI / 100) : band}
          pathLength={100} strokeDasharray={length < 100 ? `${length} ${100 - length}` : undefined}
          strokeDashoffset={start || cap ? -(start + cap) : undefined} strokeLinecap={roundCaps ? 'round' : undefined}
          tabIndex={tooltip ? 0 : undefined} role={tooltip ? 'img' : undefined}
          aria-label={tooltip} aria-hidden={tooltip || !hasTooltips ? undefined : true} />
        return tooltip ? <SourceTooltipAnchor key={index} content={tooltip}>{segment}</SourceTooltipAnchor> : segment
      })}
    </svg>
    {label != null && <div className="cx-circular-progress-label" data-position={labelPosition}>{label}</div>}
  </div>
}
