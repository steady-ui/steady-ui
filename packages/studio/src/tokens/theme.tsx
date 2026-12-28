import { createContext, useContext, useEffect } from 'react'
import type { CSSProperties, HTMLAttributes } from 'react'
import './tokens.css'
import { steadyChromeThemeStyle, steadyFontFamily, steadyTypographyStyle } from './theme-model'
import type { SteadyChromeTheme, SteadyTypography } from './theme-model'
import type { SteadyAccentOptions } from './theme-accent'

export type SteadyThemeMode = 'light' | 'dark'
export type SteadyThemePreset = 'studio'
const ThemeContext = createContext<{ mode: SteadyThemeMode; stylePreset: SteadyThemePreset; preset: string; windowType:'electron'|'browser'; variables: CSSProperties; lang?: string; motion?: string; density?: string } | undefined>(undefined)

/** Explicit local themes also reach React portals; existing .cx-theme/.dark hosts still work. */
export function SteadyTheme({ theme = 'light', preset = 'studio', windowType='electron', chromeTheme, typography, accountAccent, coloredUserMessages, className = '', style, ...props }: HTMLAttributes<HTMLDivElement> & SteadyAccentOptions & { theme?: SteadyThemeMode; preset?: SteadyThemePreset; windowType?:'electron'|'browser'; chromeTheme?: Partial<SteadyChromeTheme>; typography?: SteadyTypography }) {
  const hostType=(props as {'data-codex-window-type'?:string})['data-codex-window-type']==='browser'?'browser':windowType
  const themeStyle = { ...steadyChromeThemeStyle(chromeTheme, theme, { accountAccent, coloredUserMessages }), ...steadyTypographyStyle(typography), '--theme-variant': theme, ...style }
  const variables = Object.fromEntries(Object.entries(themeStyle).filter(([key]) => key.startsWith('--') || key === 'WebkitFontSmoothing')) as CSSProperties
  useEffect(() => {
    if (typeof FontFace === 'undefined') return
    const loaded: FontFace[] = [], faces = [chromeTheme?.fonts?.uiFace, chromeTheme?.fonts?.codeFace, chromeTheme?.fonts?.contentFace]
    let disposed = false
    for (const face of faces) if (face) {
      const font = new FontFace(steadyFontFamily(face), [...new Set([face.postscriptName,face.fullName])].map(name=>`local(${JSON.stringify(name)})`).join(','))
      font.load().then(value => { if (!disposed) { document.fonts.add(value); loaded.push(value) } }).catch(() => { /* Keep the supplied family as the CSS fallback when this machine lacks a face. */ })
    }
    return () => { disposed = true; for (const font of loaded) document.fonts.delete(font) }
  }, [chromeTheme?.fonts?.uiFace, chromeTheme?.fonts?.codeFace, chromeTheme?.fonts?.contentFace])
  const scope = props as { 'data-cx-motion'?: string; 'data-cx-density'?: string }
  return <ThemeContext.Provider value={{ mode: theme, stylePreset: preset, preset: chromeTheme?.presetId ?? 'codex', windowType:hostType, variables, lang: props.lang, motion: scope['data-cx-motion'], density: scope['data-cx-density'] }}>
    <div data-codex-window-type={hostType} data-codex-os="darwin" {...props} data-theme={theme} data-preset={preset} data-appearance-preset={chromeTheme?.presetId ?? 'codex'} data-custom-theme={chromeTheme ? 'true' : undefined} className={`cx-theme ${theme === 'dark' ? 'dark' : ''} ${className}`}
      style={{ colorScheme: theme, ...themeStyle }} />
  </ThemeContext.Provider>
}

/** Internal portal adapter. An absent provider preserves the gallery's document theme. */
export function useSteadyPortalTheme() {
  const context = useContext(ThemeContext), theme = context?.mode
  return { lang: context?.lang, 'data-cx-motion': context?.motion, 'data-cx-density': context?.density, 'data-codex-window-type': context?.windowType??'electron', 'data-codex-os': 'darwin', 'data-theme': theme, 'data-preset': context?.stylePreset ?? 'studio', 'data-appearance-preset': context?.preset, className: `cx-theme${theme === 'dark' ? ' dark' : ''}`, style: theme ? { colorScheme: theme, ...context?.variables } as CSSProperties : undefined }
}
