import { useId, useState, type ReactNode } from 'react'
import { PrimitiveIcon } from '../tokens/primitive-icons'
import './disclosure.css'

export type SteadyDisclosureProps = {
  summary: ReactNode
  badge?: ReactNode
  tone?: 'plain' | 'subtle' | 'card'
  defaultOpen?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
  children: ReactNode
  className?: string
}

export function SteadyDisclosure({
  summary, badge, tone = 'subtle', defaultOpen = false, open, onOpenChange, children, className = '',
}: SteadyDisclosureProps) {
  const panelId = useId()
  const [localOpen, setLocalOpen] = useState(defaultOpen)
  const expanded = open ?? localOpen

  function toggle() {
    const next = !expanded
    if (open === undefined) setLocalOpen(next)
    onOpenChange?.(next)
  }

  return (
    <div className={`cx-disclosure ${className}`.trim()} data-tone={tone} data-open={expanded || undefined}>
      <button type="button" className="cx-disclosure-trigger" aria-expanded={expanded} aria-controls={panelId} onClick={toggle}>
        <PrimitiveIcon name="chevronDown" size={14} className="cx-disclosure-chevron" />
        <span className="cx-disclosure-summary">{summary}</span>
        {badge != null && <span className="cx-disclosure-badge">{badge}</span>}
      </button>
      <div className="cx-disclosure-panel" id={panelId} inert={!expanded}>
        <div className="cx-disclosure-clip">
          <div className="cx-disclosure-content">{children}</div>
        </div>
      </div>
    </div>
  )
}

export { SteadyDisclosure as Disclosure }
export type { SteadyDisclosureProps as DisclosureProps }
