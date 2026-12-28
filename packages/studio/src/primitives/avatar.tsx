import { useEnglish } from '../tokens/locale'
import { Children, useState, type ReactNode } from 'react'
import { PrimitiveIcon } from '../tokens/primitive-icons'
import type { SteadyTone } from './feedback'
import './avatar.css'

export type SteadyAvatarProps = {
  src?: string
  alt?: string
  name?: string
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | number
  radius?: 'full' | 'md' | 'sm'
  tone?: SteadyTone
}
export type SteadyAvatarGroupProps = { children: ReactNode; max?: number }

const sizes = { xs: 22, sm: 28, md: 36, lg: 44, xl: 56 }

function AvatarContent({ src, alt, name }: Pick<SteadyAvatarProps, 'src' | 'alt' | 'name'>) {
  const [failed, setFailed] = useState(false)
  if (src && !failed) return <img src={src} alt={alt ?? name ?? ''} onError={() => setFailed(true)} />

  const words = (name ?? alt ?? '').normalize().trim().split(/\s+/)
  const letters = words.length > 1
    ? [Array.from(words[0])[0], Array.from(words[words.length - 1])[0]]
    : Array.from(words[0]).slice(0, 2)
  const label = alt ?? name
  return <span className="cx-avatar-fallback" role={label ? 'img' : undefined}
    aria-label={label || undefined} aria-hidden={label ? undefined : true}>
    {letters.join('').toUpperCase() || <PrimitiveIcon name="user" size={16} />}
  </span>
}

export function SteadyAvatar({ src, alt, name, size = 'md', radius = 'full', tone = 'neutral' }: SteadyAvatarProps) {
  const pixels = typeof size === 'number' ? (Number.isFinite(size) && size > 0 ? size : sizes.md) : sizes[size]
  return <span className="cx-avatar" data-radius={radius} data-avatar-tone={tone}
    style={{ width: pixels, height: pixels, fontSize: Math.max(8, pixels * .33) }}>
    <AvatarContent key={src} src={src} alt={alt} name={name} />
  </span>
}

export function SteadyAvatarGroup({ children, max }: SteadyAvatarGroupProps) {
  const isEnglish = useEnglish()
  const avatars = Children.toArray(children)
  const count = max != null && Number.isFinite(max) ? Math.max(0, Math.floor(max)) : avatars.length
  const overflow = avatars.length - count
  return <span className="cx-avatar-group">
    {avatars.slice(0, count)}
    {overflow > 0 && <span className="cx-avatar-overflow" aria-label={(isEnglish ? (overflow === 1 ? '1 more person' : `${overflow} more people`) : `另有 ${overflow} 人`)}>+{overflow}</span>}
  </span>
}
