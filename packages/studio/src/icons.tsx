import { IconGlyph } from './tokens/icon-glyph'
import type { ComponentProps } from 'react'
import {
  steadyIconAssets,
  steadyIconList,
  steadyIconSource,
  type SteadyIconResource,
} from './tokens/icon-registry'

export type { SteadyIconResource }

export const steadyIcons: readonly SteadyIconResource[] = steadyIconList
export { steadyIconSource }
const byName = new Map(steadyIcons.map((icon) => [icon.name, icon]))

export function getSteadyIconSvg(name: string): string | undefined {
  const icon = byName.get(name)
  if (!icon) return undefined
  const svg = steadyIconAssets[icon.asset].svg
  return /<svg\b[^>]*\bxmlns=/.test(svg) ? svg : svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"')
}

export function isSteadyIconMonochrome(icon: SteadyIconResource) {
  return steadyIconAssets[icon.asset].monochrome
}

export function SteadyIcon({ name, ...props }: Omit<ComponentProps<'span'>, 'children' | 'dangerouslySetInnerHTML'> & {
  name: string; size?: number; title?: string
}) {
  const icon = byName.get(name)
  return <IconGlyph {...props} asset={icon && steadyIconAssets[icon.asset]} />
}

// Short public names share the implementations and types of the original exports.
export {
  type SteadyIconResource as IconResource,
  steadyIcons as icons,
  steadyIconSource as iconSource,
  getSteadyIconSvg as getIconSvg,
  isSteadyIconMonochrome as isIconMonochrome,
  SteadyIcon as Icon,
}
