import type { CSSProperties } from 'react'
import data from '../generated/settings-data.generated.json'
import { steadyAccentVariables } from './theme-accent'
import type { SteadyAccentOptions } from './theme-accent'

export type SteadyFontFace = { family: string; fullName: string; postscriptName: string }
export type SteadyFontFamily = { value: string; label: string; faces?: readonly SteadyFontFace[] }
export type SteadyChromeTheme = {
  presetId?: string; palette?: Partial<Record<'blue' | 'red' | 'green' | 'orange' | 'purple' | 'yellow', string>>
  accent: string; accentSource?: 'chatgpt' | 'custom'; surface: string; ink: string; contrast: number; opaqueWindows: boolean
  fonts: { ui: string | null; code: string | null; content?: string | null; uiFace?: SteadyFontFace; codeFace?: SteadyFontFace; contentFace?: SteadyFontFace }
  semanticColors: { diffAdded: string; diffRemoved: string; skill: string }
}
export type SteadyThemeVariant = 'light' | 'dark'
type RGB = { red: number; green: number; blue: number }
const black: RGB = { red: 0, green: 0, blue: 0 }, white: RGB = { red: 255, green: 255, blue: 255 }
export const steadyThemePresets = data.themes
const hex = (value: unknown) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : undefined
const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value))
const rgb = (color: string): RGB => ({ red: parseInt(color.slice(1, 3), 16), green: parseInt(color.slice(3, 5), 16), blue: parseInt(color.slice(5, 7), 16) })
const mix = (from: RGB, to: RGB, ratio: number): RGB => ({ red: Math.round(from.red + (to.red - from.red) * clamp(ratio)), green: Math.round(from.green + (to.green - from.green) * clamp(ratio)), blue: Math.round(from.blue + (to.blue - from.blue) * clamp(ratio)) })
const cssRgb = (color: RGB) => `rgb(${color.red}, ${color.green}, ${color.blue})`
const cssHex = (color: RGB) => '#' + [color.red, color.green, color.blue].map(channel => channel.toString(16).padStart(2, '0')).join('')
const alpha = (color: RGB, opacity: number) => `rgba(${color.red}, ${color.green}, ${color.blue}, ${clamp(opacity).toFixed(3).replace(/0+$/, '').replace(/\.$/, '')})`
const blend = (from: RGB, to: RGB, ratio: number) => cssHex(mix(from, to, ratio))
function luminance(color: RGB) {
  const linear = (channel: number) => channel / 255 <= .04045 ? channel / 255 / 12.92 : ((channel / 255 + .055) / 1.055) ** 2.4
  return .2126 * linear(color.red) + .7152 * linear(color.green) + .0722 * linear(color.blue)
}
function onAccent(color: RGB) {
  if (color.blue > color.red && color.blue > color.green) {
    const delta = color.blue - Math.min(color.red, color.green), hue = ((color.red - color.green) / delta + 4) * 60
    if ((delta / color.blue >= .8 && hue >= 205 && hue <= 212) || (delta / color.blue >= .6 && hue >= 218 && hue <= 233 && luminance(color) <= .21)) return white
  }
  return luminance(color) > .179 ? black : white
}

