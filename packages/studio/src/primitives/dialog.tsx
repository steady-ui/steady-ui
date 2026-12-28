import { useSteadyConfig } from '../tokens/provider'
import { Children, Fragment, isValidElement, useLayoutEffect, useRef, useState } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { useSteadyPortalTheme } from '../tokens/theme'
import { SteadyDialogHeader } from './dialog-header'
import type { SteadyDialogHeaderProps } from './dialog-header'
import { SteadyDialogBody, SteadyDialogFooter } from './dialog-layout'
import assets from '../generated/dialog-assets.generated.json'
import '../generated/dialog-styles.generated.css'
import './dialog.css'

export type SteadyDialogVariant = 'default' | 'confirmation' | 'compact' | 'command'

export type SteadyDialogProps = {
  title: string
  children: ReactNode
  open: boolean
  onOpenChange: (open: boolean) => void
  actions?: ReactNode
  variant?: SteadyDialogVariant
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
  description?: ReactNode
  headerMeta?: ReactNode
  footerStart?: ReactNode
  isKeyboardDismissDisabled?: boolean
  triggerContent?: ReactNode
  restoreFocus?: boolean
  returnFocusTo?: HTMLElement | null
  contentProps?: Pick<
    ComponentProps<typeof Dialog.Content>,
    'onOpenAutoFocus' | 'onCloseAutoFocus' | 'onEscapeKeyDown' | 'onInteractOutside'
  >
  headerProps?: Omit<SteadyDialogHeaderProps, 'title' | 'subtitle'>
}
function actionRows(children: ReactNode): ReactNode[] {
  const rows: ReactNode[] = []
  Children.forEach(children, (child) => {
    if (isValidElement<{ children: ReactNode }>(child) && child.type === Fragment)
      rows.push(...actionRows(child.props.children))
    else rows.push(child)
  })
  return rows
}

/** JNtf's measured inner body drives height transitions for compact/confirmation modals. */
function useDialogHeight(open: boolean, enabled: boolean) {
  const [surface, setSurface] = useState<HTMLDivElement | null>(null),
    [inner, setInner] = useState<HTMLDivElement | null>(null)
  useLayoutEffect(() => {
    const outer = surface,
      body = inner
    if (!open || !enabled || !outer || !body || typeof ResizeObserver === 'undefined') return
    let frame: number | null = null,
      readyFrame: number | null = null,
      last = -1,
      ready = false
    const measure = () => {
      if (frame !== null) return
      frame = requestAnimationFrame(() => {
        frame = null
        const css = getComputedStyle(outer),
          height =
            (body.offsetHeight || body.scrollHeight) +
            parseFloat(css.borderTopWidth) +
            parseFloat(css.borderBottomWidth)
        if (!Number.isFinite(height) || Math.abs(height - last) < 0.5) return
        last = height
        outer.style.setProperty('--dialog-content-height', height + 'px')
        outer.style.height = 'var(--dialog-content-height)'
        if (!ready) {
          if (readyFrame !== null) cancelAnimationFrame(readyFrame)
          readyFrame = requestAnimationFrame(() => {
            ready = true
            outer.dataset.dialogHeightReady = 'true'
          })
        }
      })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(body)
    return () => {
      observer.disconnect()
      if (frame !== null) cancelAnimationFrame(frame)
      if (readyFrame !== null) cancelAnimationFrame(readyFrame)
      outer.style.removeProperty('--dialog-content-height')
      outer.style.height = ''
      delete outer.dataset.dialogHeightReady
    }
  }, [open, enabled, surface, inner])
  return { surface: setSurface, inner: setInner }
}

function DialogCloseGlyph({ variant }: { variant: SteadyDialogVariant }) {
  if (variant === 'confirmation')
    return (
      <svg
        width="16"
        height="16"
        viewBox={assets.fgOr.svg.viewBox}
        fill="none"
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: assets.fgOr.body }}
      />
    )
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox={assets.F1DZ.svg.viewBox} fill="none">
      <path {...assets.F1DZ.path} />
    </svg>
  )
}

