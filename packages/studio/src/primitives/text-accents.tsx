import type { ComponentPropsWithoutRef } from 'react'
import './text-accents.css'

export type MarkProps = ComponentPropsWithoutRef<'mark'> & {
  tone?: 'warning' | 'info' | 'success' | 'danger' | 'neutral'
}

export function Mark({ tone = 'warning', className, ...props }: MarkProps) {
  return <mark {...props} className={['cx-text-mark', className].filter(Boolean).join(' ')} data-tone={tone} />
}

export type HighlightProps = Omit<ComponentPropsWithoutRef<'span'>, 'children'> & {
  highlight: string | string[]
  children: string
}

export function Highlight({ highlight, children, ...props }: HighlightProps) {
  const terms = (Array.isArray(highlight) ? highlight : [highlight])
    .filter(term => term.trim())
    .sort((a, b) => b.length - a.length)
    .map(term => term.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&'))
  if (!terms.length) return <span {...props}>{children}</span>
  const pattern = new RegExp('(' + terms.join('|') + ')', 'iu')
  return <span {...props}>{children.split(pattern).map((text, i) =>
    i % 2 ? <Mark key={i}>{text}</Mark> : text
  )}</span>
}

export type KbdProps = ComponentPropsWithoutRef<'kbd'> & { size?: 'xs' | 'sm' | 'md' }

export function Kbd({ size = 'sm', className, ...props }: KbdProps) {
  return <kbd {...props} className={['cx-kbd', className].filter(Boolean).join(' ')} data-size={size} />
}

export { Highlight as SteadyHighlight, Mark as SteadyMark, Kbd as SteadyKbd,
  type HighlightProps as SteadyHighlightProps, type MarkProps as SteadyMarkProps, type KbdProps as SteadyKbdProps }
