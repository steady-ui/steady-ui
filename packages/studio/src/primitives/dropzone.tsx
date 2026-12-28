import { useSteadyConfig } from '../tokens/provider'
import { useId, useRef, useState } from 'react'
import { PrimitiveIcon } from '../tokens/primitive-icons'
import { SteadySpinner } from './feedback'
import { FileButton } from './file-selection'
import './dropzone.css'

export type DropzoneError = {
  code: 'file-invalid-type' | 'file-too-large' | 'too-many-files'
  message: string
}

export type DropzoneRejection = { file: File; errors: DropzoneError[] }

export type DropzoneProps = {
  onDrop: (files: File[]) => void
  onReject?: (rejections: DropzoneRejection[]) => void
  /** Native file-picker accept tokens such as '.csv', 'application/json', or 'image/*'. */
  accept?: string | string[]
  /** Maximum size of each file in bytes. */
  maxSize?: number
  multiple?: boolean
  disabled?: boolean
  loading?: boolean
  title?: string
  description?: string
  className?: string
}

function matchesType(type: string, token: string) {
  return token.endsWith('/*') ? type.startsWith(token.slice(0, -1)) : type === token
}

export function Dropzone({
  onDrop, onReject, accept, maxSize, multiple = false, disabled = false, loading = false,
  title, description, className,
}: DropzoneProps) {
  const { messages: t, locale } = useSteadyConfig()
  const reasons = { 'file-invalid-type': t.unsupportedType, 'file-too-large': t.oversizedFile, 'too-many-files': t.tooManyFiles }
  const rejection = (code: DropzoneError['code']) => ({ code, message: reasons[code] })
  const uid = useId()
  const dragDepth = useRef(0)
  const [drag, setDrag] = useState<'active' | 'reject' | null>(null)
  const [codes, setCodes] = useState<DropzoneError['code'][]>([])
  const notice = codes.map(code => reasons[code]).join(locale.startsWith('en') ? '. ' : '。')
  const blocked = disabled || loading
  const tokens = (Array.isArray(accept) ? accept.join(',') : accept ?? '').toLowerCase().split(',')
    .map(token => token.trim()).filter(Boolean)

  function receive(files: File[]) {
    if (blocked || files.length === 0) return
    const accepted: File[] = []
    const rejections: DropzoneRejection[] = []
    for (const file of files) {
      const errors: DropzoneError[] = []
      if (!multiple && files.length > 1) errors.push(rejection('too-many-files'))
      if (tokens.length && !tokens.some(token => token.startsWith('.')
        ? file.name.toLowerCase().endsWith(token)
        : matchesType(file.type.toLowerCase(), token))) errors.push(rejection('file-invalid-type'))
      if (maxSize !== undefined && file.size > maxSize) errors.push(rejection('file-too-large'))
      if (errors.length) rejections.push({ file, errors })
      else accepted.push(file)
    }
    setCodes([...new Set(rejections.flatMap(({ errors }) => errors.map(error => error.code)))])
    if (rejections.length) onReject?.(rejections)
    if (accepted.length) onDrop(accepted)
  }

  function preview(transfer: DataTransfer) {
    const items = Array.from(transfer.items).filter(item => item.kind === 'file')
    if (!multiple && items.length > 1) return 'reject'
    const canMatchExtension = tokens.some(token => token.startsWith('.'))
    return !canMatchExtension && tokens.length && items.some(item => item.type &&
      !tokens.some(token => matchesType(item.type.toLowerCase(), token))) ? 'reject' : 'active'
  }

  function clearDrag() {
    dragDepth.current = 0
    setDrag(null)
  }

  const selection = multiple
    ? { multiple: true as const, onChange: receive }
    : { onChange: (file: File | null) => { if (file) receive([file]) } }

  return <div className={['cx-dropzone', className].filter(Boolean).join(' ')}
    data-state={blocked ? undefined : drag ?? (notice ? 'reject' : undefined)}
    onDragEnter={event => {
      if (!event.dataTransfer.types.includes('Files')) return
      event.preventDefault()
      if (blocked) return
      if (dragDepth.current++ === 0) {
        setCodes([])
        setDrag(preview(event.dataTransfer))
      }
    }}
    onDragOver={event => {
      if (!event.dataTransfer.types.includes('Files')) return
      event.preventDefault()
      event.dataTransfer.dropEffect = blocked ? 'none' : 'copy'
    }}
    onDragLeave={() => {
      if (dragDepth.current > 0 && --dragDepth.current === 0) clearDrag()
    }}
    onDrop={event => {
      if (!event.dataTransfer.types.includes('Files')) return
      event.preventDefault()
      clearDrag()
      receive(Array.from(event.dataTransfer.files))
    }}>
    <FileButton {...selection} accept={tokens.join(',') || undefined} disabled={blocked}>
      {trigger => <button {...trigger} className="cx-dropzone-trigger" aria-busy={loading || undefined}
        aria-labelledby={uid + '-title'} aria-describedby={description ? uid + '-description' : undefined}>
        <span className="cx-dropzone-icon" aria-hidden="true">
          {loading ? <SteadySpinner size={20} /> : <PrimitiveIcon name="upload" size={20} />}
        </span>
        <span className="cx-dropzone-title" id={uid + '-title'}>{title ?? t.dropFiles}</span>
        {description && <span className="cx-dropzone-description" id={uid + '-description'}>{description}</span>}
      </button>}
    </FileButton>
    <div className="cx-dropzone-notice" role="status">{notice}</div>
  </div>
}

export { Dropzone as SteadyDropzone, type DropzoneProps as SteadyDropzoneProps,
  type DropzoneRejection as SteadyDropzoneRejection, type DropzoneError as SteadyDropzoneError }
