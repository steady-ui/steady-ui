import { useSteadyText } from '../tokens/locale'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { SteadyButton } from './button'
import './spoiler.css'

export type SteadySpoilerProps = {
  children: ReactNode
  maxHeight?: number
  showLabel?: ReactNode
  hideLabel?: ReactNode
  expanded?: boolean
  onExpandedChange?: (expanded: boolean) => void
  initialState?: boolean
}

export function SteadySpoiler(inputProps: SteadySpoilerProps) {
  const translate = useSteadyText()
  const {
  children, maxHeight = 96, showLabel = translate('Expand all', '展开全部'), hideLabel = translate('Collapse', '收起'),
  expanded, onExpandedChange, initialState = false,
} = inputProps
  const id = useId()
  const content = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState<number>()
  const [localExpanded, setLocalExpanded] = useState(initialState)
  const open = expanded ?? localExpanded
  const limit = Number.isFinite(maxHeight) ? Math.max(0, maxHeight) : 96
  const overflows = height !== undefined && height > limit

  useLayoutEffect(() => {
    const node = content.current
    if (!node) return
    const measure = () => setHeight(node.offsetHeight)
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  function changeExpanded(next: boolean) {
    if (expanded === undefined) setLocalExpanded(next)
    onExpandedChange?.(next)
  }

  return <div className="cx-spoiler">
    <div id={id} className="cx-spoiler-viewport" data-collapsed={!open && overflows || undefined}
      style={{ maxHeight: open ? height : limit }}
      onFocusCapture={event => {
        // Reveal a clipped link or control when a keyboard user reaches it.
        if (!open && overflows && event.target.getBoundingClientRect().bottom > event.currentTarget.getBoundingClientRect().bottom) {
          changeExpanded(true)
        }
      }}>
      <div className="cx-spoiler-content" ref={content}>{children}</div>
    </div>
    {overflows && <SteadyButton size="compact" tone="ghost" className="cx-spoiler-toggle"
      aria-controls={id} aria-expanded={open} onClick={() => changeExpanded(!open)}>
      {open ? hideLabel : showLabel}
    </SteadyButton>}
  </div>
}
