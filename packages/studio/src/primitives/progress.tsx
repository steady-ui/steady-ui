import { useId } from 'react'
import './progress.css'

export type ProgressProps = {
  label: string
  value?: number | null
  max?: number
  formatValue?: (value: number, max: number) => string
  hideLabel?: boolean
}

export function Progress({ label, value, max = 100, formatValue, hideLabel = false }: ProgressProps) {
  const labelId = useId()
  const total = Number.isFinite(max) && max > 0 ? max : 100
  const completed = value != null && Number.isFinite(value) ? Math.min(total, Math.max(0, value)) : undefined
  const reading = completed === undefined ? undefined
    : formatValue?.(completed, total) ?? `${Math.round(completed / total * 100)}%`
  return <div className="cx-progress" data-hide-label={hideLabel || undefined}>
    <div className="cx-progress-heading">
      <span id={labelId} className={hideLabel ? 'cx-visually-hidden' : undefined}>{label}</span>
      {reading !== undefined && <span aria-hidden="true">{reading}</span>}
    </div>
    <progress aria-labelledby={labelId} aria-valuetext={formatValue ? reading : undefined} max={total} value={completed} />
  </div>
}

export { Progress as SteadyProgress }
