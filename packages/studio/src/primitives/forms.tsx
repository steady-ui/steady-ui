import { useSteadyConfig } from '../tokens/provider'
import { useId, useRef } from 'react'
import * as CheckboxPrimitive from '@radix-ui/react-checkbox'
import * as RadioPrimitive from '@radix-ui/react-radio-group'
import type { ReactNode } from 'react'
import {CloseGlyph,SearchGlyph} from '../tokens/primitive-icons'
import {SourceRange} from './range'
import {SourceInput} from './input'
import type {SourceInputProps} from './input'
export type {SteadyInputVariant} from './input'
import {SourceTextarea} from './textarea'
import type {SourceTextareaProps} from './textarea'
export type {SteadyTextareaVariant} from './textarea'
import {SteadyButton,SteadyIconButton,SourceLinkButton} from './button'
import type {SourceLinkButtonProps} from './button'
export type {SteadyButtonColor,SteadyButtonSize,SteadyButtonRadius} from './button'
export type {SourceLinkButtonProps as SteadyLinkButtonProps} from './button'
import {MenuRoot,MenuTrigger,MenuContent,MenuChevron,MenuRadioGroup,MenuRadioItem} from './menu-primitives'
export {SteadyCalendar} from './calendar'
export type {SteadyCalendarProps} from './calendar'
import '../tokens/tokens.css'
import './controls.css'
import './forms.css'

export { SteadyButton, SteadyIconButton } from './button'

export function SteadyLinkButton(props:SourceLinkButtonProps){return <SourceLinkButton {...props}/>}

type FieldProps = { label?: string; help?: string; error?: string }
function Field({ label, help, error, id, children }: FieldProps & { id: string; children: ReactNode }) {
  if(label==null&&!help&&!error)return <>{children}</>
  return <div className="cx-field">{label!=null&&<label htmlFor={id}>{label}</label>}{children}
    {(error || help) && <small id={`${id}-hint`} data-error={!!error || undefined}>{error || help}</small>}</div>
}

export function SteadyInput({ label, help, error, variant = 'default', id: inputId, ...props }: FieldProps & SourceInputProps) {
  const uid = useId()
  const id = inputId ?? uid
  return <Field label={label} help={help} error={error} id={id}>
    <SourceInput {...props} variant={variant} id={id} aria-invalid={error ? true : props['aria-invalid']}
      aria-describedby={[props['aria-describedby'], error || help ? `${id}-hint` : ''].filter(Boolean).join(' ') || undefined} />
  </Field>
}

export type SteadyTextareaProps = FieldProps & SourceTextareaProps

export function SteadyTextarea({ label, help, error, id: inputId, ...props }: SteadyTextareaProps) {
  const uid = useId()
  const id = inputId ?? uid
  return <Field label={label} help={help} error={error} id={id}>
    <SourceTextarea {...props} id={id} aria-invalid={error ? true : props['aria-invalid']}
      aria-describedby={[props['aria-describedby'], error || help ? `${id}-hint` : ''].filter(Boolean).join(' ') || undefined} />
  </Field>
}

export function SteadySearchField({ label, value, onChange, placeholder }: { label?: string; value: string; onChange: (value: string) => void; placeholder?: string }) {
  const { messages } = useSteadyConfig()
  const input = useRef<HTMLInputElement>(null)
  return <div className="cx-search"><SearchGlyph/><input ref={input} aria-label={label ?? messages.search} value={value} placeholder={placeholder ?? messages.searchPlaceholder}
    onChange={(event) => onChange(event.currentTarget.value)} />
    <SteadyIconButton hidden={!value} label={messages.clear} icon={<CloseGlyph/>} onClick={() => { onChange(''); input.current?.focus() }} />
  </div>
}

type ChoiceControl = {
  id?: string
  name?: string
  form?: string
  ref?: import('react').Ref<HTMLButtonElement>
  onBlur?: () => void
  'aria-invalid'?: boolean
  'aria-describedby'?: string
  'aria-required'?: boolean
}
export function SteadyCheckbox({ label, checked, onChange, disabled, hideLabel = false, id: customId, ...control }: ChoiceControl & {
  value?: string; required?: boolean
  label: string; checked: boolean | 'mixed'; onChange: (checked: boolean) => void; disabled?: boolean; hideLabel?: boolean
}) {
  const generated = useId()
  const id = customId ?? generated
  return <div className="cx-choice" data-disabled={disabled ? '' : undefined} data-has-label={label && !hideLabel ? '' : undefined}
    data-hide-label={hideLabel || undefined} data-orientation="left">
    <CheckboxPrimitive.Root {...control} id={id} className="cx-check-shape" checked={checked === 'mixed' ? 'indeterminate' : checked} disabled={disabled}
      onCheckedChange={next => onChange(next === true)}><CheckboxPrimitive.Indicator className="cx-check-mark" /></CheckboxPrimitive.Root>
    {label && <label htmlFor={id} className="cx-checkbox-label" onMouseDown={event => { if (!event.defaultPrevented && event.detail > 1) event.preventDefault() }}>{label}</label>}
  </div>
}

