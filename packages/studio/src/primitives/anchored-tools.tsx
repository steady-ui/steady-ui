import { useSteadyText } from '../tokens/locale'
import { useEffect, useId, useMemo, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import * as Popover from '@radix-ui/react-popover'
import { Autocomplete, Input, ListBox, ListBoxItem, SearchField } from 'react-aria-components'
import { Check, ChevronDown } from 'lucide-react'
import { useSteadyPortalTheme } from '../tokens/theme'
import type { Choice } from './forms'
import './anchored-tools.css'

type SurfaceProps = ComponentProps<typeof Popover.Content> & { container?: HTMLElement }
function PopupSurface({ children, className, container, style, ...props }: SurfaceProps) {
  const theme = useSteadyPortalTheme()
  return <Popover.Portal container={container}>
    <Popover.Content {...theme} {...props} className={[theme.className, 'cx-anchored-panel', className].filter(Boolean).join(' ')}
      style={{ ...theme.style, ...style }} sideOffset={5} collisionPadding={8}>
      {children}
    </Popover.Content>
  </Popover.Portal>
}

function popupContainer(trigger: HTMLElement | null) {
  return trigger?.closest<HTMLElement>('dialog, [role="dialog"][aria-modal="true"]') ?? undefined
}

export type HoverCardProps = {
  trigger: ReactNode
  children: ReactNode
  label: string
  openDelay?: number
}

export function HoverCard({ trigger, children, label, openDelay = 140 }: HoverCardProps) {
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const skipFocus = useRef(false)
  const enterCard = useRef(false)
  const id = useId()

  function clearPending() {
    if (timer.current !== null) clearTimeout(timer.current)
    timer.current = null
  }
  useEffect(() => clearPending, [])

  function show() {
    clearPending()
    setOpen(true)
  }

  function close() {
    clearPending()
    setOpen(false)
  }

  function deferClose() {
    clearPending()
    timer.current = setTimeout(() => {
      const active = document.activeElement
      if (card.current?.contains(active) || button.current?.matches(':focus-visible')) return
      setOpen(false)
    }, 160)
  }

  function returnFocus() {
    close()
    if (!card.current?.contains(document.activeElement)) return
    skipFocus.current = true
    button.current?.focus()
    skipFocus.current = false
  }

  return <Popover.Root open={open} onOpenChange={value => { if (!value) close() }}>
    <Popover.Anchor asChild>
      <button type="button" ref={button} className="cx-anchored-trigger" aria-haspopup="dialog"
        aria-expanded={open} aria-controls={open ? id : undefined}
        onPointerEnter={event => {
          if (event.pointerType !== 'mouse') return
          clearPending()
          timer.current = setTimeout(() => setOpen(true), Math.max(0, openDelay))
        }}
        onPointerLeave={event => { if (event.pointerType === 'mouse') deferClose() }}
        onFocus={event => { if (!skipFocus.current && event.currentTarget.matches(':focus-visible')) show() }}
        onBlur={event => { if (!card.current?.contains(event.relatedTarget) && !event.currentTarget.matches(':hover')) deferClose() }}
        onClick={() => {
          if (card.current) card.current.focus()
          else {
            enterCard.current = true
            show()
          }
        }}
        onKeyDown={event => {
          if (open && event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            close()
          }
        }}>
        {trigger}
      </button>
    </Popover.Anchor>
    <PopupSurface ref={card} id={id} aria-label={label} container={popupContainer(button.current)}
      className="cx-hover-card" align="start" tabIndex={-1}
      onOpenAutoFocus={event => {
        event.preventDefault()
        if (enterCard.current) card.current?.focus()
        enterCard.current = false
      }} onCloseAutoFocus={event => event.preventDefault()}
      onEscapeKeyDown={event => { event.preventDefault(); returnFocus() }}
      onPointerEnter={clearPending} onPointerLeave={deferClose}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget) && event.relatedTarget !== button.current) deferClose() }}
      onInteractOutside={event => { if (event.target instanceof Node && button.current?.contains(event.target)) event.preventDefault() }}>
      {children}
    </PopupSurface>
  </Popover.Root>
}

export type OverflowItem = { id: string; label: string; href?: string }
export type OverflowListProps = {
  label: string
  items: readonly OverflowItem[]
  className?: string
  onSelect?: (id: string) => void
}

