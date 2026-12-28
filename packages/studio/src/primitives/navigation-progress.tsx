import { useSteadyText } from '../tokens/locale'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { useSteadyPortalTheme } from '../tokens/theme'
import './navigation-progress.css'

export type SteadyNavigationProgressProps = {
  /** Percentage in the range 0–100. A value of 0 hides the bar. */
  value?: number
  embedded?: boolean
}

let progress = 0
let completion: ReturnType<typeof setTimeout> | undefined
const listeners = new Set<() => void>()

const clampProgress = (value: number) => Number.isFinite(value) ? Math.max(0, Math.min(value, 100)) : 0

function update(value: number) {
  clearTimeout(completion)
  completion = undefined
  const next = clampProgress(value)
  if (next === progress) return
  progress = next
  listeners.forEach(listener => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export const steadyNavigationProgress = {
  start: () => update(8),
  set: update,
  increment(step = 10) {
    if (Number.isFinite(step) && progress < 100) update(Math.min(99, progress + step))
  },
  complete() {
    if (progress === 0) return
    update(100)
    completion = setTimeout(() => update(0), 300)
  },
  reset: () => update(0),
}

export function SteadyNavigationProgress({ value, embedded = false }: SteadyNavigationProgressProps) {
  const translate = useSteadyText()
  const snapshot = useSyncExternalStore(subscribe, () => progress, () => 0)
  const current = value === undefined ? snapshot : clampProgress(value)
  const theme = useSteadyPortalTheme()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const content = <div {...(!embedded ? theme : undefined)}
    className={embedded ? 'cx-navigation-progress' : theme.className + ' cx-navigation-progress'}
    data-embedded={embedded || undefined} data-active={current > 0 || undefined}
    role={current > 0 ? 'progressbar' : undefined} aria-label={current > 0 ? translate('Navigation progress', '导航进度') : undefined}
    aria-valuenow={current > 0 ? current : undefined}>
    <span style={{ transform: `scaleX(${current / 100})` }} />
  </div>
  return embedded ? content : mounted ? createPortal(content, document.body) : null
}
