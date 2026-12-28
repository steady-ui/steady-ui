import { useSteadyText } from '../tokens/locale'
import { useCallback, useEffect, useId, useRef, useState, type HTMLAttributes } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { ScrollArea } from './scroll-area'
import './scroller.css'

export type ScrollerProps = HTMLAttributes<HTMLDivElement> & {
  label: string
  scrollAmount?: number
  previousLabel?: string
  nextLabel?: string
}

export function Scroller(inputProps: ScrollerProps) {
  const translate = useSteadyText()
  const {
  label, scrollAmount, previousLabel = translate('Scroll back', '向前滚动'), nextLabel = translate('Scroll forward', '向后滚动'),
  children, className, ...props
} = inputProps
  const viewport = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const viewportId = useId()
  const [edges, setEdges] = useState({ previous: false, next: false, rtl: false })

  const measure = useCallback(() => {
    const element = viewport.current
    if (!element) return
    const rtl = getComputedStyle(element).direction === 'rtl'
    const position = rtl ? -element.scrollLeft : element.scrollLeft
    const remaining = element.scrollWidth - element.clientWidth - position
    const previous = position > 1
    const next = remaining > 1
    setEdges(current => current.previous === previous && current.next === next && current.rtl === rtl
      ? current : { previous, next, rtl })
  }, [])

  useEffect(() => {
    if (!viewport.current || !track.current) return
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(viewport.current)
    observer.observe(track.current)
    return () => observer.disconnect()
  }, [measure])

  function move(direction: -1 | 1) {
    const element = viewport.current
    if (!element || !(direction < 0 ? edges.previous : edges.next)) return
    const distance = scrollAmount && Number.isFinite(scrollAmount) && scrollAmount > 0
      ? scrollAmount : element.clientWidth * 0.8
    const left = distance * direction * (edges.rtl ? -1 : 1)
    element.scrollBy({ left })
  }

  const PreviousIcon = edges.rtl ? ChevronRight : ChevronLeft
  const NextIcon = edges.rtl ? ChevronLeft : ChevronRight
  return <div {...props} className={['cx-scroller', className].filter(Boolean).join(' ')}>
    <button type="button" className="cx-scroller-control" aria-label={previousLabel}
      aria-controls={viewportId} aria-disabled={!edges.previous} tabIndex={edges.previous ? 0 : -1}
      onClick={() => move(-1)}><PreviousIcon aria-hidden="true" size={16} /></button>
    <ScrollArea ref={viewport} axis="x" label={label} id={viewportId} className="cx-scroller-viewport"
      tabIndex={edges.previous || edges.next ? 0 : -1} onScroll={measure}>
      <div ref={track} className="cx-scroller-track">{children}</div>
    </ScrollArea>
    <button type="button" className="cx-scroller-control" aria-label={nextLabel}
      aria-controls={viewportId} aria-disabled={!edges.next} tabIndex={edges.next ? 0 : -1}
      onClick={() => move(1)}><NextIcon aria-hidden="true" size={16} /></button>
  </div>
}

export { Scroller as SteadyScroller }