export function OverflowList({ label, items, className, onSelect }: OverflowListProps) {
  const translate = useSteadyText()
  const root = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLUListElement>(null)
  const more = useRef<HTMLButtonElement>(null)
  const [visible, setVisible] = useState(items.length)
  const [open, setOpen] = useState(false)
  const hidden = items.slice(visible)

  useEffect(() => {
    const container = root.current
    const row = track.current
    const button = more.current
    if (!container || !row || !button) return
    function measure() {
      if (!container || !row || !button) return
      const available = container.clientWidth
      const gap = parseFloat(getComputedStyle(row).columnGap) || 0
      if (row.getBoundingClientRect().width <= available + 0.5) {
        setVisible(items.length)
        setOpen(false)
        return
      }
      let used = button.getBoundingClientRect().width
      let count = 0
      for (const child of row.children) {
        used += child.getBoundingClientRect().width + gap
        if (used > available + 0.5) break
        count++
      }
      setVisible(count)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    observer.observe(row)
    observer.observe(button)
    return () => observer.disconnect()
  }, [items.length])

  function itemContent(item: OverflowItem) {
    if (item.href) return <a href={item.href} onClick={() => setOpen(false)}>{item.label}</a>
    if (onSelect) return <button type="button" onClick={() => { onSelect(item.id); setOpen(false) }}>{item.label}</button>
    return <span>{item.label}</span>
  }

  return <div ref={root} className={['cx-overflow-list', className].filter(Boolean).join(' ')} data-overflow={!!hidden.length || undefined}>
    <div className="cx-overflow-viewport">
      <ul ref={track} className="cx-overflow-track" role="list" aria-label={label}>
        {items.map((item, index) => <li key={item.id} inert={index >= visible} data-hidden={index >= visible || undefined}>
          {itemContent(item)}
        </li>)}
      </ul>
    </div>
    <Popover.Root open={!!hidden.length && open} onOpenChange={setOpen}>
      <Popover.Trigger ref={more} type="button" className="cx-anchored-trigger cx-overflow-more"
        style={{ inlineSize: `calc(${String(items.length).length + 1}ch + 22px)` }}
        tabIndex={hidden.length ? 0 : -1} aria-hidden={!hidden.length || undefined} aria-label={translate("{length} more items", "还有 {length} 项", { length: hidden.length })}>
        +{hidden.length || items.length}
      </Popover.Trigger>
      <PopupSurface aria-label={label + translate(' · More items', '的其余项目')} align="end" container={popupContainer(more.current)}>
        <ul className="cx-overflow-rest" role="list">{hidden.map(item => <li key={item.id}>{itemContent(item)}</li>)}</ul>
      </PopupSurface>
    </Popover.Root>
  </div>
}

export type ComboboxPopoverProps = {
  label: string
  options: readonly Choice[]
  value?: string | null
  defaultValue?: string | null
  onChange?: (value: string) => void
  trigger?: ReactNode
  placeholder?: string
  searchLabel?: string
  disabled?: boolean
}

export function ComboboxPopover(inputProps: ComboboxPopoverProps) {
  const translate = useSteadyText()
  const {
  label, options, value, defaultValue = null, onChange, trigger, placeholder = translate('Select an option', '选择选项'),
  searchLabel = translate('Search options', '搜索选项'), disabled,
} = inputProps
  const [local, setLocal] = useState(defaultValue)
  const [open, setOpen] = useState(false)
  const composing = useRef(false)
  const button = useRef<HTMLButtonElement>(null)
  const current = value === undefined ? local : value
  const chosen = options.find(item => item.value === current)
  const disabledKeys = useMemo(() => options.filter(item => item.disabled).map(item => item.value), [options])

  function choose(key: string) {
    const option = options.find(item => item.value === key)
    if (!option || option.disabled) return
    if (value === undefined) setLocal(key)
    if (key !== current) onChange?.(key)
    setOpen(false)
  }

  return <Popover.Root open={open && !disabled} onOpenChange={setOpen}>
    <Popover.Trigger ref={button} type="button" className="cx-anchored-trigger" aria-label={label} disabled={disabled}>
      {trigger ?? chosen?.label ?? placeholder}<ChevronDown size={14} aria-hidden="true" />
    </Popover.Trigger>
    <PopupSurface aria-label={label} className="cx-combobox-popup" align="start" container={popupContainer(button.current)}
      onEscapeKeyDown={event => { if (composing.current || event.isComposing) event.preventDefault() }}
      onCloseAutoFocus={() => { composing.current = false }}>
      <Autocomplete filter={(text, query) => text.toLowerCase().includes(query.trim().toLowerCase())}>
        <SearchField aria-label={searchLabel} className="cx-combobox-popup-search">
          <Input placeholder={searchLabel}
            onCompositionStart={() => { composing.current = true }}
            onCompositionEnd={() => { composing.current = false }}
            onBlur={() => { composing.current = false }}
            onKeyDownCapture={event => {
              if ((composing.current || event.nativeEvent.isComposing || event.keyCode === 229) &&
                ['Enter', 'Escape', 'ArrowDown', 'ArrowUp'].includes(event.key)) event.stopPropagation()
            }} />
        </SearchField>
        <ListBox aria-label={translate('Suggestions', "候选选项")} items={options} disabledKeys={disabledKeys} className="cx-combobox-popup-options"
          onAction={key => choose(String(key))} renderEmptyState={() => <span role="status">{translate('No matches', '无匹配选项')}</span>}>
          {item => <ListBoxItem id={item.value} textValue={item.label} aria-current={item.value === current || undefined}
            className="cx-combobox-popup-option">
            {item.label}{item.value === current && <Check size={14} aria-hidden="true" />}
          </ListBoxItem>}
        </ListBox>
      </Autocomplete>
    </PopupSurface>
  </Popover.Root>
}

export { HoverCard as SteadyHoverCard, OverflowList as SteadyOverflowList, ComboboxPopover as SteadyComboboxPopover }
