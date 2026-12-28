import { useId, type ReactNode } from 'react'
import './meter.css'

export type SteadyMeterTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger'
export type SteadyMeterSize = 'sm' | 'md' | 'lg'

export type SteadyMeterSection = {
  id?: string
  label: string
  value: number
  color?: string
  title?: string
}

export type SteadyMeterProps = {
  label: string
  value?: number
  min?: number
  max?: number
  /** Optional HTML-meter-like thresholds used when tone is omitted. */
  low?: number
  high?: number
  optimum?: number
  tone?: SteadyMeterTone
  size?: SteadyMeterSize
  formatValue?: (value: number, max: number, min: number) => string
  showValue?: boolean
  hideLabel?: boolean
  description?: ReactNode
  /** Optional multi-segment linear breakdown sharing the same meter track. */
  sections?: readonly SteadyMeterSection[]
  className?: string
}

const sectionColors = [
  'var(--cx-finance-blue, var(--cx-accent, #3b82f6))',
  'var(--cx-radial-teal, #0f766e)',
  'var(--cx-radial-purple, #6d5bd0)',
  'var(--cx-radial-amber, #c27803)',
  'var(--cx-secondary)',
]

function finiteOr(value: number | undefined, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function resolveAutoTone(value: number, min: number, max: number, low?: number, high?: number, optimum?: number): SteadyMeterTone {
  const hasLow = typeof low === 'number' && Number.isFinite(low)
  const hasHigh = typeof high === 'number' && Number.isFinite(high)
  if (!hasLow && !hasHigh) return 'accent'
  const lo = hasLow ? low : min
  const hi = hasHigh ? high : max
  const opt = typeof optimum === 'number' && Number.isFinite(optimum) ? optimum : min
  const region = (v: number) => (v < lo ? 0 : v <= hi ? 1 : 2)
  const distance = Math.abs(region(value) - region(opt))
  if (distance === 0) return 'success'
  if (distance === 1) return 'warning'
  return 'danger'
}

export function SteadyMeter({
  label,
  value,
  min = 0,
  max = 100,
  low,
  high,
  optimum,
  tone,
  size = 'md',
  formatValue,
  showValue = true,
  hideLabel = false,
  description,
  sections,
  className = '',
}: SteadyMeterProps) {
  const labelId = useId()
  const descId = useId()
  const lower = finiteOr(min, 0)
  const upperRaw = finiteOr(max, 100)
  const upper = upperRaw > lower ? upperRaw : lower + 100
  const span = upper - lower

  const cleanSections = (sections ?? []).map((section, index) => ({
    ...section,
    key: section.id ?? `${section.label}-${index}`,
    cleanValue: Math.max(0, finiteOr(section.value, 0)),
    fill: section.color ?? sectionColors[index % sectionColors.length],
  }))

  const hasSections = cleanSections.length > 0
  const rawValue = value !== undefined
    ? finiteOr(value, lower)
    : hasSections
      ? lower + cleanSections.reduce((sum, item) => sum + item.cleanValue, 0)
      : lower
  const clamped = Math.min(upper, Math.max(lower, rawValue))
  const ratio = Math.min(1, Math.max(0, (clamped - lower) / span))
  const resolvedTone = tone ?? resolveAutoTone(clamped, lower, upper, low, high, optimum)
  const reading = formatValue
    ? formatValue(clamped, upper, lower)
    : `${Math.round(ratio * 100)}%`

  const sectionDenom = hasSections
    ? Math.max(span, cleanSections.reduce((sum, item) => sum + item.cleanValue, 0), 1)
    : span

  return (
    <div
      className={['cx-meter', className].filter(Boolean).join(' ')}
      data-size={size}
      data-tone={resolvedTone}
      data-hide-label={hideLabel || undefined}
    >
      <div className="cx-meter-heading">
        <span id={labelId} className={hideLabel ? 'cx-visually-hidden' : 'cx-meter-label'}>
          {label}
        </span>
        {showValue && <span className="cx-meter-value" aria-hidden="true">{reading}</span>}
      </div>
      <div
        className="cx-meter-track"
        role="meter"
        aria-labelledby={labelId}
        aria-describedby={description ? descId : undefined}
        aria-valuemin={lower}
        aria-valuemax={upper}
        aria-valuenow={clamped}
        aria-valuetext={reading}
      >
        {hasSections ? (
          cleanSections.map(section => section.cleanValue > 0 && (
            <span
              key={section.key}
              className="cx-meter-segment"
              title={section.title ?? `${section.label}：${section.cleanValue}`}
              style={{
                width: `${(section.cleanValue / sectionDenom) * 100}%`,
                backgroundColor: section.fill,
              }}
            />
          ))
        ) : (
          <span className="cx-meter-fill" style={{ width: `${ratio * 100}%` }} />
        )}
      </div>
      {description != null && (
        <div id={descId} className="cx-meter-description">{description}</div>
      )}
    </div>
  )
}

export {
  SteadyMeter as Meter,
  type SteadyMeterProps as MeterProps,
  type SteadyMeterTone as MeterTone,
  type SteadyMeterSize as MeterSize,
  type SteadyMeterSection as MeterSection,
}
