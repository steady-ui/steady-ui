import { useSteadyText } from '../tokens/locale'
import { useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { AlertCircle, AlertTriangle, Bell, CheckCircle2, Info } from 'lucide-react'
import { SteadyAvatar, type SteadyAvatarProps } from '../primitives/avatar'
import { SteadyButton } from '../primitives/button'
import { SteadyEmptyState } from '../primitives/feedback'
import { SteadySegmented } from '../primitives/segmented'
import './notification-center.css'

export type SteadyNotificationCenterStatus = 'neutral' | 'info' | 'success' | 'warning' | 'danger'

export type SteadyNotificationCenterAction = {
  id: string
  label: string
  tone?: 'solid' | 'outline' | 'ghost' | 'danger' | 'danger-soft'
  disabled?: boolean
}

export type SteadyNotificationCenterCategory = {
  id: string
  label: string
}

export type SteadyNotificationCenterItem = {
  id: string
  category?: string
  group?: string
  title: string
  description?: ReactNode
  timestamp: string
  unread?: boolean
  status?: SteadyNotificationCenterStatus
  icon?: ReactNode
  avatar?: Pick<SteadyAvatarProps, 'name' | 'src' | 'alt'>
  actions?: readonly SteadyNotificationCenterAction[]
}

export type SteadyNotificationCenterProps = {
  notifications: readonly SteadyNotificationCenterItem[]
  title?: string
  categories?: readonly SteadyNotificationCenterCategory[]
  tab?: string
  defaultTab?: string
  onTabChange?: (tab: string) => void
  onMarkRead?: (id: string) => void
  onMarkAllRead?: () => void
  onItemClick?: (item: SteadyNotificationCenterItem) => void
  onAction?: (notificationId: string, actionId: string) => void
  markAllReadLabel?: string
  emptyTitle?: string
  emptyDescription?: ReactNode
  /** Remove outer border/background when placed inside a Popover or Drawer. */
  embedded?: boolean
  maxHeight?: number | string
  headerActions?: ReactNode
  className?: string
}

const zhDefaultCategories: readonly SteadyNotificationCenterCategory[] = [
  { id: 'all', label: '全部' },
  { id: 'mentions', label: '提及' },
  { id: 'system', label: '系统' },
]
const enDefaultCategories: readonly SteadyNotificationCenterCategory[] = [
  { id: 'all', label: 'All' },
  { id: 'mentions', label: 'Mentions' },
  { id: 'system', label: 'System' },
]

function statusIcon(status: SteadyNotificationCenterStatus) {
  switch (status) {
    case 'info': return <Info size={16} aria-hidden="true" />
    case 'success': return <CheckCircle2 size={16} aria-hidden="true" />
    case 'warning': return <AlertTriangle size={16} aria-hidden="true" />
    case 'danger': return <AlertCircle size={16} aria-hidden="true" />
    default: return <Bell size={16} aria-hidden="true" />
  }
}

export function SteadyNotificationCenter(inputProps: SteadyNotificationCenterProps) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const defaultCategories = isEnglish ? enDefaultCategories : zhDefaultCategories
  const {
  notifications,
  title = translate('Notifications', '通知中心'),
  categories = defaultCategories,
  tab,
  defaultTab,
  onTabChange,
  onMarkRead,
  onMarkAllRead,
  onItemClick,
  onAction,
  markAllReadLabel = translate('Mark all read', '全部已读'),
  emptyTitle = translate('No notifications', '暂无通知'),
  emptyDescription = translate('No new notifications in this category.', '当前分类下没有新的消息提醒。'),
  embedded = false,
  maxHeight = 440,
  headerActions,
  className = '',
} = inputProps
  const firstTab = categories[0]?.id ?? 'all'
  const [localTab, setLocalTab] = useState(defaultTab ?? firstTab)
  const [localReadIds, setLocalReadIds] = useState<ReadonlySet<string>>(() => new Set())
  const activeTab = tab ?? localTab

  const isUnread = (item: SteadyNotificationCenterItem) =>
    Boolean(item.unread) && (onMarkRead !== undefined || onMarkAllRead !== undefined ? true : !localReadIds.has(item.id))

  const unreadCount = useMemo(
    () => notifications.reduce((count, item) => count + (isUnread(item) ? 1 : 0), 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [notifications, localReadIds, onMarkRead, onMarkAllRead],
  )

  const countsByCategory = useMemo(() => {
    const counts = new Map<string, number>()
    for (const cat of categories) {
      if (cat.id === 'all') {
        counts.set(cat.id, notifications.length)
      } else {
        counts.set(cat.id, notifications.filter(item => item.category === cat.id).length)
      }
    }
    return counts
  }, [categories, notifications])

  const filtered = useMemo(() => {
    if (activeTab === 'all' || !categories.length) return notifications
    return notifications.filter(item => item.category === activeTab)
  }, [activeTab, categories.length, notifications])

  const grouped = useMemo(() => {
    const hasGroups = filtered.some(item => Boolean(item.group))
    if (!hasGroups) return [{ label: '', items: filtered }]
    const buckets: { label: string; items: SteadyNotificationCenterItem[] }[] = []
    const byLabel = new Map<string, SteadyNotificationCenterItem[]>()
    for (const item of filtered) {
      const label = item.group ?? ''
      let list = byLabel.get(label)
      if (!list) {
        list = []
        byLabel.set(label, list)
        buckets.push({ label, items: list })
      }
      list.push(item)
    }
    return buckets
  }, [filtered])

  function changeTab(next: string) {
    if (tab === undefined) setLocalTab(next)
    onTabChange?.(next)
  }

  function markOneRead(item: SteadyNotificationCenterItem) {
    if (!isUnread(item)) return
    if (onMarkRead) {
      onMarkRead(item.id)
    } else if (!onMarkAllRead) {
      setLocalReadIds(current => {
        const next = new Set(current)
        next.add(item.id)
        return next
      })
    }
  }

  function markAllRead() {
    if (unreadCount === 0) return
    if (onMarkAllRead) {
      onMarkAllRead()
    } else if (onMarkRead) {
      for (const item of notifications) {
        if (item.unread) onMarkRead(item.id)
      }
    } else {
      setLocalReadIds(new Set(notifications.map(item => item.id)))
    }
  }

  const listStyle: CSSProperties | undefined = maxHeight !== undefined
    ? { maxBlockSize: typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight }
    : undefined

  return (
    <section
      className={['cx-notification-center', className].filter(Boolean).join(' ')}
      data-embedded={embedded || undefined}
      aria-label={title}
    >
      <header className="cx-notification-center-header">
        <div className="cx-notification-center-heading">
          <h3 className="cx-notification-center-title">{title}</h3>
          {unreadCount > 0 && (
            <span className="cx-notification-center-unread-badge" aria-label={translate("{unreadCount} unread", "{unreadCount} 条未读", { unreadCount })}>
              {unreadCount}
            </span>
          )}
        </div>
        <div className="cx-notification-center-header-actions">
          <SteadyButton
            size="compact"
            tone="ghost"
            disabled={unreadCount === 0}
            onClick={markAllRead}
          >
            {markAllReadLabel}
          </SteadyButton>
          {headerActions}
        </div>
      </header>

      {categories.length > 1 && (
        <div className="cx-notification-center-tabs">
          <SteadySegmented
            label={translate('Notification category', "通知分类")}
            value={activeTab}
            onChange={changeTab}
            options={categories.map(cat => {
              const count = countsByCategory.get(cat.id) ?? 0
              return { value: cat.id, label: `${cat.label} (${count})` }
            })}
          />
        </div>
      )}

      <div className="cx-notification-center-body" style={listStyle}>
        {filtered.length === 0 ? (
          <div className="cx-notification-center-empty">
            <SteadyEmptyState title={emptyTitle} description={typeof emptyDescription === 'string' ? emptyDescription : undefined} />
          </div>
        ) : (
          grouped.map((group, groupIndex) => (
            <div key={group.label || `group-${groupIndex}`} className="cx-notification-center-group">
              {group.label && <div className="cx-notification-center-group-label">{group.label}</div>}
              <ul className="cx-notification-center-list">
                {group.items.map(item => {
                  const unread = isUnread(item)
                  const status = item.status ?? 'neutral'
                  return (
                    <li
                      key={item.id}
                      className="cx-notification-center-item"
                      data-unread={unread || undefined}
                    >
                      <div className="cx-notification-center-visual">
                        {item.avatar ? (
                          <SteadyAvatar name={item.avatar.name} src={item.avatar.src} alt={item.avatar.alt} size="sm" />
                        ) : (
                          <span className="cx-notification-center-status-icon" data-status={status} aria-hidden="true">
                            {item.icon ?? statusIcon(status)}
                          </span>
                        )}
                      </div>
                      <div className="cx-notification-center-content">
                        <div className="cx-notification-center-row-head">
                          {onItemClick || unread ? (
                            <button
                              type="button"
                              className="cx-notification-center-item-trigger"
                              onClick={() => {
                                markOneRead(item)
                                onItemClick?.(item)
                              }}
                            >
                              <span className="cx-notification-center-item-title">{item.title}</span>
                            </button>
                          ) : (
                            <span className="cx-notification-center-item-title">{item.title}</span>
                          )}
                          <span className="cx-notification-center-meta">
                            <time className="cx-notification-center-time">{item.timestamp}</time>
                            {unread && <span className="cx-notification-center-dot" aria-label={translate('Unread', "未读")} />}
                          </span>
                        </div>
                        {item.description != null && (
                          <div className="cx-notification-center-desc">{item.description}</div>
                        )}
                        {!!item.actions?.length && (
                          <div className="cx-notification-center-actions">
                            {item.actions.map(action => (
                              <SteadyButton
                                key={action.id}
                                size="compact"
                                tone={action.tone ?? 'outline'}
                                disabled={action.disabled}
                                onClick={() => {
                                  markOneRead(item)
                                  onAction?.(item.id, action.id)
                                }}
                              >
                                {action.label}
                              </SteadyButton>
                            ))}
                          </div>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))
        )}
      </div>
    </section>
  )
}

export {
  SteadyNotificationCenter as NotificationCenter,
  type SteadyNotificationCenterProps as NotificationCenterProps,
  type SteadyNotificationCenterItem as NotificationCenterItem,
  type SteadyNotificationCenterAction as NotificationCenterAction,
  type SteadyNotificationCenterCategory as NotificationCenterCategory,
  type SteadyNotificationCenterStatus as NotificationCenterStatus,
}
