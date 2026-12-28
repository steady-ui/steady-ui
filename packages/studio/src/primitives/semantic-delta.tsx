import './semantic-delta.css'

export type SteadySemanticDeltaProps = {
  value: number | null | undefined
  mode?: 'market' | 'score'
  convention?: 'cn' | 'us'
  warnOnNegative?: boolean
  format?: 'number' | 'percent' | 'pp'
  digits?: number
  /** Adds a plus sign to positive values. Negative values always retain their sign. */
  signed?: boolean
  emptyText?: string
  title?: string
  className?: string
}

export function SteadySemanticDelta({
  value, mode = 'score', convention = 'cn', warnOnNegative, format = 'number', digits = 2,
  signed = mode === 'score', emptyText = '—', title, className = '',
}: SteadySemanticDeltaProps) {
  const displayValue = value == null ? NaN : value * (format === 'number' ? 1 : 100)
  const valid = Number.isFinite(displayValue)
  const direction = !valid || displayValue === 0 ? undefined : displayValue > 0 ? 'positive' : 'negative'
  const precision = Number.isFinite(digits) ? Math.min(100, Math.max(0, digits)) : 2
  const suffix = format === 'percent' ? '%' : format === 'pp' ? ' pp' : ''
  const sign = signed && direction === 'positive' ? '+' : ''

  return (
    <span
      className={`cx-semantic-delta ${className}`.trim()}
      data-mode={mode}
      data-convention={mode === 'market' ? convention : undefined}
      data-direction={direction}
      data-warn={warnOnNegative || undefined}
      title={title}
    >
      {valid ? `${sign}${displayValue.toFixed(precision)}${suffix}` : emptyText}
    </span>
  )
}

export { SteadySemanticDelta as SemanticDelta }
export type { SteadySemanticDeltaProps as SemanticDeltaProps }
