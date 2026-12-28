import { accounts } from '../generated/theme-accounts.generated.json'
import presets from '../generated/settings-data.generated.json'
import type { SteadyChromeTheme, SteadyThemeVariant } from './theme-model'
import {steadyContentColorVariables} from './theme-content-colors'

// Public declarations must not depend on the build-time JSON asset.
export type SteadyAccountAccent = 'default' | 'blue' | 'green' | 'yellow' | 'pink' | 'orange' | 'purple' | 'black'
export type SteadyAccentOptions = { accountAccent?: SteadyAccountAccent; coloredUserMessages?: boolean }
type RGB = { red: number; green: number; blue: number }
type AccentContext = { accent: string; surface: string; foreground: string }
const black = '#000000', white = '#ffffff'
const rgb = (hex: string): RGB => ({ red: parseInt(hex.slice(1,3),16), green: parseInt(hex.slice(3,5),16), blue: parseInt(hex.slice(5,7),16) })
const mix = (from: RGB, to: RGB, ratio: number): RGB => ({ red: from.red + (to.red-from.red)*ratio, green: from.green + (to.green-from.green)*ratio, blue: from.blue + (to.blue-from.blue)*ratio })
const hex = (color: RGB) => '#' + [color.red,color.green,color.blue].map(value => Math.round(value).toString(16).padStart(2,'0')).join('')
const blend = (from: string, to: string, ratio: number) => hex(mix(rgb(from),rgb(to),ratio))
const luminance = ({red,green,blue}: RGB) => {
  const linear = (value: number) => value / 255 <= .04045 ? value / 255 / 12.92 : ((value / 255 + .055) / 1.055) ** 2.4
  return .2126 * linear(red) + .7152 * linear(green) + .0722 * linear(blue)
}
const contrast = (a: string, b: string | RGB) => { const x = luminance(rgb(a))+.05, y = luminance(typeof b === 'string' ? rgb(b) : b)+.05; return Math.max(x,y)/Math.min(x,y) }
/** APCA perceptual contrast calculation, including low-luminance and low-contrast cutoffs. */
function apca(foreground: RGB, background: RGB) {
  const light = ({red,green,blue}: RGB) => { const value=(red/255)**2.4*.2126729+(green/255)**2.4*.7151522+(blue/255)**2.4*.072175; return value >= .022 ? value : value + (.022-value)**1.414 }
  const fg=light(foreground), bg=light(background)
  if (Math.abs(bg-fg)<.0005) return 0
  const value=bg>fg ? (bg**.56-fg**.57)*1.14 : (bg**.65-fg**.62)*1.14
  return Math.abs(value)<.1 ? 0 : (value>0 ? value-.027 : value+.027)*100
}
const perceptualContrast = (a: string, b: string | RGB) => Math.abs(apca(rgb(a),typeof b === 'string' ? rgb(b) : b))
const strongestInk = (background: string) => perceptualContrast(black,background)>perceptualContrast(white,background) ? black : white
const readableInk = (background: string) => { const ink=strongestInk(background); return contrast(ink,background)>=4.5 ? ink : ink===black ? white : black }
const soft = (accent: string) => Object.fromEntries([['','10'],['-hover','17'],['-active','25']].map(([suffix,amount]) => ['--color-background-accent-soft-alpha'+suffix,`color-mix(in srgb, ${accent} ${amount}%, transparent)`]))
const accentAliases: Record<string,string> = {
  '--color-border-accent-outline-hover':'var(--color-text-accent)', '--color-text-accent-ghost':'var(--color-text-accent)', '--color-text-accent-ghost-hover':'var(--color-text-accent-hover)',
  '--color-text-accent-outline':'var(--color-text-accent)', '--color-text-accent-outline-hover':'var(--color-text-accent-hover)',
  '--color-background-accent-ghost-hover':'var(--color-background-accent-soft-alpha-hover)', '--color-background-accent-ghost-active':'var(--color-background-accent-soft-alpha-active)',
  '--color-background-accent-outline-hover':'var(--color-background-accent-soft-alpha-hover)', '--color-background-accent-outline-active':'var(--color-background-accent-soft-alpha-active)',
  '--color-background-accent-soft-alt':'var(--color-background-accent-soft-alpha)', '--color-border-accent-soft-alt':'var(--color-border-accent-outline)', '--color-text-accent-soft-alt':'var(--color-text-accent-soft)',
  '--checkbox-checked-background-color':'var(--color-background-accent-solid)', '--checkbox-checked-mark-color':'var(--color-text-accent-solid)',
  '--switch-track-color-checked':'var(--color-background-accent-solid)', '--switch-thumb-color-checked':'var(--color-text-accent-solid)',
  '--switch-track-color-checked-disabled':'color-mix(in srgb, var(--switch-track-color-checked) 50%, transparent)',
}
function accentText(context: AccentContext, backgrounds: (string | RGB)[]) {
  const wcag=(value:string)=>Math.min(...backgrounds.map(background=>contrast(value,background)))
  const perceptual=(value:string)=>Math.min(...backgrounds.map(background=>perceptualContrast(value,background)))
  const darkened=[.25,.4,.55,.75,1].map(amount=>blend(context.accent,black,amount)), lightened=[.5,.65,.75,.9,1].map(amount=>blend(context.accent,white,amount))
  const candidates=[context.accent,...(perceptual(black)>perceptual(white) ? [...darkened,...lightened] : [...lightened,...darkened]),context.foreground].filter(value=>wcag(value)>=4.5)
  const normal=candidates.find(value=>perceptual(value)>=60) ?? candidates.reduce((best,value)=>perceptual(value)>perceptual(best)?value:best)
  const hover=candidates.slice(candidates.indexOf(normal)+1).find(value=>value!==normal) ?? candidates.find(value=>value!==normal) ?? normal
  return { '--color-text-accent':normal, '--color-text-accent-hover':hover, '--color-ring-accent':contrast(context.accent,context.surface)>=3?context.accent:normal }
}
function accessibleSoft(context: AccentContext) {
  const backgrounds=(accent:string)=>[context.surface,...[.1,.17,.25].map(amount=>mix(rgb(context.surface),rgb(accent),amount))]
  const fill=[context.accent,black].find(value=>contrast(value,context.surface)>=1.1 && [black,white].some(ink=>backgrounds(value).every(background=>contrast(ink,background)>=4.5))) ?? white
  const text=accentText(context,backgrounds(fill)), normal=text['--color-text-accent']
  return { ...text, '--color-text-accent-soft':normal, '--color-border-accent-outline':contrast(context.surface,mix(rgb(context.surface),rgb(context.accent),.45))>=3?`color-mix(in srgb, ${context.accent} 45%, transparent)`:normal, ...soft(fill) }
}
function accessibleSolid(accent:string) {
  let foreground=strongestInk(accent), fill=accent
  const target=luminance(rgb(foreground))<=luminance(rgb(accent))?white:black
  for(let step=1;contrast(foreground,fill)<4.5;step++) fill=blend(accent,target,step/100)
  const nearlyInvisible=perceptualContrast(fill,target)<3
  if(nearlyInvisible && contrast(foreground,blend(fill,foreground,.24))<4.5) foreground=readableInk(fill)
  const hoverInk=nearlyInvisible?foreground:target, mixed=blend(accent,hoverInk,.12), base=mixed!==fill&&contrast(foreground,mixed)>=4.5?accent:fill
  return { '--color-background-accent-solid':fill, '--color-background-accent-solid-hover':blend(base,hoverInk,.12), '--color-background-accent-solid-active':blend(base,hoverInk,.24), '--color-text-accent-solid':foreground }
}
const paletteSteps=[25,50,75,100,200,300,400,500,600,700,800,900,950,1000]
const semanticRoles={info:['blue',500,200],danger:['red',700,500],success:['green',700,400],warning:['orange',700,500],caution:['yellow',700,500],discovery:['purple',700,500]} as const
/** Compute accessible semantic text variables over custom theme surfaces. */
function semanticText(theme:SteadyChromeTheme,variant:SteadyThemeVariant) {
  const surface=rgb(theme.surface), threshold=variant==='light'?{red:239,green:241,blue:199}:{red:52,green:53,blue:65}
  const skip=variant==='light'?surface.red>=threshold.red&&surface.green>=threshold.green&&surface.blue>=threshold.blue:surface.red<=threshold.red&&surface.green<=threshold.green&&surface.blue<=threshold.blue
  const variables:Record<string,string>={}
  if(!theme.palette||skip) return variables
  for(const [role,[family,lightStep,darkStep]] of Object.entries(semanticRoles)) {
    const value=theme.palette[family]; if(!value) continue
    const accent=rgb(value), dark=variant==='dark', step=dark?darkStep:lightStep
    const shade=(level:number)=>level<400?mix(accent,rgb(white),(400-level)/400):mix(accent,rgb(black),(level-400)/625)
    const candidates: (number|'ink'|'black'|'white')[]=[...(dark?paletteSteps.filter(level=>level<=step).reverse():paletteSteps.filter(level=>level>=step)),'ink','black','white']
    let best:number|'ink'|'black'|'white'=step, bestContrast=-1
    for(const candidate of candidates) {
      const foreground=typeof candidate==='number'?shade(candidate):rgb(candidate==='ink'?theme.ink:candidate==='black'?black:white)
      const minimum=Math.min(...[surface,mix(surface,accent,.25)].map(background=>Math.abs(apca(foreground,background))))
      if(minimum>=60) {best=candidate;break}
      if(minimum>bestContrast){best=candidate;bestContrast=minimum}
    }
    variables['--color-text-'+role]=typeof best==='number'?`var(--${family}-${best})`:best==='ink'?hex(rgb(theme.ink)):`var(--${best})`
  }
  return variables
}

