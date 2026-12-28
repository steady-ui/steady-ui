import { useSteadyConfig } from '../tokens/provider'
import { useId, useLayoutEffect, useRef, useState, type ComponentProps } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { SteadyInput } from './forms'
import './password-input.css'

export type PasswordInputProps = Omit<ComponentProps<typeof SteadyInput>, 'type' | 'trailingControl' | 'trailingInlineControl'> & {
  visible?: boolean
  defaultVisible?: boolean
  onVisibilityChange?: (visible: boolean) => void
  showLabel?: string
  hideLabel?: string
}

export function PasswordInput({
  visible, defaultVisible = false, onVisibilityChange, disabled, id,
  showLabel, hideLabel, ...props
}: PasswordInputProps) {
  const { messages: t } = useSteadyConfig()
  const uid = useId()
  const inputId = id ?? uid
  const [local, setLocal] = useState(defaultVisible)
  const shown = visible ?? local
  // Chromium can reset a focused field's selection when its type changes.
  // Keep keyboard focus on the toggle when the user reached it by tabbing.
  const pending = useRef<{ field: HTMLInputElement; start: number; end: number; direction: HTMLInputElement['selectionDirection'] } | null>(null)
  useLayoutEffect(() => {
    const saved = pending.current
    pending.current = null
    if (saved && saved.field === saved.field.ownerDocument.activeElement) {
      // Blink resets the selection when laying out the replacement text field.
      // Flush that layout before restoring, so the next click cannot race a timer.
      saved.field.getBoundingClientRect()
      saved.field.setSelectionRange(saved.start, saved.end, saved.direction ?? 'none')
    }
  }, [shown])
  return <SteadyInput {...props} id={inputId} disabled={disabled} type={shown ? 'text' : 'password'}
    trailingInlineControl={<button type="button" className="cx-password-toggle" aria-label={shown ? hideLabel ?? t.hidePassword : showLabel ?? t.showPassword}
      aria-controls={inputId} disabled={disabled} onMouseDown={event => event.preventDefault()}
      onClick={event => {
        const field = event.currentTarget.ownerDocument.activeElement
        if (field instanceof HTMLInputElement && field.id === inputId) {
          pending.current = { field, start: field.selectionStart ?? 0, end: field.selectionEnd ?? 0, direction: field.selectionDirection }
        } else pending.current = null
        const next = !shown
        if (visible === undefined) setLocal(next)
        onVisibilityChange?.(next)
      }}>
      {shown ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
    </button>} />
}

export { PasswordInput as SteadyPasswordInput }
