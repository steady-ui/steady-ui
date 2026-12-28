import { useId, type ComponentProps } from 'react'
import '../icons.css'

type IconAsset = { svg: string; monochrome: boolean }

export function IconGlyph({ asset, size = 24, title, className = '', style, ...props }: Omit<ComponentProps<'span'>, 'children' | 'dangerouslySetInnerHTML'> & {
  asset: IconAsset | undefined; size?: number; title?: string
}) {
  const prefix = `cx-icon-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}-`
  if (!asset) return null
  let svg = asset.svg
  if (asset.monochrome) {
    svg = svg.replace(/\b(fill|stroke)=(["'])(#0d0d0d|black|#000000|#000)\2/gi, '$1=$2currentColor$2')
    svg = svg.replace(/<svg\b([^>]*)>/, (tag, attrs: string) => /\bfill=/.test(attrs) ? tag : tag.replace('<svg', '<svg fill="currentColor"'))
  }
  // Each instance owns its gradients, clips and filters, including aliased assets.
  svg = svg.replace(/\bid="([^"]+)"/g, `id="${prefix}$1"`).replace(/url\(#([^)]+)\)/g, `url(#${prefix}$1)`)
  const label = title ?? props['aria-label']
  return <span {...props} className={`cx-icon-glyph ${className}`} style={{ width: size, height: size, ...style }}
    role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}
    dangerouslySetInnerHTML={{ __html: svg }} />
}
