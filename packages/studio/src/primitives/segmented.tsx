import { useEffect, useLayoutEffect, useRef } from 'react'
import { reserveSwitchSpace } from '../tokens/switch-space'
import '../tokens/tokens.css'
import './controls.css'

export function SteadySegmented<T extends string>({ label, options, value, onChange, variant = 'default' }: {
  label: string; options: readonly { value: T; label: string; ariaLabel?: string; disabled?: boolean }[]
  value: T; onChange: (value: T) => void; variant?: 'default' | 'sliding' | 'text'
}) {
  // EShr.T uses a button group, not a radio group with automatic selection.
  const root = useRef<HTMLDivElement>(null)
  const releaseImplicit = useRef<(() => void) | undefined>(undefined)
  useLayoutEffect(() => () => releaseImplicit.current?.(), [])
  useLayoutEffect(() => {
    const container = root.current
    if (!container || variant !== 'sliding') return
    const measure = () => {
      const selected = container.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')
      if (!selected?.offsetWidth) { delete container.dataset.measured; return }
      container.style.setProperty('--cx-thumb-x', selected.offsetLeft + 'px')
      container.style.setProperty('--cx-thumb-width', selected.offsetWidth + 'px')
      container.dataset.measured = 'true'
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    container.querySelectorAll('button').forEach(button => observer.observe(button))
    return () => observer.disconnect()
  }, [options, value, variant])
  useEffect(() => {
    const container = root.current
    if (!container) return
    const revealSelection = () => {
      const selected = container.querySelector<HTMLButtonElement>('[aria-pressed="true"]')
      if (!selected) return
      if (selected.offsetLeft < container.scrollLeft) container.scrollLeft = selected.offsetLeft
      else if (selected.offsetLeft + selected.offsetWidth > container.scrollLeft + container.clientWidth) container.scrollLeft = selected.offsetLeft + selected.offsetWidth - container.clientWidth
    }
    revealSelection()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(revealSelection)
    observer.observe(container)
    container.querySelectorAll('button').forEach(button => observer.observe(button))
    return () => observer.disconnect()
  }, [options, value])
  return <div ref={root} className="cx-segmented" data-variant={variant} role="group" aria-label={label} onKeyDown={event => {
    if (variant === 'default' || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey || event.defaultPrevented) return
    const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End']
    if (!keys.includes(event.key)) return
    const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')]
    const current = buttons.indexOf(event.target as HTMLButtonElement)
    if (current < 0) return
    const step = (event.key === 'ArrowLeft' ? -1 : 1) * (getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1)
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (current + step + buttons.length) % buttons.length
    event.preventDefault()
    buttons[next].focus({ preventScroll: true })
    buttons[next].click()
  }} onWheel={event => {
    const delta = event.deltaX || event.deltaY
    if (delta) event.currentTarget.scrollLeft += delta
  }}>
    {options.map(option => <button className="cx-btn" data-tone="ghost" key={option.value} type="button"
      aria-label={option.ariaLabel} aria-pressed={value === option.value} disabled={option.disabled} onClick={() => {
        if (option.value !== value) {
          let region = root.current?.closest<HTMLElement>('[data-steady-switch-region]')
          // With no explicit boundary the control and its panel are siblings.
          // Release the reservation when navigation removes this control.
          if (!region) {
            const card = root.current?.closest<HTMLElement>('.cx-card')
            releaseImplicit.current = reserveSwitchSpace(card ?? root.current?.parentElement ?? null)
          }
          while (region) {
            reserveSwitchSpace(region)
            region = region.parentElement?.closest<HTMLElement>('[data-steady-switch-region]')
          }
        }
        onChange(option.value)
      }}>{option.label}</button>)}
  </div>
}
