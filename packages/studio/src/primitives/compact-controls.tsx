import { useSteadyConfig } from '../tokens/provider'
import { useSteadyText } from '../tokens/locale'
import { useId, useMemo, useRef, type ComponentPropsWithRef, type ReactNode } from 'react'
import { Toolbar as AriaToolbar, type ToolbarProps as AriaToolbarProps } from 'react-aria-components'
import { X } from 'lucide-react'
import './compact-controls.css'

export type NumberFormatterProps = Omit<ComponentPropsWithRef<'span'>, 'children'> & {
  value?: number | bigint | null
  locale?: string | string[]
  options?: Intl.NumberFormatOptions
  fallback?: ReactNode
}

export function NumberFormatter({ value, locale: override, options, fallback = '—', className, ...props }: NumberFormatterProps) {
  const { locale: inherited } = useSteadyConfig()
  const locale = override ?? inherited
  const formatter = useMemo(() => new Intl.NumberFormat(locale, options), [locale, options])
  const valid = typeof value === 'bigint' || (typeof value === 'number' && Number.isFinite(value))
  return <span {...props} className={['cx-number-formatter', className].filter(Boolean).join(' ')}>
    {valid ? formatter.format(value) : fallback}
  </span>
}

export type ChipProps = Omit<ComponentPropsWithRef<'input'>, 'type' | 'children'> & {
  children: ReactNode
  type?: 'checkbox' | 'radio'
}

export function Chip({ children, className, type = 'checkbox', ...props }: ChipProps) {
  return <label className={['cx-chip', className].filter(Boolean).join(' ')}>
    <input {...props} type={type} />
    <span>{children}</span>
  </label>
}

export type ToolbarProps = Omit<AriaToolbarProps, 'className' | 'children'> & {
  label: string
  children: ReactNode
  className?: string
}

export function Toolbar({ label, className, children, ...props }: ToolbarProps) {
  return <AriaToolbar {...props} aria-label={label} className={['cx-toolbar', className].filter(Boolean).join(' ')}>
    {children}
  </AriaToolbar>
}

export type FieldsetProps = ComponentPropsWithRef<'fieldset'> & {
  legend: ReactNode
  description?: ReactNode
}

export function Fieldset({ legend, description, children, className, 'aria-describedby': describedBy, ...props }: FieldsetProps) {
  const descriptionId = useId()
  const descriptions = [describedBy, description != null ? descriptionId : undefined].filter(Boolean).join(' ')
  return <fieldset {...props} className={['cx-fieldset', className].filter(Boolean).join(' ')} aria-describedby={descriptions || undefined}>
    <legend>{legend}</legend>
    {description != null && <p id={descriptionId}>{description}</p>}
    {children}
  </fieldset>
}

export type PillProps = Omit<ComponentPropsWithRef<'span'>, 'onClick'> & {
  onRemove?: () => void
  removeLabel?: string
  disabled?: boolean
}

export function Pill({ children, className, onRemove, disabled, removeLabel, ...props }: PillProps) {
  const translate = useSteadyText()
  const accessibleName = removeLabel ?? (typeof children === 'string' ? translate('Remove ', '移除') + children : translate('Remove tag', '移除标签'))
  return <span {...props} className={['cx-pill', className].filter(Boolean).join(' ')}>
    {children}
    {onRemove && <button type="button" aria-label={accessibleName} onClick={onRemove} disabled={disabled}>
      <X size={12} aria-hidden="true" />
    </button>}
  </span>
}

export type PillsInputItem = { id: string; label: ReactNode; removeLabel?: string }
export type PillsInputProps = Omit<ComponentPropsWithRef<'input'>, 'ref' | 'type' | 'children'> & {
  label: string
  pills?: readonly PillsInputItem[]
  onRemove?: (id: string) => void
}

export function PillsInput({ label, pills = [], onRemove, id, disabled, onKeyDown, className, ...props }: PillsInputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const input = useRef<HTMLInputElement>(null)
  function remove(key: string) {
    onRemove?.(key)
    input.current?.focus()
  }
  return <div className={['cx-pills-input', className].filter(Boolean).join(' ')} data-disabled={disabled || undefined}>
    <label htmlFor={inputId}>{label}</label>
    <div className="cx-pills-input-field">
      {pills.map(pill => <Pill key={pill.id} disabled={disabled}
        onRemove={onRemove ? () => remove(pill.id) : undefined} removeLabel={pill.removeLabel}>
        {pill.label}
      </Pill>)}
      <input {...props} id={inputId} ref={input} type="text" disabled={disabled} onKeyDown={event => {
        onKeyDown?.(event)
        if (event.defaultPrevented || !onRemove || event.nativeEvent.isComposing || event.keyCode === 229) return
        const last = pills.at(-1)
        if (last && event.key === 'Backspace' && event.currentTarget.value === '') {
          event.preventDefault()
          remove(last.id)
        }
      }} />
    </div>
  </div>
}

export {
  NumberFormatter as SteadyNumberFormatter, Chip as SteadyChip, Toolbar as SteadyToolbar,
  Fieldset as SteadyFieldset, Pill as SteadyPill, PillsInput as SteadyPillsInput,
}
