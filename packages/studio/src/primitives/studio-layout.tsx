import { useSteadyText } from '../tokens/locale'
import type { HTMLAttributes, ReactNode } from 'react'
import './studio-layout.css'

export type SteadyPageMaxWidth = 'narrow' | 'default' | 'wide' | 'full'
export type SteadyPageGap = 'compact' | 'default' | 'relaxed'

export type SteadyPageShellProps = Omit<HTMLAttributes<HTMLDivElement>, 'title'> & {
  /** Constrains page content width while centering within the workspace canvas. */
  maxWidth?: SteadyPageMaxWidth
  /** Controls vertical rhythm between top-level sections. */
  gap?: SteadyPageGap
  /** Optional page header rendered at the top of the shell. */
  header?: ReactNode
  /** Optional subtle footer strip rendered below page content. */
  footer?: ReactNode
  /** Compact bordered frame for embedding inside cards or preview stages. */
  embedded?: boolean
}

export function SteadyPageShell({
  maxWidth = 'wide',
  gap = 'default',
  header,
  footer,
  embedded = false,
  className = '',
  children,
  ...props
}: SteadyPageShellProps) {
  return (
    <div
      {...props}
      data-max-width={maxWidth}
      data-gap={gap}
      data-embedded={embedded ? 'true' : undefined}
      className={`cx-page-shell ${className}`.trim()}
    >
      <div className="cx-page-shell-inner">
        {header}
        {children}
        {footer ? <footer className="cx-page-shell-footer">{footer}</footer> : null}
      </div>
    </div>
  )
}

export type SteadyPageHeaderProps = Omit<HTMLAttributes<HTMLElement>, 'title'> & {
  title: ReactNode
  description?: ReactNode
  /** Breadcrumbs or short context label displayed above the title. */
  eyebrow?: ReactNode
  /** Inline status badge rendered next to the title. */
  badge?: ReactNode
  /** Right-aligned primary and secondary page actions. */
  actions?: ReactNode
  /** Renders a subtle bottom hairline divider (default true). */
  divider?: boolean
}

export function SteadyPageHeader({
  title,
  description,
  eyebrow,
  badge,
  actions,
  divider = true,
  className = '',
  ...props
}: SteadyPageHeaderProps) {
  return (
    <header
      {...props}
      data-divider={divider ? 'true' : undefined}
      className={`cx-page-header ${className}`.trim()}
    >
      {eyebrow ? <div className="cx-page-header-eyebrow">{eyebrow}</div> : null}
      <div className="cx-page-header-row">
        <div className="cx-page-header-main">
          <div className="cx-page-header-title-row">
            <h1 className="cx-page-header-title">{title}</h1>
            {badge}
          </div>
          {description ? <p className="cx-page-header-description">{description}</p> : null}
        </div>
        {actions ? <div className="cx-page-header-actions">{actions}</div> : null}
      </div>
    </header>
  )
}

export type SteadyCardPadding = 'none' | 'compact' | 'default' | 'relaxed'
export type SteadyCardTone = 'default' | 'muted' | 'elevated'

export type SteadyCardProps = Omit<HTMLAttributes<HTMLElement>, 'title'> & {
  title?: ReactNode
  /** Short inline metadata beside `title` on the same row (e.g. date, count, scope). Prefer `meta` over `description` for concise facts. */
  meta?: ReactNode
  description?: ReactNode
  icon?: ReactNode
  actions?: ReactNode
  footer?: ReactNode
  padding?: SteadyCardPadding
  tone?: SteadyCardTone
  interactive?: boolean
  selected?: boolean
  dashed?: boolean
  onPress?: () => void
}

const cardControl = 'button, a, input, label, select, textarea, summary, [contenteditable]:not([contenteditable="false"]), [role="checkbox"], [role="button"], [role="link"]'