export type Choice = { value: string; label: string; disabled?: boolean }
export function SteadyRadioGroup({ label, options, value, name, required, onChange, direction = 'column', variant = 'default', disabled = false }: { name?: string; required?: boolean; label: string; options: readonly Choice[]; value: string; onChange: (value: string) => void; direction?: 'row' | 'column'; variant?: 'default' | 'list'; disabled?: boolean }) {
  const id = useId()
  return <fieldset className="cx-radio-field"><legend id={id}>{label}</legend>
    <RadioPrimitive.Root name={name} required={required} className="cx-radio" aria-labelledby={id} value={value} onValueChange={onChange} disabled={disabled}
      orientation={variant === 'list' ? 'vertical' : undefined} data-direction={direction} data-variant={variant}>
      {options.map((option, index) => <div className="cx-radio-option" data-variant={variant} key={option.value}>
        <label htmlFor={`${id}-${index}`} className="cx-radio-label" data-disabled={disabled || option.disabled ? '' : undefined} data-variant={variant}
          onMouseDown={event => { if (!event.defaultPrevented && event.detail > 1) event.preventDefault() }}>
          <div className="cx-radio-indicator-wrapper"><RadioPrimitive.Item id={`${id}-${index}`} value={option.value} className="cx-radio-shape" disabled={option.disabled}>
            <RadioPrimitive.Indicator className="cx-radio-indicator" />
          </RadioPrimitive.Item></div>{option.label}
        </label>
      </div>)}
    </RadioPrimitive.Root>
  </fieldset>
}

export function SteadyOptionMenu({ label, options, value, onChange, variant = 'field', showLabel = false,disabled=false, name, form, ...control }: ChoiceControl & {
  label: string; options: readonly Choice[]; value: string; onChange: (value: string) => void; variant?: 'field' | 'composer'; showLabel?: boolean;disabled?:boolean
}) {
  const { messages } = useSteadyConfig()
  const labelId = useId()
  const valueId = useId()
  const selected = options.find((option) => option.value === value)
  return <div className="cx-option-select" data-variant={variant}>
    {name && <input type="hidden" name={name} form={form} value={value} disabled={disabled} />}
    <span id={labelId} className={showLabel ? 'cx-option-label' : 'cx-option-label-hidden'}>{label}</span>
    <MenuRoot disabled={disabled}><MenuTrigger disabled={disabled}><SteadyButton {...control} disabled={disabled} className="cx-option-trigger" data-size={variant==='composer'?'composerAuxiliary':'toolbar'} tone={variant==='composer'?'ghost':'outline'} aria-labelledby={`${labelId} ${valueId}`}>
      <span id={valueId} className="cx-option-trigger-copy">{selected?.label??messages.choose}</span><MenuChevron/>
    </SteadyButton></MenuTrigger><MenuContent side={variant==='composer'?'top':'bottom'} align="end" className="cx-option-popover">
      <MenuRadioGroup value={value} onValueChange={onChange}>{options.map(option=><MenuRadioItem value={option.value} disabled={option.disabled} key={option.value}>{option.label}</MenuRadioItem>)}</MenuRadioGroup>
    </MenuContent></MenuRoot>
  </div>
}

export function SteadySelect(props: ChoiceControl & { label: string; options: readonly Choice[]; value: string; onChange: (value: string) => void;disabled?:boolean }) {
  return <SteadyOptionMenu {...props} showLabel />
}

export function SteadySlider({ label, value, min = 11, max = 20, onChange, unit = '' }: {
  label: string; value: number; min?: number; max?: number; onChange: (value: number) => void; unit?: string
}) {
  const id = useId()
  return <div className="cx-slider"><label htmlFor={id}>{label}</label><output htmlFor={id}>{value}{unit}</output>
    <SourceRange id={id} min={min} max={max} value={value} onChange={(event) => onChange(event.currentTarget.valueAsNumber)} />
  </div>
}

