import { useSteadyText } from '../tokens/locale'
import { cloneElement, isValidElement, useId } from 'react'
import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react'
import { MotionConfig } from 'motion/react'
import { SteadyCollapsible } from '../primitives/collapsible'
import '../generated/sidebar-styles.generated.css'

export interface SteadySidebarItemProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: ReactNode
  active?: boolean
  trailing?: ReactNode
  icon?: ReactNode
  thumbnail?: ReactNode
  labelTrailing?: ReactNode
  description?: ReactNode
  wrapDescription?: boolean
  layout?: 'default' | 'summary' | 'compact-summary'
  hideLabel?: boolean
  fullWidth?: boolean
  hoverBackground?: boolean
  activeVariant?: 'default' | 'accent'
  tone?: 'default' | 'inverse'
  interactive?: boolean
  interactiveTrailing?: ReactNode
  excludeFromNavigation?: boolean
  unread?: boolean
  disclosure?: ReactNode
}

/** Sidebar navigation row. Navigation and host actions remain controlled by the caller. */
export function SteadySidebarItem({
  label,
  active = false,
  trailing,
  icon,
  thumbnail,
  labelTrailing,
  description,
  wrapDescription = false,
  layout = 'default',
  hideLabel,
  fullWidth = true,
  hoverBackground = true,
  activeVariant = 'default',
  tone = 'default',
  interactive = true,
  interactiveTrailing,
  excludeFromNavigation = false,
  unread = false,
  disclosure,
  className = '',
  disabled = false,
  'aria-disabled': ariaDisabled,
  ...props
}: SteadySidebarItemProps) {
  const translate = useSteadyText()
  const unreadId = useId()
  const unavailable = disabled || ariaDisabled === true || ariaDisabled === 'true'
  const hasDescription = !hideLabel && description != null
  const rowAttributes = {
    'data-layout': layout,
    'data-active': active,
    'data-interactive': interactive,
    'data-tone': tone,
    'data-active-variant': activeVariant,
    'data-full-width': fullWidth,
    'data-hide-label': hideLabel === undefined ? undefined : true,
    'data-description': hasDescription || undefined,
    'data-interactive-trailing': interactiveTrailing != null || undefined,
    'data-hover': (!active && !unavailable && interactive && hoverBackground) || undefined,
    'data-accent-hover': (active && activeVariant === 'accent' && !unavailable) || undefined,
    'data-theme': tone === 'inverse' ? 'dark' : undefined,
    'data-cx-source-theme': tone === 'inverse' ? '' : undefined,
  } as const
  const title = <span className="cx-nav-label">{label}</span>
  let copy = hideLabel ? <span className="cx-nav-hidden">{label}</span> : title
  if (!hideLabel && layout !== 'default')
    copy = (
      <span className="cx-nav-summary">
        <span className="cx-nav-summary-heading">
          <span className="cx-nav-summary-title">{label}</span>
          {labelTrailing}
        </span>
        {hasDescription && <span className="cx-nav-summary-description">{description}</span>}
      </span>
    )
  else if (!hideLabel && (hasDescription || labelTrailing != null))
    copy = (
      <span className="cx-nav-copy">
        <span className="cx-nav-copy-heading">
          {title}
          {labelTrailing}
        </span>
        {hasDescription && (
          <span className="cx-nav-description" data-wrap={wrapDescription || undefined}>
            {description}
          </span>
        )}
      </span>
    )
  const leadingIcon = isValidElement<{ className?: string }>(icon)
    ? cloneElement(icon, {
        className: ['cx-nav-icon', icon.props.className].filter(Boolean).join(' '),
      })
    : icon
  const contents = (
    <>
      <div className="cx-sidebar-item-label">
        {thumbnail ?? (icon != null && <span className="cx-nav-leading">{leadingIcon}</span>)}
        {copy}
      </div>
      {interactiveTrailing == null && trailing}
      {unread && (
        <>
          <span className="cx-nav-unread" aria-hidden="true" />
          <span id={unreadId} className="cx-nav-hidden">
            {translate('Unread updates', '尚未阅读的更新')}
          </span>
        </>
      )}
      {disclosure}
    </>
  )
  const classes = `cx-session-row cx-sidebar-shape ${className}`
  const button = interactive ? (
    <button
      {...(interactiveTrailing == null ? rowAttributes : {})}
      {...props}
      className={`cx-nav-button ${interactiveTrailing == null ? classes : 'cx-sidebar-shape'}`}
      type={props.type ?? 'button'}
      disabled={disabled}
      aria-disabled={ariaDisabled}
      aria-current={active ? 'page' : undefined}
      data-sidebar-cycle-item={excludeFromNavigation ? undefined : ''}
      aria-describedby={
        unread
          ? [props['aria-describedby'], unreadId].filter(Boolean).join(' ')
          : props['aria-describedby']
      }
    >
      {contents}
    </button>
  ) : (
    <div
      {...(interactiveTrailing == null ? rowAttributes : {})}
      className={`cx-nav-button ${interactiveTrailing == null ? classes : 'cx-sidebar-shape'}`}
    >
      {contents}
    </div>
  )
  return interactiveTrailing == null ? (
    button
  ) : (
    <div {...rowAttributes} className={classes}>
      {button}
      <div className="cx-nav-interactive-trailing">{interactiveTrailing}</div>
    </div>
  )
}

