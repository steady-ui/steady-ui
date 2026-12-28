import { useSteadyConfig } from '../tokens/provider'
import { useId, useRef, type ComponentProps } from 'react'
import { SteadyInput } from './forms'

export type NumberInputProps = Omit<ComponentProps<typeof SteadyInput>,
  'type' | 'value' | 'defaultValue' | 'onChange' | 'min' | 'max' | 'step'> & {
  value?: number | null
  defaultValue?: number | null
  min?: number
  max?: number
  step?: number | 'any'
  controls?: boolean
  onChange?: (value: number | null) => void
}

function roundStep(value: number, delta: number) {
  const text = String(delta)
  const decimals = text.includes('.') ? text.split('.')[1].length : 0
  return Number(value.toFixed(Math.min(10, decimals)))
}

/** Empty fields report null. The browser retains intermediate edits and validates bounds on submit. */
export function NumberInput({ value, defaultValue, step = 'any', controls, min, max, label, help, error, id: inputId, disabled, readOnly, className, onChange, ...props }: NumberInputProps) {
  const { messages: t } = useSteadyConfig()
  const uid = useId()
  const id = inputId ?? uid
  const inputRef = useRef<HTMLInputElement>(null)
  const showControls = controls ?? label != null

  function nudge(direction: -1 | 1) {
    if (disabled || readOnly) return
    const delta = typeof step === 'number' && Number.isFinite(step) && step > 0 ? step : 1
    const raw = value !== undefined ? value : inputRef.current?.valueAsNumber
    const base = typeof raw === 'number' && Number.isFinite(raw) ? raw : (min ?? 0)
    let next = roundStep(base + direction * delta, delta)
    if (typeof min === 'number') next = Math.max(min, next)
    if (typeof max === 'number') next = Math.min(max, next)
    if (value === undefined && inputRef.current) inputRef.current.value = String(next)
    onChange?.(next)
  }

  const inputNode = <SteadyInput {...props} ref={inputRef} id={id} type="number" step={step} min={min} max={max}
    disabled={disabled} readOnly={readOnly}
    className={[className, 'cx-number-input'].filter(Boolean).join(' ')}
    label={showControls ? undefined : label} help={showControls ? undefined : help} error={showControls ? undefined : error}
    aria-invalid={error ? true : props['aria-invalid']}
    aria-describedby={[props['aria-describedby'], showControls && (error || help) ? `${id}-hint` : ''].filter(Boolean).join(' ') || undefined}
    value={value === undefined ? undefined : value ?? ''}
    defaultValue={value === undefined ? defaultValue ?? undefined : undefined}
    onChange={event => {
      const number = event.currentTarget.valueAsNumber
      onChange?.(Number.isFinite(number) ? number : null)
    }} />

  if (!showControls) return inputNode

  const current = value !== undefined ? value : undefined
  const atMin = typeof min === 'number' && typeof current === 'number' && current <= min
  const atMax = typeof max === 'number' && typeof current === 'number' && current >= max

  return <div className="cx-field cx-number-field">
    {label != null && <label htmlFor={id}>{label}</label>}
    <div className="cx-number-control" data-disabled={disabled || undefined}>
      {inputNode}
      <div className="cx-number-steppers" aria-hidden={disabled || readOnly || undefined}>
        <button type="button" tabIndex={-1} aria-label={t.decrease} disabled={disabled || readOnly || atMin} onClick={() => nudge(-1)}>−</button>
        <button type="button" tabIndex={-1} aria-label={t.increase} disabled={disabled || readOnly || atMax} onClick={() => nudge(1)}>+</button>
      </div>
    </div>
    {(error || help) && <small id={`${id}-hint`} data-error={!!error || undefined}>{error || help}</small>}
  </div>
}

export { NumberInput as SteadyNumberInput }
