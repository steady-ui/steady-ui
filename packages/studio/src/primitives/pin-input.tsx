import { useSteadyText } from '../tokens/locale'
import { useId, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import './pin-input.css'

export type SteadyPinInputProps = {
  length?: number
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  onComplete?: (value: string) => void
  type?: 'alphanumeric' | 'number'
  mask?: boolean
  oneTimeCode?: boolean
  disabled?: boolean
  error?: ReactNode
  label?: ReactNode
  description?: ReactNode
}

export function SteadyPinInput({
  length = 6, value, defaultValue = '', onChange, onComplete, type = 'alphanumeric',
  mask = false, oneTimeCode = true, disabled = false, error, label, description,
}: SteadyPinInputProps) {
  const translate = useSteadyText()
  const id = useId()
  const refs = useRef<(HTMLInputElement | null)[]>([])
  const count = Number.isFinite(length) ? Math.max(1, Math.floor(length)) : 6
  const allowed = type === 'number' ? /[0-9]/g : /[a-zA-Z0-9]/g
  const clean = (text: string) => text.match(allowed) ?? []
  const controlled = value === undefined ? undefined : clean(value).slice(0, count).join('')
  const [cells, setCells] = useState(() => clean(value ?? defaultValue).slice(0, count))
  // Preserve empty interior cells when a controlled parent echoes the compact code.
  const displayed = controlled !== undefined && controlled !== cells.join('') ? Array.from(controlled) : cells
  if (displayed !== cells) setCells(displayed)

  const visible = Array.from({ length: count }, (_, index) => clean(displayed[index] ?? '')[0] ?? '')
  const invalid = error != null && error !== false
  const hasErrorText = invalid && typeof error !== 'boolean'
  const describedBy = [description != null && `${id}-description`, hasErrorText && `${id}-error`].filter(Boolean).join(' ')

  function commit(next: string[]) {
    const code = next.join('')
    setCells(next)
    if (code === visible.join('')) return
    onChange?.(code)
    if (code.length === count) onComplete?.(code)
  }

  function focus(index: number) {
    refs.current[Math.max(0, Math.min(count - 1, index))]?.focus()
  }

  function insert(index: number, text: string) {
    const characters = clean(text)
    if (!characters.length) return
    const start = characters.length >= count ? 0 : index
    const part = characters.slice(0, count - start)
    const next = [...visible]
    next.splice(start, part.length, ...part)
    commit(next)
    focus(start + part.length)
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>, index: number) {
    if (event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    if (event.key === 'Backspace') {
      event.preventDefault()
      const next = [...visible]
      next[visible[index] ? index : Math.max(index - 1, 0)] = ''
      commit(next)
      focus(index - 1)
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      focus(index + (event.key === 'ArrowLeft' ? -1 : 1))
    }
  }

  return <div className="cx-pin-input">
    {label != null && <label id={`${id}-label`} htmlFor={`${id}-0`}>{label}</label>}
    <div className="cx-pin-input-cells" role="group" aria-labelledby={label != null ? `${id}-label` : undefined}
      aria-label={label == null ? translate('Verification code', '验证码') : undefined}>
      {visible.map((character, index) => <input key={index} id={`${id}-${index}`}
        ref={node => { refs.current[index] = node }}
        type={mask ? 'password' : 'text'} inputMode={type === 'number' ? 'numeric' : 'text'}
        autoComplete={oneTimeCode && index === 0 ? 'one-time-code' : 'off'}
        autoCapitalize="off" spellCheck={false} disabled={disabled} value={character}
        aria-label={translate("Digit {index} of {count}", "第 {index} 位，共 {count} 位", { index: index + 1, count })}
        aria-invalid={invalid || undefined} aria-describedby={index === 0 && describedBy ? describedBy : undefined}
        onFocus={event => event.currentTarget.select()}
        onClick={event => event.currentTarget.select()}
        onKeyDown={event => onKeyDown(event, index)}
        onChange={event => {
          const input = event.currentTarget.value
          if (input) {
            const nativeEvent = event.nativeEvent as InputEvent
            const typed = nativeEvent.inputType === 'insertText' ? nativeEvent.data : null
            insert(index, typed?.length === 1 ? typed : input)
          } else {
            const next = [...visible]
            next[index] = ''
            commit(next)
          }
        }}
        onPaste={event => {
          event.preventDefault()
          insert(index, event.clipboardData.getData('text'))
        }} />)}
    </div>
    {description != null && <small id={`${id}-description`}>{description}</small>}
    {hasErrorText && <small id={`${id}-error`} data-error>{error}</small>}
  </div>
}
