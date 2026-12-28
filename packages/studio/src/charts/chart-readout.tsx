import { useEffect, useEffectEvent, useLayoutEffect, useRef, type ReactNode } from 'react'
import './finance.css'

export type ChartReadoutField = { label: string; value: ReactNode; marker?: ReactNode }

const inset = 6
const within = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

type Edges = Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>

function visibleBounds(plot: HTMLElement, viewport: Edges): Edges {
  const rect = plot.getBoundingClientRect()
  let left = Math.max(rect.left, viewport.left), right = Math.min(rect.right, viewport.right)
  let top = Math.max(rect.top, viewport.top), bottom = Math.min(rect.bottom, viewport.bottom)
  for (let parent = plot.parentElement; parent; parent = parent.parentElement) {
    const style = getComputedStyle(parent)
    if (style.overflowX === 'visible' && style.overflowY === 'visible') continue
    const box = parent.getBoundingClientRect()
    if (style.overflowX !== 'visible') { left = Math.max(left, box.left); right = Math.min(right, box.right) }
    if (style.overflowY !== 'visible') { top = Math.max(top, box.top); bottom = Math.min(bottom, box.bottom) }
  }
  return { left, right, top, bottom }
}

const hasArea = (r: Edges) => r.bottom > r.top && r.right > r.left

// At each horizontal edge, measure the vertical gaps left by controls and selected marks.
// Prefer a full readout near the plot. A long readout uses the largest remaining gap.
function findPlacement(area: Edges, width: number, height: number, start: boolean, preferredY: number, obstacles: Edges[]): { x: number; y: number; height: number } | null {
  if (area.right - area.left < width || !hasArea(area)) return null
  const leftEdge = area.left, rightEdge = area.right - width
  let best: { x: number; y: number; height: number; distance: number } | null = null
  for (const x of start ? [leftEdge, rightEdge] : [rightEdge, leftEdge]) {
    let gapTop = area.top
    function consider(gapBottom: number) {
      const available = Math.min(height, gapBottom - gapTop)
      if (available < 1) return
      const y = within(preferredY, gapTop, gapBottom - available)
      const distance = Math.abs(y - preferredY)
      if (!best || available > best.height || (available === best.height && distance < best.distance)) {
        best = { x, y, height: available, distance }
      }
    }
    for (const box of obstacles) {
      if (x + width <= box.left - 3 || x >= box.right + 3 || box.bottom + 3 <= gapTop) continue
      consider(Math.min(area.bottom, box.top - 3))
      gapTop = Math.max(gapTop, box.bottom + 3)
      if (gapTop >= area.bottom) break
    }
    consider(area.bottom)
  }
  return best
}

/** Measure in viewport coordinates, even when the chart is scaled inside a preview. */
function placeReadout(tip: HTMLDivElement, plot: HTMLElement, preferStart: boolean, linkedSource?: HTMLElement | null) {
  const bounds = plot.getBoundingClientRect()
  const visual = window.visualViewport
  const top = (visual?.offsetTop ?? 0) + inset, left = (visual?.offsetLeft ?? 0) + inset
  const right = left + (visual?.width ?? document.documentElement.clientWidth) - 2 * inset
  const bottom = top + (visual?.height ?? window.innerHeight) - 2 * inset
  const viewport = { left, right, top, bottom }
  const visible = visibleBounds(plot, viewport)
  const source = linkedSource?.isConnected ? visibleBounds(linkedSource, viewport) : null
  const anchor = hasArea(visible) ? visible : source
  tip.style.visibility = anchor && hasArea(anchor) ? '' : 'hidden'
  if (!anchor || !hasArea(anchor)) return

  const scope = plot.closest('[data-readout-scope]') ?? plot.closest('article') ?? plot
  const marks = [...scope.querySelectorAll('[data-readout-anchor]')].map(el => el.getBoundingClientRect()).filter(hasArea)
  const controls = [...scope.querySelectorAll('[data-readout-controls]')].map(el => el.getBoundingClientRect())
  const obstacles: Edges[] = [...marks, ...controls]
  if (source && hasArea(source)) obstacles.push(source)
  obstacles.sort((a, b) => a.top - b.top)
  const start = marks.length ? (marks[0].left + marks[0].right) / 2 >= bounds.left + bounds.width / 2 : preferStart
  tip.dataset.corner = start ? 'start' : 'end'
  tip.style.maxInlineSize = `min(24rem, ${Math.max(1, Math.min(plot.clientWidth - 2 * inset, right - left))}px)`
  const width = tip.offsetWidth, height = tip.scrollHeight
  const scaleX = bounds.width / (plot.offsetWidth || 1), scaleY = bounds.height / (plot.offsetHeight || 1)
  const inside = {
    left: Math.max(visible.left, bounds.left + inset * scaleX), right: Math.min(visible.right, bounds.right - inset * scaleX),
    top: Math.max(visible.top, bounds.top + 4 * scaleY), bottom: Math.min(visible.bottom, bounds.bottom - 4 * scaleY),
  }
  const local = findPlacement(inside, width * scaleX, height * scaleY, start, inside.top, obstacles)
  if (local && local.height >= height * scaleY) {
    if (tip.hasAttribute('popover')) {
      tip.hidePopover()
      tip.removeAttribute('popover')
    }
    tip.style.inset = `${(local.y - bounds.top) / scaleY}px auto auto ${(local.x - bounds.left) / scaleX}px`
    tip.style.maxBlockSize = ''
    delete tip.dataset.scrollable
    return
  }

  const preferredY = hasArea(visible) ? visible.top + 4 : anchor.top - height - inset
  const nearChart = { ...viewport, left: within(anchor.left + inset, left, right - width),
    right: within(anchor.right - inset, left + width, right) }
  const near = findPlacement(nearChart, width, height, start, preferredY, obstacles)
  const full = near?.height === height ? near : findPlacement(viewport, width, height, start, preferredY, obstacles)
  const slot = near && (!full || near.height >= full.height) ? near : full
  if (!slot) { tip.style.visibility = 'hidden'; return }

  if (typeof tip.showPopover === 'function') {
    if (!tip.hasAttribute('popover')) tip.setAttribute('popover', 'manual')
    if (!tip.matches(':popover-open')) tip.showPopover()
    tip.style.inset = `${slot.y}px auto auto ${slot.x}px`
    tip.style.maxBlockSize = slot.height + 'px'
  } else {
    tip.style.inset = `${(slot.y - bounds.top) / scaleY}px auto auto ${(slot.x - bounds.left) / scaleX}px`
    tip.style.maxBlockSize = slot.height / scaleY + 'px'
  }
  tip.toggleAttribute('data-scrollable', tip.scrollHeight > tip.clientHeight + 1)
}