export function SteadyCard({
  title,
  meta,
  description,
  icon,
  actions,
  footer,
  padding = 'default',
  tone = 'default',
  interactive = false,
  selected,
  dashed,
  onPress,
  className = '',
  children,
  onClick,
  onKeyDown,
  onKeyUp,
  ...props
}: SteadyCardProps) {
  const hasHeader = Boolean(title || meta || description || icon || actions)
  return (
    <section
      {...props}
      role={onPress ? 'button' : props.role}
      tabIndex={onPress ? 0 : props.tabIndex}
      aria-pressed={onPress ? selected : props['aria-pressed']}
      data-padding={padding}
      data-tone={tone}
      data-interactive={interactive || onPress ? 'true' : undefined}
      data-selected={selected || undefined}
      data-dashed={dashed || undefined}
      data-pressable={onPress ? 'true' : undefined}
      data-has-header={hasHeader ? 'true' : undefined}
      className={`cx-card ${className}`.trim()}
      onClick={onPress ? event => {
        onClick?.(event)
        const { target, currentTarget } = event
        if (event.defaultPrevented || !(target instanceof Element) || !currentTarget.contains(target)) return
        const control = target.closest(cardControl)
        if (!control || control === currentTarget) onPress()
      } : onClick}
      onKeyDown={onPress ? event => {
        onKeyDown?.(event)
        if (event.defaultPrevented || event.target !== event.currentTarget) return
        if (event.key === ' ' || event.key === 'Enter') event.preventDefault()
        if (event.key === 'Enter') event.currentTarget.click()
      } : onKeyDown}
      onKeyUp={onPress ? event => {
        onKeyUp?.(event)
        if (!event.defaultPrevented && event.target === event.currentTarget && event.key === ' ') {
          event.preventDefault()
          event.currentTarget.click()
        }
      } : onKeyUp}
    >
      {hasHeader ? (
        <div className="cx-card-header" data-compact-head={!description ? 'true' : undefined}>
          <div className="cx-card-heading">
            {icon ? <span className="cx-card-icon" aria-hidden="true">{icon}</span> : null}
            <div className="cx-card-title-group">
              {(title || meta) ? (
                <div className="cx-card-title-row">
                  {title ? <h2 className="cx-card-title">{title}</h2> : null}
                  {meta ? <span className="cx-card-meta">{meta}</span> : null}
                </div>
              ) : null}
              {description ? <p className="cx-card-description">{description}</p> : null}
            </div>
          </div>
          {actions ? <div className="cx-card-actions">{actions}</div> : null}
        </div>
      ) : null}
      {children != null ? <div className="cx-card-body">{children}</div> : null}
      {footer ? <div className="cx-card-footer">{footer}</div> : null}
    </section>
  )
}

export type SteadyFilterBarProps = HTMLAttributes<HTMLDivElement> & {
  /** Right-aligned secondary actions such as Reset or Export. */
  actions?: ReactNode
  /** Wraps the bar in a subtle card-surface container. */
  framed?: boolean
}

export function SteadyFilterBar({
  actions,
  framed = false,
  className = '',
  children,
  ...props
}: SteadyFilterBarProps) {
  const translate = useSteadyText()
  return (
    <div
      {...props}
      role={props.role ?? 'region'}
      aria-label={props['aria-label'] ?? translate('Filters', '筛选栏')}
      data-framed={framed ? 'true' : undefined}
      className={`cx-filter-bar ${className}`.trim()}
    >
      <div className="cx-filter-bar-controls">{children}</div>
      {actions ? <div className="cx-filter-bar-actions">{actions}</div> : null}
    </div>
  )
}

export type SteadyStatDeltaTone = 'positive' | 'negative' | 'neutral'

export type SteadyStatCardProps = HTMLAttributes<HTMLElement> & {
  label: ReactNode
  value: ReactNode
  delta?: ReactNode
  deltaTone?: SteadyStatDeltaTone
  caption?: ReactNode
  icon?: ReactNode
  footer?: ReactNode
}

export function SteadyStatCard({
  label,
  value,
  delta,
  deltaTone = 'neutral',
  caption,
  icon,
  footer,
  className = '',
  ...props
}: SteadyStatCardProps) {
  return (
    <article {...props} className={`cx-stat-card ${className}`.trim()}>
      <div className="cx-stat-card-top">
        <span className="cx-stat-card-label">{label}</span>
        {icon ? <span className="cx-stat-card-icon" aria-hidden="true">{icon}</span> : null}
      </div>
      <div className="cx-stat-card-value-row">
        <span className="cx-stat-card-value">{value}</span>
        {delta != null ? (
          <span className="cx-stat-card-delta" data-tone={deltaTone}>
            {delta}
          </span>
        ) : null}
      </div>
      {caption ? <div className="cx-stat-card-caption">{caption}</div> : null}
      {footer ? <div className="cx-stat-card-footer">{footer}</div> : null}
    </article>
  )
}

export type SteadyStatGridProps = HTMLAttributes<HTMLDivElement> & {
  columns?: 2 | 3 | 4 | 'auto'
}

export function SteadyStatGrid({
  columns = 'auto',
  className = '',
  ...props
}: SteadyStatGridProps) {
  return (
    <div
      {...props}
      data-columns={columns === 'auto' ? undefined : String(columns)}
      className={`cx-stat-grid ${className}`.trim()}
    />
  )
}

export {
  SteadyPageShell as PageShell,
  SteadyPageHeader as PageHeader,
  SteadyCard as Card,
  SteadyFilterBar as FilterBar,
  SteadyStatCard as StatCard,
  SteadyStatGrid as StatGrid,
}
export type {
  SteadyPageMaxWidth as PageMaxWidth,
  SteadyPageGap as PageGap,
  SteadyPageShellProps as PageShellProps,
  SteadyPageHeaderProps as PageHeaderProps,
  SteadyCardPadding as CardPadding,
  SteadyCardTone as CardTone,
  SteadyCardProps as CardProps,
  SteadyFilterBarProps as FilterBarProps,
  SteadyStatDeltaTone as StatDeltaTone,
  SteadyStatCardProps as StatCardProps,
  SteadyStatGridProps as StatGridProps,
}
