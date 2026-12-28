import { message } from '../tokens/control-messages'
import { useSteadyConfig } from '../tokens/provider'
import { File, RotateCcw, X } from 'lucide-react'
import { SteadyIconButton } from './button'
import { SteadyProgress } from './progress'
import './attachments.css'

export type AttachmentStatus = 'uploading' | 'ready' | 'error'

export type AttachmentItem = {
  id: string
  name: string
  previewUrl?: string
  type?: string
  size?: number
  status?: AttachmentStatus
  /** Percent from 0 to 100. Omit when the transfer size is unknown. */
  progress?: number
  error?: string
}

export type FileUploadListProps = {
  items: readonly AttachmentItem[]
  onRetry?: (item: AttachmentItem, index: number) => void
  onRemove?: (item: AttachmentItem, index: number) => void
  label?: string
}

const sizeUnits = ['B', 'KB', 'MB', 'GB', 'TB']

function formatSize(bytes: number, locale: string) {
  let unit = 0
  while (bytes >= 1024 && unit < sizeUnits.length - 1) {
    bytes /= 1024
    unit++
  }
  return bytes.toLocaleString(locale, { maximumFractionDigits: 1 }) + ' ' + sizeUnits[unit]
}

export function AttachmentRow({ item, onRetry, onRemove }: {
  item: AttachmentItem
  onRetry?: () => void
  onRemove?: () => void
}) {
  const { messages: t, locale } = useSteadyConfig()
  const { name, previewUrl, type, size, status = 'ready', progress, error } = item
  return <li className="cx-attachment-item" data-status={status}>
    <div className="cx-attachment-preview">
      {previewUrl && (!type || type.startsWith('image/')) ? <img src={previewUrl} alt="" /> : <File aria-hidden />}
    </div>
    <div className="cx-attachment-body">
      <span className="cx-attachment-name" title={name}>{name}</span>
      {size !== undefined && Number.isFinite(size) && size >= 0 && <span className="cx-attachment-size">{formatSize(size, locale)}</span>}
      {status === 'uploading' && <SteadyProgress hideLabel label={message(t.uploadFile, { name })} value={progress} />}
      {status === 'error' && <span role="status" className="cx-attachment-error">{error || t.uploadFailed}</span>}
    </div>
    {(onRetry && status === 'error' || onRemove) && <div className="cx-attachment-actions">
      {onRetry && status === 'error' && <SteadyIconButton label={message(t.retryUpload, { name })} icon={<RotateCcw aria-hidden />} onClick={onRetry} />}
      {onRemove && <SteadyIconButton label={message(t.removeAttachment, { name })} icon={<X aria-hidden />} onClick={onRemove} />}
    </div>}
  </li>
}

export function FileUploadList({ items, onRetry, onRemove, label }: FileUploadListProps) {
  const { messages: t } = useSteadyConfig()
  if (!items.length) return null
  return <ul className="cx-upload-list" aria-label={label ?? t.fileList}>
    {items.map((item, index) => <AttachmentRow key={item.id} item={item}
      onRetry={onRetry && (() => onRetry(item, index))} onRemove={onRemove && (() => onRemove(item, index))} />)}
  </ul>
}

export { FileUploadList as SteadyFileUploadList }
