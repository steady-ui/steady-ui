import { useSteadyText } from '../tokens/locale'
import { useEffect, useState, type MouseEvent, type ReactNode, type RefObject } from 'react'
import { Check } from 'lucide-react'
import './process-navigation.css'

export type TimelineItem = {
  id: string
  title: ReactNode
  description?: ReactNode
  time?: string
  dateTime?: string
  icon?: ReactNode
}

export type TimelineProps = {
  items: readonly TimelineItem[]
  label: string
  activeId?: string
}

export function Timeline({ items, label, activeId }: TimelineProps) {
  return <ol className="cx-timeline" role="list" aria-label={label}>
    {items.map(item => <li key={item.id} aria-current={item.id === activeId ? 'step' : undefined}>
      <span className="cx-timeline-marker" aria-hidden="true">{item.icon}</span>
      <div className="cx-timeline-heading"><strong>{item.title}</strong>
        {item.time && <time dateTime={item.dateTime}>{item.time}</time>}
      </div>
      {item.description != null && <div className="cx-timeline-description">{item.description}</div>}
    </li>)}
  </ol>
}

export type Step = { id: string; label: ReactNode; description?: ReactNode; disabled?: boolean }
export type StepperProps = {
  steps: readonly Step[]
  label: string
  active: string
  onChange?: (id: string) => void
  allowFutureSteps?: boolean
  orientation?: 'horizontal' | 'vertical'
}

export function Stepper({ steps, label, active, onChange, allowFutureSteps = false, orientation = 'horizontal' }: StepperProps) {
  const current = steps.findIndex(step => step.id === active)
  return <ol className="cx-stepper" data-orientation={orientation} role="list" aria-label={label}>
    {steps.map((step, index) => {
      const complete = index < current
      const isCurrent = index === current
      const contents = <>
        <span className="cx-stepper-marker" aria-hidden="true">{complete ? <Check size={13} /> : index + 1}</span>
        <span className="cx-stepper-text"><strong>{step.label}</strong>
          {step.description != null && <small>{step.description}</small>}
        </span>
      </>
      return <li key={step.id} aria-current={isCurrent ? 'step' : undefined} data-complete={complete || undefined}>
        {onChange
          ? <button type="button" className="cx-stepper-item" disabled={step.disabled || (!allowFutureSteps && index > current)}
              onClick={() => { if (!isCurrent) onChange(step.id) }}>{contents}</button>
          : <div className="cx-stepper-item">{contents}</div>}
      </li>
    })}
  </ol>
}

export type TableOfContentsItem = { id: string; label: ReactNode; depth?: number }
export type TableOfContentsProps = {
  items: readonly TableOfContentsItem[]
  label?: string
  activeId?: string
  scrollRoot?: RefObject<HTMLElement | null>
  offset?: number
}

export function TableOfContents(inputProps: TableOfContentsProps) {
  const translate = useSteadyText()
  const { items, label = translate('Contents', '目录'), activeId, scrollRoot, offset = 0 } = inputProps
  const [local, setLocal] = useState('')
  useEffect(() => {
    if (activeId !== undefined || items.length === 0) return
    const root = scrollRoot?.current
    let frame = 0
    function update() {
      frame = 0
      const top = (root?.getBoundingClientRect().top ?? 0) + offset + 2
      const targets = items.flatMap(item => {
        const node = document.getElementById(item.id)
        return node && (!root || root.contains(node)) ? [node] : []
      })
      if (targets.length === 0) return
      const viewport = root ?? document.scrollingElement
      const atEnd = viewport && viewport.scrollTop > 0 &&
        viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop <= 2
      let next = targets[0].id
      if (atEnd) next = targets[targets.length - 1].id
      else for (const node of targets) if (node.getBoundingClientRect().top <= top) next = node.id
      setLocal(next)
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    const source = root ?? window
    source.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      source.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [activeId, items, offset, scrollRoot])

  function navigate(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.defaultPrevented) return
    const target = document.getElementById(id)
    const root = scrollRoot?.current
    if (!target || (root && !root.contains(target))) return
    event.preventDefault()
    const top = target.getBoundingClientRect().top - offset
    if (root) root.scrollTo({ top: root.scrollTop + top - root.getBoundingClientRect().top })
    else window.scrollTo({ top: window.scrollY + top })
    if (!target.hasAttribute('tabindex')) {
      target.tabIndex = -1
      target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true })
    }
    target.focus({ preventScroll: true })
    setLocal(id)
  }

  return <nav className="cx-table-of-contents" aria-label={label}>
    <ol role="list">
      {items.map(item => <li key={item.id}>
        <a href={'#' + encodeURIComponent(item.id)} aria-current={(activeId ?? local) === item.id ? 'location' : undefined}
          style={{ paddingInlineStart: 8 + Math.max(0, Math.min(3, item.depth ?? 0)) * 12 }}
          onClick={event => navigate(event, item.id)}>{item.label}</a>
      </li>)}
    </ol>
  </nav>
}

export { Timeline as SteadyTimeline, Stepper as SteadyStepper, TableOfContents as SteadyTableOfContents }
