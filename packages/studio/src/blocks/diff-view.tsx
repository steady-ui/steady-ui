import { lazy, Suspense } from 'react'
import { useSteadyConfig } from '../tokens/provider'
import type { SteadyDiffViewProps } from './diff-renderer'
import type { SteadyReview as RenderReview } from './review-renderer'

export type { SteadyDiffViewProps } from './diff-renderer'

// Hosts commonly import these alongside other controls from the root entry.
// Keep rendering, file comparison and themes out of the static import graph.
const Diff = lazy(() => import('./diff-renderer').then(m => ({ default: m.SteadyDiffView })))
const Review = lazy(() => import('./review-renderer').then(m => ({ default: m.SteadyReview })))

function Pending() {
  const { messages } = useSteadyConfig()
  return <div role="status" aria-busy="true">{messages.loading}</div>
}

export function SteadyDiffView(props: SteadyDiffViewProps) {
  return <Suspense fallback={<Pending />}><Diff {...props} /></Suspense>
}

export function SteadyReview(props: Parameters<typeof RenderReview>[0]) {
  return <Suspense fallback={<Pending />}><Review {...props} /></Suspense>
}
