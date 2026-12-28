import { useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import './splitter.css'

export type SplitterProps = {
  first: ReactNode
  second: ReactNode
  label: string
  orientation?: 'horizontal' | 'vertical'
  value?: number
  defaultValue?: number
  min?: number
  max?: number
  onChange?: (value: number) => void
}

type Drag = { pointerId: number; start: number; value: number; available: number; direction: number }
const finite = (number: number, fallback: number) => Number.isFinite(number) ? number : fallback
const bound = (number: number, min: number, max: number) => Math.min(max, Math.max(number, min))

export function Splitter({ first, second, label, orientation = 'horizontal', value, defaultValue = 50, min = 15, max = 85, onChange }: SplitterProps) {
  const [local, setLocal] = useState(defaultValue)
  const drag = useRef<Drag | null>(null)
  const container = useRef<HTMLDivElement>(null)
  const firstId = useId()
  const horizontal = orientation === 'horizontal'
  const lower = bound(finite(min, 15), 0, 100)
  const upper = bound(finite(max, 85), lower, 100)
  const size = bound(finite(value ?? local, 50), lower, upper)
  const tracks = `minmax(0, ${size}fr) auto minmax(0, ${100 - size}fr)`
  const axisDirection = () => horizontal && container.current && getComputedStyle(container.current).direction === 'rtl' ? -1 : 1
  function resize(target: number) {
    const next = bound(Math.round(target * 10) / 10, lower, upper)
    if (next === size) return
    if (value === undefined) setLocal(next)
    onChange?.(next)
  }
  function keyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? 10 : 1
    const previous = horizontal ? 'ArrowLeft' : 'ArrowUp'
    const next = horizontal ? 'ArrowRight' : 'ArrowDown'
    if (event.key === previous) resize(size - step * axisDirection())
    else if (event.key === next) resize(size + step * axisDirection())
    else if (event.key === 'Home') resize(lower)
    else if (event.key === 'End') resize(upper)
    else return
    event.preventDefault()
  }
  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || !event.isPrimary || !container.current) return
    const handle = event.currentTarget
    const available = horizontal ? container.current.clientWidth - handle.offsetWidth : container.current.clientHeight - handle.offsetHeight
    if (available <= 0) return
    drag.current = { pointerId: event.pointerId, start: horizontal ? event.clientX : event.clientY, value: size, available, direction: axisDirection() }
    handle.focus()
    handle.setPointerCapture(event.pointerId)
    event.preventDefault()
  }
  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    const active = drag.current
    if (!active || active.pointerId !== event.pointerId) return
    const position = horizontal ? event.clientX : event.clientY
    resize(active.value + (position - active.start) / active.available * 100 * active.direction)
  }

  return <div ref={container} className="cx-splitter" data-orientation={orientation}
    style={horizontal ? { gridTemplateColumns: tracks } : { gridTemplateRows: tracks }}>
    <div id={firstId} className="cx-splitter-pane">{first}</div>
    <div role="separator" aria-label={label} aria-controls={firstId} aria-orientation={horizontal ? 'vertical' : 'horizontal'}
      aria-valuemin={lower} aria-valuemax={upper} aria-valuenow={size} aria-valuetext={`${size}%`} tabIndex={0}
      className="cx-splitter-handle" onKeyDown={keyDown} onPointerDown={pointerDown} onPointerMove={pointerMove}
      onLostPointerCapture={() => { drag.current = null }} />
    <div className="cx-splitter-pane">{second}</div>
  </div>
}

export { Splitter as SteadySplitter }
