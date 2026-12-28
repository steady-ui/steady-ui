import { useSteadyConfig } from '../tokens/provider'
import { useEffect, useId, useMemo, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { Paperclip, X } from 'lucide-react'
import './forms.css'
import './file-selection.css'

type PickerOptions = Pick<ComponentProps<'input'>, 'accept' | 'capture' | 'disabled'>
type SingleSelection = { multiple?: false; onChange?: (file: File | null) => void }
type MultipleSelection = { multiple: true; onChange?: (files: File[]) => void }
type Selection = SingleSelection | MultipleSelection

function notify(selection: Selection, files: File[]) {
  if (selection.multiple) selection.onChange?.(files)
  else selection.onChange?.(files[0] ?? null)
}

export type FileButtonTriggerProps = {
  type: 'button'
  disabled?: boolean
  onClick: () => void
}

export type FileButtonProps = PickerOptions & Selection & {
  children: (props: FileButtonTriggerProps) => ReactNode
}

export function FileButton({ children, accept, capture, disabled, ...selection }: FileButtonProps) {
  const input = useRef<HTMLInputElement>(null)
  return <>
    <input type="file" hidden ref={input} accept={accept} capture={capture} disabled={disabled} multiple={selection.multiple}
      onChange={event => {
        const files = Array.from(event.currentTarget.files ?? [])
        event.currentTarget.value = ''
        if (files.length) notify(selection, files)
      }} />
    {children({ type: 'button', disabled, onClick: () => input.current?.click() })}
  </>
}

type ValueSelection =
  | (SingleSelection & { value?: File | null; defaultValue?: File | null })
  | (MultipleSelection & { value?: readonly File[]; defaultValue?: readonly File[] })

export type FileInputProps = PickerOptions & ValueSelection &
  Pick<ComponentProps<'input'>, 'id' | 'name' | 'form' | 'required' | 'aria-describedby'> & {
    label: string
    help?: string
    error?: string
    placeholder?: string
    clearable?: boolean
    className?: string
  }

const emptyFiles: readonly File[] = []

function toFiles(value: File | readonly File[] | null | undefined): readonly File[] {
  if (value == null) return emptyFiles
  return 'name' in value ? [value] : value
}

function setNativeFiles(input: HTMLInputElement, files: readonly File[]) {
  if (input.files?.length === files.length && files.every((file, i) => input.files?.[i] === file)) return
  if (!files.length) {
    input.value = ''
    return
  }
  const transfer = new DataTransfer()
  for (const file of files) transfer.items.add(file)
  input.files = transfer.files
}

export function FileInput({
  label, id, accept, capture, disabled, name, form, required, help, error, className,
  placeholder, clearable = true, 'aria-describedby': describedBy, ...selection
}: FileInputProps) {
  const { messages: t } = useSteadyConfig()
  const uid = useId()
  const inputId = id ?? uid
  const hintId = uid + '-hint'
  const input = useRef<HTMLInputElement>(null)
  const [initial] = useState(() => toFiles(selection.defaultValue))
  const [local, setLocal] = useState(initial)
  const controlled = selection.value !== undefined
  const external = useMemo(() => toFiles(selection.value), [selection.value])
  const current = controlled ? external : local
  const files = useMemo(() => selection.multiple ? current : current.slice(0, 1), [current, selection.multiple])

  useEffect(() => {
    const node = input.current
    if (!node) return
    setNativeFiles(node, files)
    const owner = node.form
    const reset = (event: Event) => {
      queueMicrotask(() => {
        if (event.defaultPrevented || input.current !== node) return
        const next = controlled ? files : initial
        setNativeFiles(node, selection.multiple ? next : next.slice(0, 1))
        if (!controlled) setLocal(initial)
      })
    }
    owner?.addEventListener('reset', reset)
    return () => owner?.removeEventListener('reset', reset)
  }, [files, controlled, initial, selection.multiple, form])

  function change(next: File[]) {
    if (controlled && input.current) setNativeFiles(input.current, files)
    else setLocal(next)
    notify(selection, next)
  }

  const hint = error || help
  const descriptionIds = [describedBy, hint ? hintId : undefined].filter(Boolean).join(' ')
  const summary = files.map(file => file.name).join('、')
  return <div className={['cx-field', 'cx-file-input', className].filter(Boolean).join(' ')}>
    <label htmlFor={inputId}>{label}</label>
    <div className="cx-file-field" data-invalid={!!error || undefined}>
      <div className="cx-file-picker" title={summary || undefined}>
        <input type="file" id={inputId} ref={input} name={name} form={form} required={required} disabled={disabled}
          accept={accept} capture={capture} multiple={selection.multiple} aria-describedby={descriptionIds || undefined}
          aria-invalid={error ? true : undefined} onChange={event => change(Array.from(event.currentTarget.files ?? []))} />
        <Paperclip size={15} aria-hidden="true" />
        <span aria-hidden="true" data-placeholder={!summary || undefined}>{summary || (placeholder ?? t.chooseFiles)}</span>
      </div>
      {clearable && files.length > 0 && <button type="button" className="cx-file-clear" disabled={disabled} aria-label={t.clearFiles}
        onClick={() => {
          if (input.current && !controlled) input.current.value = ''
          change([])
          input.current?.focus()
        }}><X size={14} aria-hidden="true" /></button>}
    </div>
    {hint && <small id={hintId} data-error={!!error || undefined}>{hint}</small>}
  </div>
}

export { FileButton as SteadyFileButton, FileInput as SteadyFileInput }
