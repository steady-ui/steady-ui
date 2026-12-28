import { useSteadyConfig } from '../tokens/provider'
import type { ReactNode } from 'react'
import { SteadySpinner } from './feedback'
import './loading-overlay.css'

export type LoadingOverlayProps = {
  visible: boolean
  label?: string
  children: ReactNode
}

export function LoadingOverlay({ visible, label: customLabel, children }: LoadingOverlayProps) {
  const { messages: t } = useSteadyConfig()
  const label = customLabel ?? t.loading
  return <div className="cx-loading-overlay">
    <div aria-busy={visible} inert={visible}>{children}</div>
    <span role="status" className="cx-visually-hidden">{visible ? label : ''}</span>
    {visible && <div className="cx-loading-overlay-cover" aria-hidden="true">
      <div className="cx-loading-overlay-message">
        <SteadySpinner />
        <span>{label}</span>
      </div>
    </div>}
  </div>
}

export { LoadingOverlay as SteadyLoadingOverlay }
