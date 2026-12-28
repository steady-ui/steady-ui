import type { CSSProperties, ReactNode } from 'react'
import type { SteadyTone } from './feedback'
import './indicator.css'

export type SteadyIndicatorProps = {
  children: ReactNode
  label?: ReactNode
  tone?: SteadyTone
  position?: 'top-end' | 'top-start' | 'bottom-end' | 'bottom-start'
  size?: number
  processing?: boolean
  disabled?: boolean
  withBorder?: boolean
}

export function SteadyIndicator({
  children, label, tone = 'info', position = 'top-end', size, processing = false,
  disabled = false, withBorder = false,
}: SteadyIndicatorProps) {
  const labeled = label != null && typeof label !== 'boolean'
  const pixels = size != null && Number.isFinite(size) && size > 0 ? size : labeled ? 18 : 8
  return <span className="cx-indicator">
    {children}
    {!disabled && <span className="cx-indicator-mark" data-indicator-tone={tone}
      data-position={position} data-label={labeled || undefined} data-border={withBorder || undefined}
      data-processing={processing || undefined} aria-hidden={labeled ? undefined : true}
      style={{ '--cx-indicator-size': `${pixels}px` } as CSSProperties}>{label}</span>}
  </span>
}
