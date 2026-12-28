import type { ReactNode } from 'react'
import '../tokens/tokens.css'
import './demos.css'

export function SteadyExampleStage({ id, children }: { id: string; children: ReactNode }) {
  return <div className="cx-theme cx-demo" data-demo={id}>{children}</div>
}