export function SteadySidebarList({
  appearance = 'plain',
  itemSpacing = 'default',
  className = '',
  ...props
}: HTMLAttributes<HTMLDivElement> & {
  appearance?: 'plain' | 'grouped'
  itemSpacing?: 'default' | 'rail'
}) {
  return (
    <div
      {...props}
      className={`cx-nav-list ${className}`}
      data-appearance={appearance}
      data-item-spacing={itemSpacing}
    />
  )
}

export type SteadySidebarSectionProps = {
  children?: ReactNode
  className?: string
  collapsed?: boolean | null
  title?: ReactNode
  titleActions?: ReactNode
  titleActionsLayout?: 'default' | 'row'
  titleActionsOnHover?: boolean
  titleTrailing?: ReactNode
  titleClassName?: string
  appearance?: 'plain' | 'grouped'
  windowZoom?: number
  /** Native context-menu is a host capability; supply its header wrapper when available. */ wrapContextMenuHeader?: (
    header: ReactNode,
  ) => ReactNode
}
/** Collapsible sidebar section. Native context-menu delivery stays with the embedding host. */
export function SteadySidebarSection({
  children,
  className,
  collapsed,
  title,
  titleActions,
  titleActionsLayout,
  titleActionsOnHover = false,
  titleTrailing,
  titleClassName,
  appearance = 'plain',
  windowZoom = 1,
  wrapContextMenuHeader,
}: SteadySidebarSectionProps) {
  const classes = (...values: unknown[]) =>
    values.filter((value) => typeof value === 'string' && value).join(' ')
  const header = title ? (
    <div className="group/nav-section-title flex min-h-[var(--height-token-row)] items-center justify-between gap-2 ps-2 pe-1.5 browser:ps-2.5">
      <div
        className={classes(
          'min-w-0 flex-1',
          titleClassName ?? 'text-base font-medium text-tertiary browser:leading-4.5',
        )}
      >
        {title}
      </div>
      {(titleActions != null || titleTrailing != null) && (
        <div className="flex shrink-0 items-center gap-1">
          {titleActions != null && (
            <div
              className={classes(
                'shrink-0',
                titleActionsLayout === 'row' && 'flex items-center gap-1',
                titleActionsOnHover &&
                  'pointer-events-none w-0 overflow-hidden opacity-0 group-focus-within/nav-section-title:pointer-events-auto group-focus-within/nav-section-title:w-auto group-focus-within/nav-section-title:overflow-visible group-focus-within/nav-section-title:opacity-100 group-hover/nav-section-title:pointer-events-auto group-hover/nav-section-title:w-auto group-hover/nav-section-title:overflow-visible group-hover/nav-section-title:opacity-100 has-[[data-state=open]]:pointer-events-auto has-[[data-state=open]]:w-auto has-[[data-state=open]]:overflow-visible has-[[data-state=open]]:opacity-100 [@media(hover:none)]:pointer-events-auto [@media(hover:none)]:w-auto [@media(hover:none)]:overflow-visible [@media(hover:none)]:opacity-100',
              )}
            >
              {titleActions}
            </div>
          )}
          {titleTrailing != null && <div className="me-0.5 shrink-0">{titleTrailing}</div>}
        </div>
      )}
    </div>
  ) : null
  return (
    <div
      className={classes(
        'group/nav-section flex flex-col',
        collapsed == null && 'gap-1',
        className,
      )}
    >
      {header && wrapContextMenuHeader ? wrapContextMenuHeader(header) : header}
      {collapsed == null ? (
        <SteadySidebarList appearance={appearance}>{children}</SteadySidebarList>
      ) : (
        <div inert={collapsed} aria-hidden={collapsed}>
          <MotionConfig
            transformPagePoint={({ x, y }) => ({ x: x / windowZoom, y: y / windowZoom })}
          >
            <SteadyCollapsible
              animateContentResize={false}
              contentKey="section"
              contentSpacing="none"
              expanded={!collapsed}
              header={null}
            >
              <SteadySidebarList appearance={appearance} className={title ? 'pt-1' : ''}>
                {children}
              </SteadySidebarList>
            </SteadyCollapsible>
          </MotionConfig>
        </div>
      )}
    </div>
  )
}
/** Spacing wrapper below a sidebar navigation section. */
export function SteadySidebarSectionFooter({
  children,
  className,
}: {
  children?: ReactNode
  className?: string
}) {
  return (
    <div className={['flex flex-col gap-4 px-row-x pb-row-x', className].filter(Boolean).join(' ')}>
      {children}
    </div>
  )
}
