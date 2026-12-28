import { Children, cloneElement, isValidElement } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { SteadyButton } from './forms'
import '../tokens/tokens.css'
import '../generated/dialog-styles.generated.css'
import './dialog.css'

const classes = (...values: unknown[]): string =>
  values.filter((value) => typeof value === 'string' && value).join(' ')
export type SteadyDialogBodyProps =
  | (ComponentProps<'div'> & {
      as?: 'div'
      size?: 'scrollable' | 'viewport' | 'topPositioned' | 'full' | 'tall'
      variant?:
        'default' | 'confirmation' | 'codeEntry' | 'chatgptConfirmation' | 'checkoutConfirmation'
    })
  | (ComponentProps<'form'> & {
      as: 'form'
      size?: 'scrollable' | 'viewport' | 'topPositioned' | 'full' | 'tall'
      variant?:
        'default' | 'confirmation' | 'codeEntry' | 'chatgptConfirmation' | 'checkoutConfirmation'
    })
/** mUDD.R4. The form branch retains native submission semantics. */
export function SteadyDialogBody({
  as,
  children,
  className,
  size,
  variant = 'default',
  ...props
}: SteadyDialogBodyProps) {
  const sizing =
    size === 'scrollable'
      ? 'max-h-[min(calc(85dvh/var(--codex-window-zoom)),calc(var(--spacing)*176))] overflow-hidden'
      : size === 'viewport'
        ? 'max-h-[calc(100dvh/var(--codex-window-zoom)-2rem)] overflow-y-auto'
        : size === 'topPositioned'
          ? 'max-h-[min(var(--dialog-top-content-max-height),calc(85dvh/var(--codex-window-zoom)))] overflow-y-auto'
          : size === 'full'
            ? 'h-full min-h-0'
            : size === 'tall'
              ? 'min-h-[520px] max-h-[560px]'
              : undefined
  const names = classes(
    'flex flex-col text-base leading-normal tracking-normal',
    variant === 'confirmation' ? 'gap-6 p-8' : 'gap-0',
    variant === 'default' && 'cx-dialog-default-body',
    variant === 'codeEntry' && 'p-8',
    variant === 'chatgptConfirmation' && 'cx-dialog-chatgpt-body',
    variant === 'checkoutConfirmation' && 'cx-dialog-checkout-body',
    sizing,
    className,
  )
  return as === 'form' ? (
    <form {...(props as ComponentProps<'form'>)} className={names}>
      {children}
    </form>
  ) : (
    <div {...(props as ComponentProps<'div'>)} className={names}>
      {children}
    </div>
  )
}
export type SteadyDialogSectionProps = {
  children?: ReactNode
  className?: string
  spacing?: 'default' | 'large'
}
/** mUDD.OO. Adjacent-section spacing comes from the original named CSS. */
export function SteadyDialogSection({
  children,
  className,
  spacing = 'default',
}: SteadyDialogSectionProps) {
  return (
    <div
      className={classes(
        'flex w-full flex-col cx-dialog-section',
        spacing === 'large' && 'cx-dialog-large-section',
        className,
      )}
    >
      {children}
    </div>
  )
}
export type SteadyDialogFooterProps = {
  children?: ReactNode | ((size: 'medium') => ReactNode)
  className?: string
  expandSingleButton?: boolean
  variant?: 'default' | 'chatgptConfirmation'
  leading?: ReactNode
}
/** mUDD.Es. Only direct library buttons receive the source size/width defaults. */
export function SteadyDialogFooter({
  children,
  className,
  expandSingleButton = false,
  variant = 'default',
  leading,
}: SteadyDialogFooterProps) {
  const rows = Children.toArray(typeof children === 'function' ? null : children)
  const count = rows.filter((child) => isValidElement(child) && child.type === SteadyButton).length
  const content =
    typeof children === 'function'
      ? children('medium')
      : rows.map((child) =>
          isValidElement<{ size?: 'medium'; className?: string }>(child) &&
          child.type === SteadyButton
            ? cloneElement(child, {
                size: child.props.size ?? 'medium',
                className: classes(
                  child.props.className,
                  expandSingleButton && count === 1 && 'w-full justify-center',
                ),
              })
            : child,
        )
  return (
    <div
      className={classes(
        'flex w-full flex-wrap items-center',
        leading != null ? 'justify-between' : 'justify-end',
        variant === 'chatgptConfirmation' ? 'gap-2' : 'gap-2.5',
        'cx-dialog-footer',
        className,
      )}
    >
      {leading != null && <div className="cx-dialog-footer-start">{leading}</div>}
      {leading != null ? <div className="cx-dialog-footer-actions">{content}</div> : content}
    </div>
  )
}
export function SteadyDialogFormRow({
  children,
  className,
}: {
  children?: ReactNode
  className?: string
}) {
  return <div className={classes('relative flex items-center gap-2', className)}>{children}</div>
}
export function SteadyDialogFieldStack({
  children,
  className,
}: {
  children?: ReactNode
  className?: string
}) {
  return <div className={classes('flex flex-col gap-2', className)}>{children}</div>
}
