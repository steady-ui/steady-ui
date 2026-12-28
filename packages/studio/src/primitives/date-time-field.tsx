import { message } from '../tokens/control-messages'
import { useSteadyConfig } from '../tokens/provider'
import { useId, useRef, useState, type ReactNode, type RefObject } from 'react'
import * as Popover from '@radix-ui/react-popover'
import { PrimitiveIcon } from '../tokens/primitive-icons'
import { useSteadyPortalTheme } from '../tokens/theme'
import './date-time-controls.css'

export type DateTimeFieldProps = {
  label?: string
  hideLabel?: boolean
  description?: ReactNode
  error?: ReactNode
  disabled?: boolean
  clearable?: boolean
}

export type DateTimeValueProps<T> = {
  value?: T
  defaultValue?: T
  onChange?: (value: T) => void
}

export function useDateTimeValue<T>(value: T | undefined, defaultValue: T, onChange?: (next: T) => void) {
  const [local, setLocal] = useState(defaultValue)
  const current = value === undefined ? local : value
  function commit(next: T) {
    if (Object.is(next, current)) return
    if (value === undefined) setLocal(next)
    onChange?.(next)
  }
  return [current, commit] as const
}

type FieldAttributes = { id: string; 'aria-describedby'?: string; 'aria-invalid'?: true }

export function DateTimeField({ label, hideLabel = false, description, error, children }: {
  label: string
  hideLabel?: boolean
  description?: ReactNode
  error?: ReactNode
  children: (attributes: FieldAttributes) => ReactNode
}) {
  const id = useId()
  const describedBy = [description && id + '-description', error && id + '-error'].filter(Boolean).join(' ')
  return <div className="cx-date-time-field" data-hide-label={hideLabel || undefined}>
    <label htmlFor={id} id={id + '-label'} className={hideLabel ? 'cx-visually-hidden' : undefined}>{label}</label>
    {children({ id, 'aria-describedby': describedBy || undefined, 'aria-invalid': error ? true : undefined })}
    {description && <small id={id + '-description'}>{description}</small>}
    <div aria-live="polite">{error && <small id={id + '-error'} data-error>{error}</small>}</div>
  </div>
}

export function DateTimeClear({ label, disabled, onClick }: { label: string; disabled?: boolean; onClick: () => void }) {
  return <button type="button" className="cx-date-time-icon" aria-label={label} disabled={disabled} onClick={onClick}>
    <PrimitiveIcon name="closeBold" size={13} />
  </button>
}

export function DateTimePopover({ open, onOpenChange, label, field, children, returnTo }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  label: string
  field: ReactNode
  children: ReactNode
  returnTo?: RefObject<HTMLElement | null>
}) {
  const anchor = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const dismissedOutside = useRef(false)
  const theme = useSteadyPortalTheme()
  const { portalContainer } = useSteadyConfig()
  const container = anchor.current?.closest<HTMLElement>('dialog, [role="dialog"][aria-modal="true"]') ?? portalContainer
  return <Popover.Root open={open} onOpenChange={onOpenChange}>
    <Popover.Anchor asChild>
      <div className="cx-date-time-control" ref={anchor}>{field}</div>
    </Popover.Anchor>
    <Popover.Portal container={container}>
      <Popover.Content {...theme} ref={panel} aria-label={label}
        className={theme.className + ' cx-date-time-popover'} align="start" sideOffset={5} collisionPadding={8}
        onInteractOutside={event => {
          if (event.target instanceof Node && anchor.current?.contains(event.target)) event.preventDefault()
          else dismissedOutside.current = true
        }}
        onOpenAutoFocus={event => {
          dismissedOutside.current = false
          const focus = panel.current?.querySelector<HTMLElement>('[data-picker-focus]')
          if (focus) {
            event.preventDefault()
            focus.focus({ preventScroll: true })
          }
        }}
        onCloseAutoFocus={event => {
          if (!dismissedOutside.current && returnTo?.current) {
            event.preventDefault()
            returnTo.current.focus({ preventScroll: true })
          }
        }}>
        {children}
      </Popover.Content>
    </Popover.Portal>
  </Popover.Root>
}

export function DateTimePickerField({ label, hideLabel, description, error, disabled, clearable, display, placeholder, onClear,
  icon = 'calendar', children }: DateTimeFieldProps & {
  label: string
  display: string
  placeholder: string
  onClear: () => void
  icon?: 'calendar' | 'calendarClock'
  children: (close: () => void) => ReactNode
}) {
  const { messages: t } = useSteadyConfig()
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  if (disabled && open) setOpen(false)
  function close() { setOpen(false) }
  return <DateTimeField label={label} hideLabel={hideLabel} description={description} error={error}>
    {attributes => <DateTimePopover open={open && !disabled} onOpenChange={setOpen} label={label}
      field={<>
        <Popover.Trigger asChild>
          <button {...attributes} ref={trigger} type="button" className="cx-date-time-trigger" disabled={disabled}
            aria-labelledby={attributes.id + '-label ' + attributes.id + '-value'}>
            <span id={attributes.id + '-value'} data-placeholder={!display || undefined}>{display || placeholder}</span>
            <PrimitiveIcon name={icon} size={16} />
          </button>
        </Popover.Trigger>
        {clearable && display && <DateTimeClear label={message(t.clearField, { name: label })} disabled={disabled} onClick={() => {
          close()
          onClear()
          trigger.current?.focus()
        }} />}
      </>}>
      {open && children(close)}
    </DateTimePopover>}
  </DateTimeField>
}