/** Compute account accent variables; account selection is an explicit host
 * input and never silently replaces a custom accent or selected preset. */
export function steadyAccentVariables(theme:SteadyChromeTheme,variant:SteadyThemeVariant,options:SteadyAccentOptions={},surfaceUnder:string) {
  const account=theme.accentSource==='chatgpt'&&options.accountAccent ? accounts[variant][options.accountAccent] : undefined
  const preset=(presets.themes as Record<string,Partial<Record<SteadyThemeVariant,Pick<SteadyChromeTheme,'accent'|'surface'|'ink'>>>>)[theme.presetId??'codex']?.[variant] ?? presets.defaults[variant]
  const baseline={...presets.defaults[variant],...preset}, edited=theme.surface!==baseline.surface||theme.ink!==baseline.ink||theme.contrast!==baseline.contrast
  const context={accent:account&&options.accountAccent==='black'?account.palette.submitBackground:account?.palette.accent??theme.accent,surface:theme.surface,foreground:theme.ink}
  let variables:Record<string,string>={ '--color-accent':theme.accent,
    '--sidebar-upgrade-rest-background':'var(--codex-theme-accent-background-subtle)',
    '--sidebar-upgrade-glass-ink':account&&(!options.accountAccent||['default','blue'].includes(options.accountAccent))?'var(--color-text-chat-accent-blue)':'color-mix(in srgb, var(--codex-theme-accent-color) 46%, var(--white))',
    '--app-color-background-card':'initial','--app-color-ads-background-secondary':'initial','--app-color-ads-background-secondary-press':'initial','--app-color-ads-border-medium':'initial','--app-color-ads-text-primary':'initial',
    '--color-image-generation-accent':account&&options.accountAccent==='black'?'var(--color-text)':'var(--color-accent)',
    '--color-image-generation-text':account&&options.accountAccent==='black'?'var(--color-text)':'var(--color-text-accent)',
    '--color-image-generation-foreground':account&&options.accountAccent==='black'?'var(--app-color-background-surface)':'var(--color-text-on-accent)',
  }
  let personalized=false
  if(theme.accentSource!=='chatgpt'&&(theme.accent.toLowerCase()!==baseline.accent.toLowerCase()||(!theme.presetId&&theme.accentSource==='custom'))) {
    Object.assign(variables,{ '--color-accent':context.accent,'--color-text-on-accent':readableInk(context.accent),...accessibleSolid(context.accent),...accentAliases,...accessibleSoft(context) }); personalized=true
  } else if(account && options.accountAccent!=='default') {
    Object.assign(variables,account.variables); personalized=true
    if(edited) Object.assign(variables,accessibleSoft(context))
  } else if(edited) Object.assign(variables,theme.presetId?accessibleSoft(context):accentText(context,[context.surface]))
  if(!account&&theme.presetId&&theme.presetId!=='codex'&&theme.accentSource!=='chatgpt')personalized=true
  if(personalized) Object.assign(variables,{ '--color-button-accent':'var(--color-background-accent-solid)','--color-button-accent-hover':'var(--color-background-accent-solid-hover)','--color-button-accent-active':'var(--color-background-accent-solid-active)','--color-token-on-accent':'var(--color-text-accent-solid)','--legacy-accent-link':'initial' })
  else if(edited)variables['--legacy-accent-link']='var(--color-text-accent)'
  // Without an account palette or personalized accent, action buttons
  // follow the semantic button-accent tokens rather than neutral solid fill.
  if(!account&&!personalized)Object.assign(variables,{'--color-background-accent-action':'var(--color-button-accent)','--color-background-accent-action-hover':'var(--color-button-accent-hover)','--color-background-accent-action-active':'var(--color-button-accent-active)','--color-text-accent-action':'var(--color-token-on-accent)'})
  Object.assign(variables,semanticText(theme,variant))
  Object.assign(variables,steadyContentColorVariables(surfaceUnder,theme.ink,account?.palette.accent??theme.accent,variant,account?options.accountAccent:undefined))
  if(account) {
    const palette=options.coloredUserMessages===false?account.uncoloredPalette:account.palette
    Object.assign(variables,{ '--color-background-composer-primary':palette.submitBackground,'--color-text-composer-primary':palette.submitText,
      '--color-background-user-message':palette.userMessageBackground, '--color-text-user-message':palette.userMessageText,
      '--color-background-text-selection':palette.selection,'--color-background-attribution-highlight':palette.attributionHighlight,
      '--app-color-background-accent':palette.soft,'--app-color-background-accent-active':palette.soft,'--app-color-background-accent-hover':palette.soft,'--app-color-border-focus':palette.accent,'--app-color-icon-accent':palette.text,'--app-color-text-accent':palette.text,
      '--upgrade-promotion-foreground':variant==='light'&&(!options.accountAccent||['default','blue'].includes(options.accountAccent))?'var(--codex-theme-accent-color)':'var(--codex-theme-accent-text)' })
  }
  // The source's contentSurface is surfaceUnder for Electron. Kept as a named
  // bridge input for future media-channel restoration, not a second color table.
  return { variables, effectiveAccent:account?.palette.accent??theme.accent }
}
