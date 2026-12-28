import { useSteadyConfig } from '../tokens/provider'
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { PrimitiveIcon } from '../tokens/primitive-icons'
import { useSteadyPortalTheme } from '../tokens/theme'
import { SteadyIconButton } from './button'
import './action-bar.css'

export type SteadyActionBarProps = {
  open: boolean
  count?: number
  label?: ReactNode
  actions: ReactNode
  onClear?: () => void
  embedded?: boolean
}

export function SteadyActionBar({
  open, count, label, actions, onClear, embedded = false,
}: SteadyActionBarProps) {
  const { messages: t, portalContainer } = useSteadyConfig()
  const theme = useSteadyPortalTheme()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  useEffect(() => {
    if (!open || !onClear) return
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || event.repeat) return
      if (event.target instanceof Element && event.target.closest('dialog, [role="dialog"], [role="menu"]')) return
      event.preventDefault()
      onClear()
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [open, onClear])

  if (!open) return null
  const bar = <div role="group" aria-label={t.bulkActions} className="cx-action-bar" data-embedded={embedded || undefined}>
    <div className="cx-action-bar-selection" role="status">
      {label ?? t.selected}
      {count != null && <span className="cx-action-bar-count">{count}</span>}
    </div>
    <div className="cx-action-bar-actions">
      {actions}
      {onClear && <SteadyIconButton label={t.clearSelection} icon={<PrimitiveIcon name="x" size={14} />}
        size="compact" uniform onClick={onClear} />}
    </div>
  </div>

  return embedded ? bar : !mounted ? null
    : createPortal(<div {...theme}>{bar}</div>, portalContainer ?? document.body)
}
