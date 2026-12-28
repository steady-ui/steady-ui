import { useCallback, useEffect, useRef, useState, type ComponentPropsWithRef } from 'react'
import './scroll-area.css'

export type ScrollAreaProps = ComponentPropsWithRef<'div'> & {
  label: string
  axis?: 'x' | 'y' | 'both'
  stableGutter?: boolean
  onScrollPositionChange?: (position: { x: number; y: number }) => void
}

export function ScrollArea({
  label, axis = 'both', stableGutter = true, onScrollPositionChange, onScroll, tabIndex,
  className, children, ref, ...props
}: ScrollAreaProps) {
  const viewport = useRef<HTMLDivElement>(null)
  const [overflow, setOverflow] = useState(false)
  const bindViewport = useCallback((element: HTMLDivElement | null) => {
    viewport.current = element
    if (typeof ref === 'function') {
      const cleanup = ref(element)
      if (cleanup) return () => {
        viewport.current = null
        cleanup()
      }
    } else if (ref) {
      ref.current = element
    }
  }, [ref])

  useEffect(() => {
    const element = viewport.current
    if (!element || tabIndex !== undefined) return
    const measure = () => {
      setOverflow((axis !== 'y' && element.scrollWidth > element.clientWidth) ||
        (axis !== 'x' && element.scrollHeight > element.clientHeight))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    if (element.firstElementChild) observer.observe(element.firstElementChild)
    return () => observer.disconnect()
  }, [axis, tabIndex])

  return <div {...props} ref={bindViewport} className={['cx-scroll-area', className].filter(Boolean).join(' ')}
    role="region" aria-label={label} tabIndex={tabIndex ?? (overflow ? 0 : undefined)}
    data-axis={axis} data-stable-gutter={stableGutter || undefined}
    onScroll={event => {
      onScroll?.(event)
      const { scrollLeft, scrollTop } = event.currentTarget
      onScrollPositionChange?.({ x: scrollLeft, y: scrollTop })
    }}>
    <div className="cx-scroll-area-content">{children}</div>
  </div>
}

export { ScrollArea as SteadyScrollArea }
