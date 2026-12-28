import { useSteadyText } from '../tokens/locale'
import { useEffect, useId, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode } from 'react'
import { SteadyButton } from './button'
import './forms.css'
import './json-input.css'

export type JsonInputProps = Pick<ComponentProps<'textarea'>,
  'id' | 'name' | 'form' | 'placeholder' | 'required' | 'readOnly' | 'disabled' |
  'aria-label' | 'aria-labelledby' | 'aria-describedby' | 'onBlur'> & {
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  label?: ReactNode
  description?: ReactNode
  validationError?: ReactNode
  formatOnBlur?: boolean
  autosize?: boolean
  minRows?: number
  maxRows?: number
  className?: string
}

function isValidJson(value: string) {
  if (!value.trim()) return true
  try {
    JSON.parse(value)
    return true
  } catch {
    return false
  }
}

// Validation happens first, so formatting can keep number and string tokens verbatim.
function formatJson(value: string) {
  const tokens = value.match(/"(?:[^"\\]|\\.)*"|[{}\[\],:]|[^\s{}\[\],:]+/g) ?? []
  let depth = 0
  const newline = () => '\n' + '  '.repeat(depth)
  return tokens.map((token, i) => {
    if (token === '{' || token === '[') {
      depth++
      return token + (tokens[i + 1] === (token === '{' ? '}' : ']') ? '' : newline())
    }
    if (token === '}' || token === ']') {
      depth--
      return (tokens[i - 1] === (token === '}' ? '{' : '[') ? '' : newline()) + token
    }
    if (token === ',') return ',' + newline()
    if (token === ':') return ': '
    return token
  }).join('')
}

export function JsonInput({
  value, defaultValue = '', onChange, onBlur, label, description, className,
  validationError, formatOnBlur = false, autosize = false,
  minRows = 3, maxRows = 12, disabled, readOnly, id, 'aria-describedby': describedBy, ...props
}: JsonInputProps) {
  const translate = useSteadyText()
  const uid = useId()
  const inputId = id ?? uid
  const descriptionId = uid + '-description'
  const errorId = uid + '-error'
  const input = useRef<HTMLTextAreaElement>(null)
  const [initial] = useState(defaultValue)
  const [local, setLocal] = useState(initial)
  const [showError, setShowError] = useState(() => !isValidJson(value ?? initial))
  const current = value ?? local
  const invalid = showError && !disabled && !isValidJson(current)
  const rows = Number.isFinite(minRows) ? Math.max(1, Math.floor(minRows)) : 3
  const limit = Math.max(rows, Number.isFinite(maxRows) ? Math.floor(maxRows) : 12)
  const descriptions = [describedBy, description != null && descriptionId, invalid && errorId].filter(Boolean).join(' ')

  useEffect(() => {
    if (value !== undefined) return
    const reset = (event: Event) => queueMicrotask(() => {
      if (event.defaultPrevented || !input.current) return
      setLocal(initial)
      setShowError(!isValidJson(initial))
    })
    const owner = input.current?.form
    owner?.addEventListener('reset', reset)
    return () => owner?.removeEventListener('reset', reset)
  }, [value, props.form, initial])

  function change(next: string) {
    if (value === undefined) setLocal(next)
    onChange?.(next)
  }

  function validate(text: string, format: boolean) {
    setShowError(true)
    if (!format || readOnly || disabled || !text.trim() || !isValidJson(text)) return
    const formatted = formatJson(text)
    if (formatted !== text) change(formatted)
  }

  return <div className={['cx-field', 'cx-json-input', className].filter(Boolean).join(' ')}>
    {label != null && <label htmlFor={inputId}>{label}</label>}
    {description != null && <small id={descriptionId}>{description}</small>}
    <div className="cx-json-editor" data-autosize={autosize || undefined} data-invalid={invalid || undefined}
      style={{ '--cx-json-min-rows': rows, '--cx-json-max-rows': limit } as CSSProperties}>
      {autosize && <div className="cx-json-editor-mirror" aria-hidden="true">{current + ' '}</div>}
      <textarea {...props} id={inputId} ref={input} rows={rows} value={current} readOnly={readOnly} disabled={disabled}
        aria-label={props['aria-label'] ?? (label == null && !props['aria-labelledby'] ? 'JSON' : undefined)}
        aria-invalid={invalid || undefined} aria-describedby={descriptions || undefined}
        spellCheck={false} autoComplete="off" autoCapitalize="off"
        onChange={event => change(event.currentTarget.value)}
        onBlur={event => {
          onBlur?.(event)
          if (!event.defaultPrevented) validate(event.currentTarget.value, formatOnBlur)
        }} />
    </div>
    <div className="cx-json-input-footer">
      <SteadyButton size="compact" tone="outline" disabled={disabled || readOnly || !current.trim()}
        onClick={() => validate(current, true)}>{translate('Format', '格式化')}</SteadyButton>
      <div role="status">{invalid && <small id={errorId} data-error="">{validationError ?? translate('Invalid JSON', 'JSON 格式有误')}</small>}</div>
    </div>
  </div>
}

export { JsonInput as SteadyJsonInput, type JsonInputProps as SteadyJsonInputProps }
