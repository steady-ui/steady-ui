import { useSteadyText } from '../tokens/locale'
import { useState, type ReactNode } from 'react'
import * as Popover from '@radix-ui/react-popover'
import { HexColorPicker } from 'react-colorful'
import { isComposerImeEvent } from '../tokens/keyboard'
import { DateTimeField, DateTimePopover, useDateTimeValue } from './date-time-field'
import './color-input.css'

export type SteadyColorInputProps = {
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  swatches?: readonly string[]
  label?: string
  description?: ReactNode
  error?: ReactNode
  disabled?: boolean
  readOnly?: boolean
}

const palette = ['#334155', '#64748B', '#55769A', '#478079', '#6C8055', '#A67B46', '#A46163', '#81709B']
const validHex = (value: string) => /^#[0-9a-f]{6}$/i.test(value)

export function SteadyColorInput(inputProps: SteadyColorInputProps) {
  const translate = useSteadyText()
  const {
  value, defaultValue = '', onChange, swatches = palette, label = translate('Color', '颜色'),
  description, error, disabled = false, readOnly = false,
} = inputProps
  const [current, commit] = useDateTimeValue(value, defaultValue, onChange)
  const [draft, setDraft] = useState<{ base: string; text: string; showError: boolean } | null>(null)
  const [open, setOpen] = useState(false)
  const locked = disabled || readOnly
  if (draft && (draft.base !== current || locked)) setDraft(null)
  if (locked && open) setOpen(false)
  const text = !locked && draft?.base === current ? draft.text : current
  const color = validHex(current) ? current.toUpperCase() : undefined
  const choices = [...new Set(swatches.filter(validHex).map(swatch => swatch.toUpperCase()))]

  function select(next: string) {
    setDraft(null)
    commit(next.toUpperCase())
  }

  function validateDraft() {
    if (draft && !draft.showError) setDraft({ ...draft, showError: true })
  }

  return <DateTimeField label={label} description={description} error={error ?? (
    draft?.showError ? translate('Use a #RRGGBB color', '请输入 #RRGGBB 格式的颜色') : undefined
  )}>
    {attributes => <DateTimePopover open={open && !locked} onOpenChange={setOpen} label={translate("{label} picker", "{label}选择器", { label })}
      field={<>
        <Popover.Trigger asChild>
          <button type="button" className="cx-date-time-icon cx-color-swatch-trigger" disabled={locked}
            aria-label={translate("Open {label} picker", "打开{label}选择器", { label })}>
            <span className="cx-color-swatch" data-empty={!color || undefined} style={{ backgroundColor: color }} />
          </button>
        </Popover.Trigger>
        <input {...attributes} className="cx-date-time-text cx-color-text" value={text} placeholder="#RRGGBB"
          disabled={disabled} readOnly={readOnly} spellCheck={false} autoComplete="off"
          onBlur={validateDraft}
          onKeyDown={event => {
            if (!draft || isComposerImeEvent(event.nativeEvent)) return
            if (event.key === 'Enter') {
              event.preventDefault()
              validateDraft()
            } else if (event.key === 'Escape' && !open) {
              event.stopPropagation()
              setDraft(null)
            }
          }}
          onChange={event => {
            const next = event.currentTarget.value
            if (next === '' || validHex(next)) select(next)
            else setDraft({ base: current, text: next, showError: false })
          }} />
      </>}>
      <div className="cx-color-picker">
        <HexColorPicker color={color ?? palette[1]} onChange={select} />
        {choices.length > 0 && <div className="cx-color-swatches" role="group" aria-label={translate('Preset colors', "预设颜色")}>
          {choices.map(swatch => <button type="button" key={swatch} className="cx-color-swatch-option"
            aria-label={swatch} aria-pressed={color === swatch} title={swatch} onClick={() => select(swatch)}>
            <span className="cx-color-swatch" style={{ backgroundColor: swatch }} />
          </button>)}
        </div>}
      </div>
    </DateTimePopover>}
  </DateTimeField>
}
