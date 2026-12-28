import { useLayoutEffect, useRef, type RefObject } from 'react'

export const minCanvasZoom = 50
export const maxCanvasZoom = 250
const touchPinchSlop = 4 // CSS pixels of finger separation before touchscreen zoom begins.

type WebKitGesture = Event & { scale: number; clientX?: number; clientY?: number }

export function useResearchCanvasZoom(
  viewport: RefObject<HTMLDivElement | null>,
  zoom: number,
  setZoom: (value: number) => void,
  expanded: boolean,
) {
  const rendered = useRef(zoom)
  const requested = useRef(zoom)
  const anchor = useRef<{ x: number; y: number; worldX: number; worldY: number } | null>(null)

  useLayoutEffect(() => {
    const el = viewport.current
    let point = anchor.current
    if (el && !point && rendered.current !== zoom) {
      // Toolbar zoom keeps the visible selection still, falling back to the viewport center.
      const button = el.querySelector<HTMLElement>('[data-node][aria-current="true"]')
      const oldScale = rendered.current / 100
      const clampToView = (coordinate: number, size: number) =>
        coordinate >= 0 && coordinate <= size ? coordinate : size / 2
      const x = button
        ? clampToView((button.offsetLeft + button.offsetWidth / 2) * oldScale - el.scrollLeft, el.clientWidth)
        : el.clientWidth / 2
      const y = button
        ? clampToView((button.offsetTop + button.offsetHeight / 2) * oldScale - el.scrollTop, el.clientHeight)
        : el.clientHeight / 2
      point = { x, y, worldX: (el.scrollLeft + x) / oldScale, worldY: (el.scrollTop + y) / oldScale }
    }
    if (el && point) {
      el.scrollLeft = (point.worldX * zoom) / 100 - point.x
      el.scrollTop = (point.worldY * zoom) / 100 - point.y
    }
    anchor.current = null
    rendered.current = requested.current = zoom
  }, [zoom, viewport])

  // Expanding or closing the canvas can replace the viewport with one in a different tree.
  useLayoutEffect(() => {
    const el = viewport.current
    if (!el) return
    let gestureStartZoom: number | null = null
    let touchStart: {
      zoom: number
      distance: number
      centerX: number
      centerY: number
      pinching: boolean
    } | null = null
    function zoomAt(value: number, clientX?: number, clientY?: number) {
      if (!el || !Number.isFinite(value)) return
      const next = Math.min(maxCanvasZoom, Math.max(minCanvasZoom, value))
      const area = el.getBoundingClientRect()
      const x =
        clientX != null && clientX >= area.left && clientX <= area.right
          ? clientX - area.left - el.clientLeft
          : el.clientWidth / 2
      const y =
        clientY != null && clientY >= area.top && clientY <= area.bottom
          ? clientY - area.top - el.clientTop
          : el.clientHeight / 2
      anchor.current = {
        x,
        y,
        worldX: ((el.scrollLeft + x) * 100) / rendered.current,
        worldY: ((el.scrollTop + y) * 100) / rendered.current,
      }
      requested.current = next
      if (next === rendered.current) anchor.current = null
      setZoom(next)
    }
    function wheel(event: WheelEvent) {
      // Trackpad scrolling uses the viewport's native scroll, including in the expanded canvas.
      if (!event.ctrlKey && !event.metaKey) return
      event.preventDefault()
      if (gestureStartZoom !== null || touchStart || !event.deltaY) return
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? el!.clientHeight : 1
      zoomAt(requested.current * Math.exp(-event.deltaY * unit * 0.003), event.clientX, event.clientY)
    }
    function gesture(event: Event) {
      event.preventDefault()
      if (event.type === 'gestureend') {
        gestureStartZoom = null
        return
      }
      if (event.type === 'gesturestart') {
        gestureStartZoom = requested.current
        return
      }
      if (gestureStartZoom !== null && !touchStart) {
        const { scale, clientX, clientY } = event as WebKitGesture
        zoomAt(gestureStartZoom * scale, clientX, clientY)
      }
    }
    function touch(event: TouchEvent) {
      if (!el) return
      if (event.touches.length !== 2) {
        touchStart = null
        return
      }
      event.preventDefault()
      const [a, b] = event.touches
      const distance = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
      if (!distance) return
      const x = (a.clientX + b.clientX) / 2
      const y = (a.clientY + b.clientY) / 2
      if (!touchStart) {
        touchStart = { zoom: requested.current, distance, centerX: x, centerY: y, pinching: false }
        return
      }
      el.scrollLeft += touchStart.centerX - x
      el.scrollTop += touchStart.centerY - y
      touchStart.centerX = x
      touchStart.centerY = y
      if (!touchStart.pinching && Math.abs(distance - touchStart.distance) < touchPinchSlop) return
      touchStart.pinching = true
      zoomAt(touchStart.zoom * (distance / touchStart.distance), x, y)
    }
    const controller = new AbortController()
    const options = { passive: false, signal: controller.signal }
    let drag: { id: number; x: number; y: number; left: number; top: number } | undefined
    el.addEventListener(
      'pointerdown',
      (event) => {
        if (
          event.pointerType === 'touch' ||
          event.button !== 0 ||
          (event.target as Element).closest('button, summary')
        )
          return
        if (el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight) return
        drag = {
          id: event.pointerId,
          x: event.clientX,
          y: event.clientY,
          left: el.scrollLeft,
          top: el.scrollTop,
        }
        el.setPointerCapture(event.pointerId)
        el.dataset.panning = 'true'
      },
      options,
    )
    el.addEventListener(
      'pointermove',
      (event) => {
        if (!drag || drag.id !== event.pointerId) return
        el.scrollLeft = drag.left + drag.x - event.clientX
        el.scrollTop = drag.top + drag.y - event.clientY
      },
      options,
    )
    el.addEventListener(
      'lostpointercapture',
      () => {
        drag = undefined
        delete el.dataset.panning
      },
      options,
    )
    el.addEventListener('wheel', wheel, options)
    for (const type of ['gesturestart', 'gesturechange', 'gestureend'])
      el.addEventListener(type, gesture, options)
    for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel'] as const)
      el.addEventListener(type, touch, options)
    return () => controller.abort()
  }, [expanded, setZoom, viewport])
}
