import { createContext, useContext, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { ChevronDown } from 'lucide-react'
import { SteadyCollapsible } from './collapsible'
import './accordion.css'

type SharedProps = { children: ReactNode; label?: string; headingLevel?: 2 | 3 | 4 | 5 | 6 }
export type AccordionProps = SharedProps & (
  | { multiple?: false; value?: string | null; defaultValue?: string | null; onChange?: (value: string | null) => void }
  | { multiple: true; value?: readonly string[]; defaultValue?: readonly string[]; onChange?: (value: string[]) => void }
)
export type AccordionItemProps = { value: string; title: ReactNode; children: ReactNode; disabled?: boolean }
const AccordionContext = createContext<{
  expanded: readonly string[]
  heading: 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
  toggle: (value: string) => void
} | null>(null)

const accordion = '[data-cx-accordion]'
const trigger = 'button[data-cx-accordion-trigger]'

function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
  const current = event.target
  if (!(current instanceof HTMLButtonElement) || !current.matches(trigger) || current.closest(accordion) !== event.currentTarget) return
  const key = event.key
  if (key !== 'ArrowDown' && key !== 'ArrowUp' && key !== 'Home' && key !== 'End') return
  const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>(trigger + ':enabled')]
    .filter(button => button.closest(accordion) === event.currentTarget)
  const index = buttons.indexOf(current)
  if (index < 0) return
  const next = key === 'Home' ? 0 : key === 'End' ? buttons.length - 1
    : (index + (key === 'ArrowUp' ? -1 : 1) + buttons.length) % buttons.length
  event.preventDefault()
  buttons[next].focus()
}

export function Accordion(props: AccordionProps) {
  const { children, label, headingLevel = 3, multiple } = props
  const [local, setLocal] = useState<readonly string[]>(() => {
    if (props.multiple) return props.defaultValue ?? []
    return props.defaultValue == null ? [] : [props.defaultValue]
  })
  const expanded = props.value === undefined ? local
    : props.multiple ? props.value : props.value === null ? [] : [props.value]
  const handledInvalid = useRef(false)

  function change(next: string[]) {
    if (props.value === undefined) setLocal(next)
    if (props.multiple) props.onChange?.(next)
    else props.onChange?.(next[0] ?? null)
  }
  function toggle(value: string) {
    change(expanded.includes(value) ? expanded.filter(open => open !== value) : multiple ? [...expanded, value] : [value])
  }
  function revealInvalid(event: FormEvent<HTMLDivElement>) {
    if (!(event.target instanceof Element)) return
    const item = event.target.closest<HTMLElement>('[data-cx-accordion-item]')
    if (!item || item.closest(accordion) !== event.currentTarget || handledInvalid.current) return
    // Leave the first invalid panel open when the browser visits several fields in one submit.
    if (!multiple) {
      handledInvalid.current = true
      queueMicrotask(() => { handledInvalid.current = false })
    }
    const value = item.dataset.cxAccordionItem!
    if (!expanded.includes(value)) flushSync(() => change(multiple ? [...expanded, value] : [value]))
  }
  return <AccordionContext.Provider value={{ expanded, heading: `h${headingLevel}`, toggle }}>
    <div className="cx-accordion" data-cx-accordion="" role={label ? 'group' : undefined} aria-label={label}
      onKeyDown={moveFocus} onInvalidCapture={revealInvalid}>{children}</div>
  </AccordionContext.Provider>
}

export function AccordionItem({ value, title, children, disabled }: AccordionItemProps) {
  const group = useContext(AccordionContext)
  const id = useId()
  if (!group) throw new Error('AccordionItem must be rendered within Accordion')
  const open = group.expanded.includes(value)
  const Heading = group.heading
  return <div className="cx-accordion-item" data-cx-accordion-item={value} data-open={open || undefined}>
    <Heading className="cx-accordion-heading">
      <button className="cx-accordion-trigger" data-cx-accordion-trigger="" type="button" id={id}
        aria-expanded={open} aria-controls={id + '-panel'} disabled={disabled} onClick={() => group.toggle(value)}>
        <span>{title}</span><ChevronDown size={15} aria-hidden="true" />
      </button>
    </Heading>
    <SteadyCollapsible expanded={open} keepMounted animateContentResize={false} shouldAnimate={false} contentSpacing="none">
      <div className="cx-accordion-panel" id={id + '-panel'} role="group" aria-labelledby={id}>{children}</div>
    </SteadyCollapsible>
  </div>
}

export { Accordion as SteadyAccordion, AccordionItem as SteadyAccordionItem }