type SurfaceProps = Omit<
  SteadyDialogProps,
  'title' | 'actions' | 'headerProps' | 'description' | 'headerMeta' | 'footerStart'
> & {
  described?: boolean
  closeLabel?: string
  hideClose?: boolean
}
export const SourceDialogTitle = Dialog.Title
export const SourceDialogDescription = Dialog.Description
/** Shared JNtf surface for all public dialogs; business dialogs supply layout slots. */
export function SourceDialogSurface({
  children,
  open,
  onOpenChange,
  variant = 'default',
  size,
  isKeyboardDismissDisabled,
  triggerContent,
  restoreFocus = true,
  returnFocusTo,
  contentProps,
  described = false,
  closeLabel,
  hideClose = false,
}: SurfaceProps) {
  const config = useSteadyConfig()
  const theme = useSteadyPortalTheme(),
    { surface, inner } = useDialogHeight(open, variant === 'compact' || variant === 'confirmation')
  const opener = useRef<HTMLElement | null>(null)
  const contentEl = useRef<HTMLDivElement | null>(null)
  const assignSurface = (node: HTMLDivElement | null) => {
    contentEl.current = node
    surface(node)
  }
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      {triggerContent && <Dialog.Trigger asChild>{triggerContent}</Dialog.Trigger>}
      <Dialog.Portal container={config.portalContainer}>
        <div
          {...theme}
          className={theme.className + ' cx-dialog-portal'}
          style={{
            ...theme.style,
            width: 'calc(100vw / var(--codex-window-zoom,1))',
            height: 'calc(100dvh / var(--codex-window-zoom,1))',
          }}
        >
          <div className="cx-dialog-isolate">
            <Dialog.Overlay
              className={
                'cx-overlay' +
                (variant === 'confirmation' || variant === 'default' ? ' cx-dialog-dimmed' : '')
              }
              data-variant={variant}
            />
            <Dialog.Content
              ref={assignSurface}
              className={
                'cx-modal cx-dialog-height' +
                (variant === 'confirmation' ? ' cx-dialog-catalog' : '')
              }
              data-variant={variant}
              data-size={size}
              aria-modal="true"
              {...(!described ? { 'aria-describedby': undefined } : {})}
              onOpenAutoFocus={(event) => {
                opener.current =
                  returnFocusTo === undefined
                    ? document.activeElement instanceof HTMLElement
                      ? document.activeElement
                      : null
                    : returnFocusTo
                window.getSelection()?.removeAllRanges()
                contentProps?.onOpenAutoFocus?.(event)
                if (!event.defaultPrevented && variant === 'default') {
                  const host = contentEl.current
                  const preferred = host?.querySelector<HTMLElement>(
                    '[autofocus], input:not([type="hidden"]):not(:disabled), textarea:not(:disabled), select:not(:disabled), [contenteditable="true"]',
                  )
                  event.preventDefault()
                  ;(preferred ?? host)?.focus({ preventScroll: true })
                }
              }}
              onPointerDown={(event) => event.stopPropagation()}
              onCloseAutoFocus={(event) => {
                contentProps?.onCloseAutoFocus?.(event)
                // The public controlled API historically accepts an external opener.
                // Native Dialog.Trigger handles its own focus; this is only the host adapter.
                const target = opener.current
                if (
                  !event.defaultPrevented &&
                  restoreFocus &&
                  !triggerContent &&
                  target &&
                  target !== document.body &&
                  target.isConnected &&
                  !target.closest('[inert]')
                ) {
                  target.focus()
                  if (document.activeElement === target) event.preventDefault()
                }
              }}
              onInteractOutside={contentProps?.onInteractOutside}
              onEscapeKeyDown={(event) => {
                contentProps?.onEscapeKeyDown?.(event)
                if (isKeyboardDismissDisabled) event.preventDefault()
              }}
            >
              <div ref={inner} className="cx-dialog-frame">
                {children}
              </div>
              {variant !== 'command' && !hideClose && (
                <Dialog.Close className="cx-dialog-close" data-variant={variant}>
                  <DialogCloseGlyph variant={variant} />
                  <span className="cx-dialog-close-label">{closeLabel ?? config.messages.close}</span>
                </Dialog.Close>
              )}
            </Dialog.Content>
          </div>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export function SourceDialog({
  title,
  children,
  actions,
  variant = 'default',
  description,
  headerMeta,
  footerStart,
  headerProps,
  ...surface
}: SteadyDialogProps) {
  const config = useSteadyConfig()
  const hasFooter = actions != null || footerStart != null
  if (variant === 'default') {
    return (
      <SourceDialogSurface
        {...surface}
        variant="default"
        described={description != null}
        hideClose
      >
        <div className="cx-dialog" data-variant="default">
          <header className="cx-dialog-bar">
            {headerProps?.icon ? (
              <span
                className={[
                  'cx-dialog-bar-icon',
                  headerProps.iconVariant === 'outlinedCircle' ? 'is-circle' : '',
                  headerProps.iconBackgroundClassName ?? '',
                  headerProps.iconClassName ?? '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {headerProps.iconLoading ? (
                  <span aria-hidden="true" className="cx-dialog-bar-icon-ring" />
                ) : null}
                {headerProps.icon}
              </span>
            ) : null}
            <div className="cx-dialog-bar-main">
              <Dialog.Title className="cx-dialog-title" data-variant="default">
                {title}
              </Dialog.Title>
              {description != null && (
                <Dialog.Description asChild>
                  <div className="cx-dialog-description">{description}</div>
                </Dialog.Description>
              )}
              {headerMeta != null && <div className="cx-dialog-meta">{headerMeta}</div>}
            </div>
            <Dialog.Close type="button" className="cx-dialog-close" data-variant="default">
              <X size={16} aria-hidden="true" />
              <span className="cx-dialog-close-label">{config.messages.close}</span>
            </Dialog.Close>
          </header>
          <div className="cx-dialog-body" data-variant="default">
            {children}
          </div>
          {hasFooter && (
            <SteadyDialogFooter className="cx-dialog-bar-footer" leading={footerStart}>
              {actions != null ? actionRows(actions) : null}
            </SteadyDialogFooter>
          )}
        </div>
      </SourceDialogSurface>
    )
  }
  return (
    <SourceDialogSurface
      {...surface}
      variant={variant}
      described={description != null}
    >
      <SteadyDialogBody
        className="cx-dialog"
        data-variant={variant}
        variant={variant === 'compact' ? 'default' : 'confirmation'}
      >
        {variant === 'compact' ? (
          <>
            <SteadyDialogHeader
              {...headerProps}
              subtitleClassName={['cx-dialog-body', headerProps?.subtitleClassName]
                .filter(Boolean)
                .join(' ')}
              title={<Dialog.Title className="cx-dialog-title">{title}</Dialog.Title>}
              subtitle={
                description != null ? (
                  <Dialog.Description asChild>
                    <div className="cx-dialog-description">{description}</div>
                  </Dialog.Description>
                ) : (
                  children
                )
              }
            />
            {description != null && (
              <div className="cx-dialog-body cx-dialog-compact-content">{children}</div>
            )}
          </>
        ) : (
          <>
            <header className="cx-dialog-confirmation-header">
              <Dialog.Title className="cx-dialog-title" data-variant={variant}>
                {title}
              </Dialog.Title>
              {description != null && (
                <Dialog.Description asChild>
                  <div className="cx-dialog-description">{description}</div>
                </Dialog.Description>
              )}
              {headerMeta != null && <div className="cx-dialog-meta">{headerMeta}</div>}
            </header>
            <div className="cx-dialog-body text-codex-description text-base leading-normal tracking-normal">
              {children}
            </div>
          </>
        )}
        {hasFooter && (
          <SteadyDialogFooter leading={footerStart}>
            {actions != null ? actionRows(actions) : null}
          </SteadyDialogFooter>
        )}
      </SteadyDialogBody>
    </SourceDialogSurface>
  )
}
