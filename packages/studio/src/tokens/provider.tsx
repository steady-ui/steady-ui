import { createContext, useContext, useMemo, useSyncExternalStore, type ComponentProps } from 'react'
import { SteadyTheme, useSteadyPortalTheme } from './theme'
import type { SteadyMessages } from './control-messages'
import { resolveLocale, type SteadyLocalePack } from './locale-pack'
export { defineLocale } from './locale-pack'
export type { SteadyLocalePack, SteadyLocalePack as LocalePack } from './locale-pack'
export type { SteadyMessages } from './control-messages'
import './provider.css'

type Config = ReturnType<typeof resolveLocale> & {
  locales: readonly SteadyLocalePack[]
  timeZone?: string
  currency: string
  density: 'comfortable' | 'compact'
  motion: 'system' | 'reduced'
  portalContainer?: HTMLElement | null
}
const defaults: Config = { ...resolveLocale('zh-CN', []), locales: [], currency: 'CNY', density: 'comfortable', motion: 'system' }
const Context = createContext(defaults)
export const useSteadyConfig = () => useContext(Context)

export function useSteadyFormat() {
  const { locale, timeZone, currency } = useSteadyConfig()
  return useMemo(() => {
    const number = new Intl.NumberFormat(locale)
    const money = new Intl.NumberFormat(locale, { style: 'currency', currency })
    const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 })
    const date = new Intl.DateTimeFormat(locale, { timeZone })
    return { number: number.format, currency: money.format, percent: percent.format, date: date.format }
  }, [locale, timeZone, currency])
}

export type SteadyProviderProps = ComponentProps<typeof SteadyTheme> & Partial<Omit<Config, 'messages' | 'translate'>> & {
  messages?: Partial<SteadyMessages>
}

// A CSS-only .dark host may switch without rerendering its React subtree.
const readHostDark = () => document.documentElement.classList.contains('dark')
const noHostDark = () => false
const noSubscription = () => () => {}
function subscribeHostTheme(update: () => void) {
  const observer = new MutationObserver(update)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  return () => observer.disconnect()
}

export function SteadyProvider({ locale, locales, timeZone, currency, density, motion, portalContainer, messages, theme, ...props }: SteadyProviderProps) {
  const parent = useSteadyConfig()
  const host = useSteadyPortalTheme()
  const mode = theme ?? host['data-theme']
  const hostDark = useSyncExternalStore(mode ? noSubscription : subscribeHostTheme, mode ? noHostDark : readHostDark, noHostDark)
  const value = useMemo<Config>(() => {
    const packs = locales?.length ? [...parent.locales, ...locales] : parent.locales
    const language = locale ?? parent.locale
    const active = language === parent.locale && packs === parent.locales ? parent : resolveLocale(language, packs)
    return {
      locale: active.locale, locales: packs, translate: active.translate,
      currency: currency ?? parent.currency, timeZone: timeZone ?? parent.timeZone,
      density: density ?? parent.density, motion: motion ?? parent.motion,
      portalContainer: portalContainer === undefined ? parent.portalContainer : portalContainer,
      messages: messages ? { ...active.messages, ...messages } : active.messages,
    }
  }, [parent, locale, locales, timeZone, currency, density, motion, messages, portalContainer])
  return <Context.Provider value={value}>
    <SteadyTheme theme={mode ?? (hostDark ? 'dark' : 'light')} windowType={host['data-codex-window-type']}
      lang={value.locale} data-cx-motion={value.motion} data-cx-density={value.density} {...props} />
  </Context.Provider>
}

export { SteadyProvider as Provider, useSteadyConfig as useConfig, useSteadyFormat as useFormat }
export type { SteadyProviderProps as ProviderProps, SteadyMessages as Messages }