/** The chart control exposes the same values to assistive technology. */
export function ChartReadout({ atStart, linkedSource, onDismiss, heading, fields, className = '' }: {
  atStart: boolean; linkedSource?: HTMLElement | null; onDismiss: () => void; heading: string; fields: readonly ChartReadoutField[]; className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const touchScroll = useRef<{ id: number; y: number; top: number } | null>(null)
  const dismiss = useEffectEvent(onDismiss)
  const layout = useEffectEvent(() => {
    const el = ref.current
    if (el?.isConnected && el.parentElement) placeReadout(el, el.parentElement, atStart, linkedSource)
  })
  // Coordinates and cell bounds can change without a React render (zoom, scroll, font load).
  useLayoutEffect(() => { layout() })
  useLayoutEffect(() => {
    const el = ref.current!, plot = el.parentElement!
    const update = () => layout()
    const observer = new ResizeObserver(update)
    observer.observe(plot)
    observer.observe(el)
    window.addEventListener('scroll', update, true)
    window.visualViewport?.addEventListener('resize', update)
    window.visualViewport?.addEventListener('scroll', update)
    function wheel(event: WheelEvent) {
      if (!el.hasAttribute('data-scrollable') || event.ctrlKey || !event.deltaY) return
      const before = el.scrollTop
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? el.clientHeight : 1
      el.scrollTop += event.deltaY * unit
      if (el.scrollTop !== before) event.preventDefault()
    }
    function page(event: KeyboardEvent) {
      if (!el.hasAttribute('data-scrollable') || !['PageUp', 'PageDown'].includes(event.key)) return
      event.preventDefault()
      el.scrollTop += (event.key === 'PageUp' ? -1 : 1) * el.clientHeight
    }
    plot.addEventListener('wheel', wheel, { passive: false })
    plot.addEventListener('keydown', page)
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', update, true)
      window.visualViewport?.removeEventListener('resize', update)
      window.visualViewport?.removeEventListener('scroll', update)
      plot.removeEventListener('wheel', wheel)
      plot.removeEventListener('keydown', page)
    }
  }, [])
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.defaultPrevented) dismiss()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])
  return <div ref={ref} className={'cx-chart-readout ' + className} data-corner={atStart ? 'start' : 'end'} aria-hidden="true"
    onPointerDown={e => {
      e.stopPropagation()
      if (e.pointerType !== 'touch' || !e.isPrimary || !e.currentTarget.hasAttribute('data-scrollable')) return
      touchScroll.current = { id: e.pointerId, y: e.clientY, top: e.currentTarget.scrollTop }
      e.currentTarget.setPointerCapture(e.pointerId)
    }}
    onPointerMove={e => {
      e.stopPropagation()
      const drag = touchScroll.current
      if (drag?.id === e.pointerId) e.currentTarget.scrollTop = drag.top + drag.y - e.clientY
    }}
    onPointerUp={e => e.stopPropagation()} onPointerCancel={e => e.stopPropagation()}
    onLostPointerCapture={() => { touchScroll.current = null }} onClick={e => e.stopPropagation()}>
    <strong className="cx-fchart-at">{heading}</strong>
    {fields.map(({ label, value, marker }, i) => <span className="cx-fchart-value" key={i}>
      <span>{label}</span>{marker} <strong>{value}</strong>
    </span>)}
  </div>
}