/** Normalize chrome theme values: six-digit hex colors and contrast clamped to 0–100. */
export function normalizeSteadyTheme(value: Partial<SteadyChromeTheme> | undefined, variant: SteadyThemeVariant): SteadyChromeTheme {
  const base = data.defaults[variant]
  const fonts: SteadyChromeTheme['fonts'] = { code: value?.fonts?.code?.trim() || null, ui: value?.fonts?.ui?.trim() || null }
  if (fonts.code && value?.fonts?.codeFace) fonts.codeFace = value.fonts.codeFace
  if (fonts.ui && value?.fonts?.uiFace) fonts.uiFace = value.fonts.uiFace
  if (value?.fonts?.content != null) fonts.content = value.fonts.content.trim() || null
  if (fonts.content && value?.fonts?.contentFace) fonts.contentFace = value.fonts.contentFace
  return {
    ...(value?.presetId ? { presetId: value.presetId } : {}),
    ...(value?.palette ? { palette: Object.fromEntries(Object.entries(value.palette).filter(([,color]) => hex(color))) } : {}),
    accent: hex(value?.accent) ?? base.accent, accentSource: value?.accentSource ?? (!value || value.contrast === base.contrast && value.ink === base.ink && value.surface === base.surface && value.accent === base.accent ? 'chatgpt' : undefined),
    contrast: value?.contrast == null || Number.isNaN(value.contrast) ? base.contrast : clamp(Math.round(value.contrast), 0, 100),
    fonts, ink: hex(value?.ink) ?? base.ink, opaqueWindows: value?.opaqueWindows ?? base.opaqueWindows,
    semanticColors: { diffAdded: hex(value?.semanticColors?.diffAdded) ?? base.semanticColors.diffAdded, diffRemoved: hex(value?.semanticColors?.diffRemoved) ?? base.semanticColors.diffRemoved, skill: hex(value?.semanticColors?.skill) ?? base.semanticColors.skill },
    surface: hex(value?.surface) ?? base.surface,
  }
}
export function getSteadyThemePreset(id: string, variant: SteadyThemeVariant) {
  const preset = (data.themes[id as keyof typeof data.themes] as Partial<Record<SteadyThemeVariant, { accent?: string; surface?: string; ink?: string; semanticColors?: Partial<SteadyChromeTheme['semanticColors']> }>> | undefined)?.[variant]
  return normalizeSteadyTheme(preset ? { ...preset, presetId: id, accentSource: 'custom', semanticColors: { ...data.defaults[variant].semanticColors, ...preset.semanticColors } } : undefined, variant)
}
export function resetSteadyAdvancedTheme(value: Partial<SteadyChromeTheme> | undefined, variant: SteadyThemeVariant, backdropSupported = true): SteadyChromeTheme {
  const theme = normalizeSteadyTheme(value, variant), defaults = normalizeSteadyTheme(undefined, variant)
  return normalizeSteadyTheme({ ...theme, contrast: defaults.contrast, ...(backdropSupported ? { opaqueWindows: defaults.opaqueWindows } : {}), fonts: { ui: theme.fonts.ui, code: null, content: null } }, variant)
}
export function steadyFontFamily(face: SteadyFontFace) {
  return `Codex selected ${face.postscriptName}`
}
function cssFontFamilies(value:string){
  const families:string[]=[]
  let quote:string|null=null,start=0
  for(let index=0;index<value.length;index++){
    const letter=value[index]
    if(letter==='\\'){index++;continue}
    if(quote!==null){if(letter===quote)quote=null}
    else if(letter==='"'||letter==="'")quote=letter
    else if(letter===','){families.push(value.slice(start,index).trim());start=index+1}
  }
  families.push(value.slice(start).trim())
  return families
}
/** lPBr.getThemeFontFamilyValue: preserve CSS lists and only select a matching face. */
export function steadyFontFamilyValue(value:string|null|undefined,face?:SteadyFontFace){
  if(value==null)return value
  const first=cssFontFamilies(value)[0].replace(/^["']|["']$/g,'').replace(/\\(.)/gsu,'$1')
  if(face&&first&&first.toLowerCase()===face.family.toLowerCase())return `${JSON.stringify(steadyFontFamily(face))}, ${value}`
  return value
}
/** Append the generic monospace fallback for terminal font stacks rather than the UI code stack. */
export function steadyTerminalFontFamily(value:string|null|undefined,face?:SteadyFontFace){
  const family=steadyFontFamilyValue(value,face)?.trim()
  if(!family)return 'monospace'
  return cssFontFamilies(family).some(value=>value.toLowerCase()==='monospace')?family:`${family}, monospace`
}
export function exportSteadyTheme(theme: SteadyChromeTheme, variant: SteadyThemeVariant, codeThemeId = 'codex') {
  return 'codex-theme-v1:' + JSON.stringify({ codeThemeId, theme: normalizeSteadyTheme(theme, variant), variant })
}
export function importSteadyTheme(value: string, expectedVariant: SteadyThemeVariant): { theme: SteadyChromeTheme; codeThemeId: string } {
  const prefix = 'codex-theme-v1:', input = value.trim()
  if (!input.startsWith(prefix)) throw new Error('主题格式应以 codex-theme-v1: 开头。')
  const payload = input.slice(prefix.length), parsed = JSON.parse(payload.startsWith('{') ? payload : decodeURIComponent(payload))
  if (parsed.variant !== expectedVariant) throw new Error('主题的浅色 / 深色模式不匹配。')
  if (!parsed.theme || typeof parsed.codeThemeId !== 'string' || !parsed.codeThemeId.trim()) throw new Error('主题内容不完整。')
  for (const key of ['accent', 'surface', 'ink'] as const) if (!hex(parsed.theme[key])) throw new Error('颜色必须使用六位十六进制值。')
  if (!Number.isInteger(parsed.theme.contrast) || parsed.theme.contrast < 0 || parsed.theme.contrast > 100) throw new Error('对比度应介于 0 和 100 之间。')
  if (typeof parsed.theme.opaqueWindows !== 'boolean' || !parsed.theme.fonts || typeof parsed.theme.fonts !== 'object') throw new Error('主题的窗口或字体设置无效。')
  for (const key of ['ui', 'code', 'content']) {
    const family = parsed.theme.fonts[key], face = parsed.theme.fonts[key + 'Face']
    if (family != null && typeof family !== 'string') throw new Error('字体名称必须是文本。')
    if (face != null && !['family', 'fullName', 'postscriptName'].every(key => typeof face[key] === 'string' && face[key].trim())) throw new Error('字体样式信息不完整。')
  }
  if (parsed.theme.semanticColors != null) for (const key of ['diffAdded', 'diffRemoved', 'skill']) if (parsed.theme.semanticColors[key] != null && !hex(parsed.theme.semanticColors[key])) throw new Error('语义颜色必须使用六位十六进制值。')
  return { theme: normalizeSteadyTheme(parsed.theme, expectedVariant), codeThemeId: parsed.codeThemeId }
}

/** Resolve Studio chrome theme color roles and contrast interpolation formulas. */
export function resolveSteadyTheme(value: Partial<SteadyChromeTheme> | undefined, variant: SteadyThemeVariant) {
  const theme = normalizeSteadyTheme(value, variant), light = variant === 'light', baseline = light ? 45 : 60
  const shifted = theme.contrast / 100 + ((theme.contrast - baseline) / 60) * .7
  const contrast = theme.contrast <= baseline ? shifted : baseline / 100 + (shifted - baseline / 100) * 2
  const surface = rgb(theme.surface), ink = rgb(theme.ink), accent = rgb(theme.accent)
  const editor = light ? mix(surface, white, .12) : mix(surface, ink, .07)
  const surfaceUnder = blend(surface, light ? ink : black, (light ? .04 : .16) + (theme.contrast - baseline) * (light ? .0012 : .0015))
  const control = light ? mix(surface, white, .09 + .04 * contrast) : mix(surface, ink, .06 + .05 * contrast)
  const elevatedPrimary = light ? mix(surface, white, .16 + .12 * contrast) : mix(surface, ink, .08 + .08 * contrast)
  const elevatedSecondary = light ? mix(surface, white, .08 + .08 * contrast) : undefined
  const accentInk = light ? accent : mix(accent, white, .3 + .15 * contrast)
  const buttonPrimary = light ? theme.ink : cssRgb(mix(surface, black, .38 + .12 * contrast))
  const defaultDark = data.defaults.dark
  const isDefaultDark = theme.accent === defaultDark.accent && theme.contrast === defaultDark.contrast && theme.ink === defaultDark.ink && theme.surface === defaultDark.surface && theme.opaqueWindows === defaultDark.opaqueWindows && theme.fonts.ui === null && theme.fonts.code === null && theme.fonts.uiFace == null && theme.fonts.codeFace == null && theme.fonts.content == null && theme.fonts.contentFace == null && theme.semanticColors.diffAdded === defaultDark.semanticColors.diffAdded && theme.semanticColors.diffRemoved === defaultDark.semanticColors.diffRemoved
  const roles = {
    accentBackground: blend(light ? surface : black, accent, light ? .11 + .04 * contrast : .2 + .08 * contrast),
    accentBackgroundActive: blend(light ? surface : black, accent, light ? .13 + .05 * contrast : .22 + .12 * contrast),
    accentBackgroundHover: blend(light ? surface : black, accent, light ? .12 + .045 * contrast : .21 + .1 * contrast),
    border: alpha(ink, .06 + .04 * contrast), borderHeavy: alpha(ink, light ? .09 + .06 * contrast : .12 + .06 * contrast),
    borderLight: alpha(ink, light ? .04 + .02 * contrast : .03 + .02 * contrast), borderFocus: light ? theme.accent : alpha(accentInk, .7 + .1 * contrast),
    buttonPrimaryBackground: buttonPrimary, buttonPrimaryBackgroundActive: alpha(ink, light ? .1 + .12 * contrast : .07 + .05 * contrast),
    buttonPrimaryBackgroundHover: alpha(ink, light ? .05 + .06 * contrast : .04 + .03 * contrast), buttonPrimaryBackgroundInactive: alpha(ink, light ? .18 + .14 * contrast : .02 + .02 * contrast),
    buttonSecondaryBackground: alpha(ink, .04 + .02 * contrast), buttonSecondaryBackgroundActive: alpha(ink, light ? .03 + .02 * contrast : .09 + .05 * contrast),
    buttonSecondaryBackgroundHover: alpha(ink, light ? .04 + .03 * contrast : .06 + .03 * contrast), buttonSecondaryBackgroundInactive: alpha(ink, light ? .01 + .02 * contrast : .02 + .03 * contrast),
    buttonTertiaryBackground: alpha(ink, light ? 0 : .02 + .015 * contrast), buttonTertiaryBackgroundActive: alpha(ink, light ? .16 + .08 * contrast : .07 + .05 * contrast), buttonTertiaryBackgroundHover: alpha(ink, light ? .08 + .04 * contrast : .05 + .03 * contrast),
    controlBackground: alpha(control, .96), controlBackgroundOpaque: cssRgb(control),
    elevatedPrimary: alpha(elevatedPrimary, .96), elevatedPrimaryOpaque: cssRgb(elevatedPrimary),
    elevatedSecondary: elevatedSecondary ? alpha(elevatedSecondary, .96) : alpha(ink, .02 + .02 * contrast),
    elevatedSecondaryOpaque: elevatedSecondary ? cssRgb(elevatedSecondary) : blend(surface, ink, .04 + .05 * contrast),
    elevatedTertiaryOpaque: elevatedSecondary ? blend(elevatedSecondary, ink, .04 + .02 * contrast) : cssRgb(editor),
    iconAccent: light ? theme.accent : cssRgb(accentInk), iconPrimary: light ? theme.ink : alpha(ink, .82 + .14 * contrast),
    iconSecondary: alpha(ink, .65 + .1 * contrast), iconTertiary: alpha(ink, .45 + .1 * contrast), simpleScrim: alpha(light ? black : ink, .08 + .04 * contrast),
    textAccent: light ? theme.accent : cssRgb(accentInk), textButtonPrimary: light ? theme.surface : buttonPrimary,
    textButtonSecondary: light ? theme.ink : blend(ink, surface, .7 + .1 * contrast), textButtonTertiary: alpha(ink, .45 + .1 * contrast),
    textForeground: !light && isDefaultDark ? 'var(--gray-fixed-150)' : theme.ink,
    textForegroundSecondary: alpha(ink, .65 + .1 * contrast), textForegroundTertiary: alpha(ink, light ? .45 + .1 * contrast : .42 + .13 * contrast),
  }
  return { theme, roles, surfaceUnder, editor: cssRgb(editor), panel: blend(surface, light ? white : ink, (light ? .18 : .03) + contrast * (light ? .008 : .03)), menu: cssHex(mix(surface, ink, .02 + .02 * contrast)), onAccent: cssRgb(onAccent(accent)) }
}

/** Emit CSS custom properties so default themes, custom themes, and React portals share one token graph. */
export function steadyChromeThemeVariables(value: Partial<SteadyChromeTheme> | undefined, variant: SteadyThemeVariant): Record<string, string> {
  const resolved = resolveSteadyTheme(value, variant), { roles, theme } = resolved
  const variables: Record<string, string> = {
    '--color-background-composer-primary': 'var(--color-background-primary-solid)', '--color-text-composer-primary': 'var(--color-text-primary-solid)',
    '--color-background-user-message': 'color-mix(in oklab, var(--color-text) 5%, transparent)', '--color-text-user-message': 'var(--color-text)',
    '--color-background-text-selection': 'var(--app-color-background-accent-active)', '--color-background-attribution-highlight': 'var(--app-color-background-accent-active)',
    '--codex-base-accent': theme.accent,
    '--codex-base-contrast': String(theme.contrast), '--codex-base-ink': theme.ink, '--codex-base-surface': theme.surface,
    '--app-color-background-application-menu': resolved.menu,
    '--color-background-callout-surface': roles.elevatedPrimary,
    '--color-background-control-opaque': roles.controlBackgroundOpaque,
    '--color-background-composer-action-bar': variant === 'light' ? resolved.surfaceUnder : roles.elevatedSecondaryOpaque,
    '--app-color-background-editor-opaque': resolved.editor,
    '--color-background-mode-toggle-track': variant === 'light' ? resolved.surfaceUnder : roles.buttonTertiaryBackgroundHover,
    '--color-background-mode-toggle-selected': variant === 'dark' ? roles.controlBackgroundOpaque : `color-mix(in oklab, ${roles.controlBackground} 90%, transparent)`,
    '--color-background-panel': resolved.panel,
    '--app-color-background-surface': theme.surface, '--app-color-background-surface-under': resolved.surfaceUnder,
    '--app-color-border-application-menu-separator': variant === 'dark' ? blend(rgb(resolved.menu), rgb(theme.ink), .28) : roles.borderHeavy,
    '--color-border-mode-toggle-selected': roles.border,
    '--app-color-decoration-added': theme.semanticColors.diffAdded, '--app-color-decoration-deleted': theme.semanticColors.diffRemoved,
    '--app-color-editor-added': alpha(rgb(theme.semanticColors.diffAdded), variant === 'light' ? .15 : .23),
    '--app-color-editor-deleted': alpha(rgb(theme.semanticColors.diffRemoved), variant === 'light' ? .15 : .23),
    '--app-color-text-on-accent': resolved.onAccent,
    '--app-color-foreground-application-menu': variant === 'dark' ? blend(rgb(resolved.menu), rgb(theme.ink), .875) : roles.textForeground,
    '--color-text-mode-toggle-inactive': `color-mix(in oklab, ${roles.textForeground} 80%, transparent)`,
    '--shadow-mode-toggle-selected': 'var(--shadow-md)',
  }
  for (const [name, color] of Object.entries(roles)) {
    let suffix = name.replace(/[A-Z]/g, letter => '-' + letter.toLowerCase())
    if (name.startsWith('accentBackground')) suffix = 'background-accent' + suffix.slice('accent-background'.length)
    else if (name.startsWith('button')) suffix = 'background-' + suffix.replace('-background', '')
    else if (name.startsWith('controlBackground')) suffix = 'background-control' + suffix.slice('control-background'.length)
    else if (name.startsWith('elevated')) suffix = 'background-' + suffix
    else if (name === 'simpleScrim') suffix = 'simple-scrim'
    // Opaque control is named outside the app-color namespace in the original.
    if (name !== 'controlBackgroundOpaque') variables['--app-color-' + suffix] = color
  }
  return variables
}

export type SteadyTypography = { uiSize?: number; codeSize?: number; fontSmoothing?: boolean }
/** Compute scaled typography variables; UI size stays independent of viewport width. */
export function steadyTypographyStyle({ uiSize = 14, codeSize = 12, fontSmoothing = true }: SteadyTypography = {}): CSSProperties {
  const ui = Number.isFinite(uiSize) ? clamp(uiSize, 11, 16) : 14
  const code = Number.isFinite(codeSize) ? clamp(codeSize, 8, 24) : 12
  const scale = { '4xl': 72, '3xl': 48, '2xl': 36, xl: 28, lg: 16, base: 14, sm: 13, xs: 12, 'dynamic-isle-row': 14, 'heading-lg': 24, 'heading-app': 28, 'heading-md': 20, 'heading-sm': 18 }
  return { ...Object.fromEntries(Object.entries(scale).map(([name, size]) => ['--text-' + name, `${Math.round(size * ui / 14)}px`])), '--font-ui-size': `${ui}px`, '--font-code-size': `${code}px`, WebkitFontSmoothing: fontSmoothing ? 'antialiased' : 'auto' } as CSSProperties
}

export function steadyChromeThemeStyle(value: Partial<SteadyChromeTheme> | undefined, variant: SteadyThemeVariant, options: SteadyAccentOptions = {}): CSSProperties {
  const theme = normalizeSteadyTheme(value, variant)
  const accent = steadyAccentVariables(theme, variant, options, resolveSteadyTheme(theme, variant).surfaceUnder)
  const font = (family: string | null | undefined, face: SteadyFontFace | undefined, fallback: string) =>
    (family ? `${steadyFontFamilyValue(family,face)}, ` : '') + `var(${fallback})`
  return { ...steadyChromeThemeVariables({ ...theme, accent: accent.effectiveAccent }, variant), ...accent.variables,
    '--app-color-text-secondary': 'initial', '--app-color-text-primary-solid': 'initial',
    '--font-ui-family': font(theme.fonts.ui, theme.fonts.uiFace, '--font-sans-default'),
    '--font-code-family': font(theme.fonts.code, theme.fonts.codeFace, '--font-mono-default'),
    // Terminal font fallback stays distinct from editor/code CSS.
    '--cx-terminal-font-family': steadyTerminalFontFamily(theme.fonts.code,theme.fonts.codeFace),
    '--codex-content-font-family': font(theme.fonts.content, theme.fonts.contentFace, '--font-sans'),
  } as CSSProperties
}
