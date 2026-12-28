import { useSteadyConfig } from '../tokens/provider'
import { useSteadyText } from '../tokens/locale'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { PrimitiveIcon } from '../tokens/primitive-icons'
import { useSteadyPortalTheme } from '../tokens/theme'
import type { SteadyTone } from './feedback'
import './toaster.css'

export type SteadyNotificationTone = Exclude<SteadyTone, 'neutral'>
export type SteadyNotificationOptions = {
  description?: string
  duration?: number
  action?: { label: string; onClick: () => void }
}
export type SteadyNotification = SteadyNotificationOptions & {
  title: string
  tone?: SteadyNotificationTone
}
export type SteadyNotificationId = number
export type SteadyToasterProps = {
  position?: 'bottom-right' | 'top-right' | 'bottom-center' | 'top-center'
  limit?: number
  embedded?: boolean
}

type QueuedNotification = SteadyNotification & { id: SteadyNotificationId }
const empty: readonly QueuedNotification[] = []
let queue = empty
let nextId = 0
const listeners = new Set<() => void>()

function setQueue(items: readonly QueuedNotification[]) {
  queue = items
  listeners.forEach(listener => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

function show(item: SteadyNotification): SteadyNotificationId {
  const id = ++nextId
  setQueue([...queue, { ...item, id }])
  return id
}

export const steadyNotify = {
  show,
  success: (title: string, options?: SteadyNotificationOptions) => show({ ...options, title, tone: 'success' }),
  error: (title: string, options?: SteadyNotificationOptions) => show({ ...options, title, tone: 'danger' }),
  warning: (title: string, options?: SteadyNotificationOptions) => show({ ...options, title, tone: 'warning' }),
  info: (title: string, options?: SteadyNotificationOptions) => show({ ...options, title, tone: 'info' }),
  dismiss(id: SteadyNotificationId) {
    const remaining = queue.filter(item => item.id !== id)
    if (remaining.length !== queue.length) setQueue(remaining)
  },
  clear() {
    if (queue.length) setQueue(empty)
  },
}

const icons = {
  info: 'info', success: 'check', warning: 'alertTriangle', danger: 'circleAlert',
} as const satisfies Record<SteadyNotificationTone, string>

function NotificationCard({ item }: { item: QueuedNotification }) {
  const translate = useSteadyText()
  const { id, title, description, tone = 'info', action } = item
  const duration = item.duration != null && Number.isFinite(item.duration) && item.duration >= 0
    ? Math.min(item.duration, 2_147_483_647) : 4000
  const remaining = useRef(duration)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  useEffect(() => {
    if (!duration || hovered || focused) return
    const started = performance.now()
    const timer = window.setTimeout(() => steadyNotify.dismiss(id), remaining.current)
    return () => {
      window.clearTimeout(timer)
      remaining.current = Math.max(0, remaining.current - (performance.now() - started))
    }
  }, [duration, focused, hovered, id])
  return <div className="cx-notification-card" data-notification-tone={tone}
    onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
    onFocus={() => setFocused(true)} onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
    }}>
    <span className="cx-notification-icon"><PrimitiveIcon name={icons[tone]} size={14} /></span>
    <div className="cx-notification-copy">
      <strong>{title}</strong>
      {description && <p>{description}</p>}
      {action && <button type="button" className="cx-notification-action" onClick={action.onClick}>{action.label}</button>}
    </div>
    <button type="button" className="cx-notification-close" aria-label={translate("Dismiss notification: {title}", "关闭通知：{title}", { title })} onClick={() => steadyNotify.dismiss(id)}>
      <PrimitiveIcon name="closeBold" size={13} />
    </button>
  </div>
}

export function SteadyToaster({ position = 'bottom-right', limit = 4, embedded = false }: SteadyToasterProps) {
  const items = useSyncExternalStore(subscribe, () => queue, () => empty)
  const theme = useSteadyPortalTheme()
  const { portalContainer } = useSteadyConfig()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const visible = items.slice(0, Number.isFinite(limit) ? Math.max(0, Math.floor(limit)) : 4)
  const content = <div {...(!embedded ? theme : undefined)}
    className={embedded ? 'cx-toaster' : theme.className + ' cx-toaster'}
    data-position={position} data-embedded={embedded || undefined}
    aria-live="polite" aria-relevant="additions">
    {visible.map(item => <NotificationCard item={item} key={item.id} />)}
  </div>
  return embedded ? content : mounted ? createPortal(content, portalContainer ?? document.body) : null
}
