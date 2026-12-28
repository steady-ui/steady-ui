import type { ReactNode } from 'react'
import '../tokens/tokens.css'
import '../generated/dialog-styles.generated.css'
const classes = (...values: unknown[]): string =>
  values
    .flat(Infinity)
    .filter((value) => typeof value === 'string' && value)
    .join(' ')
export type SteadyDialogHeaderProps = {
  icon?: ReactNode
  title?: ReactNode
  subtitle?: ReactNode
  className?: string
  iconClassName?: string
  iconBackgroundClassName?: string
  iconVariant?: 'default' | 'outlinedCircle' | (string & {})
  iconLoading?: boolean
  titleSize?: 'dialog' | 'lg' | 'base' | 'sm'
  titleClassName?: string
  subtitleSize?: 'base' | 'sm'
  subtitleTone?: 'default' | 'secondary' | 'tertiary'
  subtitleClassName?: string
  variant?: 'default' | 'chatgptConfirmation'
}
/** mUDD.c7, including the source's fallback icon branch. Content is a slot. */
export function SteadyDialogHeader({
  icon,
  title,
  subtitle,
  className,
  iconClassName,
  iconBackgroundClassName,
  iconVariant = 'default',
  iconLoading = false,
  titleSize = 'dialog',
  titleClassName,
  subtitleSize = 'base',
  subtitleTone = 'tertiary',
  subtitleClassName,
  variant = 'default',
}: SteadyDialogHeaderProps) {
  const chatgpt = variant === 'chatgptConfirmation'
  const heading =
    titleSize === 'lg'
      ? 'heading-lg'
      : titleSize === 'base'
        ? 'heading-base'
        : titleSize === 'sm'
          ? 'heading-sm'
          : 'heading-dialog'
  return (
    <div
      className={classes(
        'cx-dialog-header flex flex-col items-start',
        iconVariant === 'outlinedCircle' ? 'gap-4' : 'gap-3',
        className,
      )}
    >
      {icon ? (
        <span
          className={classes(
            'relative flex shrink-0 items-center justify-center',
            iconVariant === 'outlinedCircle'
              ? 'size-15 rounded-full border border-subtle bg-surface p-4'
              : 'h-9 w-9 rounded-xl p-2',
            iconBackgroundClassName ?? (iconVariant === 'default' ? 'bg-text/5' : undefined),
            iconClassName,
          )}
        >
          {iconLoading ? (
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full border border-transparent border-t-current text-default motion-safe:animate-spin"
            />
          ) : null}
          {icon}
        </span>
      ) : null}
      <div className="cx-dialog-header-copy flex min-w-0 flex-1 flex-col gap-1 self-stretch">
        {title ? (
          <div
            className={classes(
              'cx-dialog-header-title',
              chatgpt ? 'cx-dialog-chatgpt-header-title' : heading,
              'min-w-0',
              !chatgpt && 'font-semibold',
              titleClassName,
            )}
          >
            {title}
          </div>
        ) : null}
        {subtitle ? (
          <div
            className={classes(
              {
                default: 'text-default',
                secondary: 'text-secondary',
                tertiary: 'text-codex-description',
              }[subtitleTone],
              subtitleSize === 'base'
                ? 'text-base leading-normal tracking-normal'
                : 'text-sm leading-normal tracking-normal',
              subtitleClassName,
            )}
          >
            {subtitle}
          </div>
        ) : null}
      </div>
    </div>
  )
}
