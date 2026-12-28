import { chinese, english, message, type SteadyMessages } from './control-messages'

/** Provide regional overrides without registering any process-global state. */
export type SteadyLocalePack = {
  readonly locale: string
  readonly fallback?: 'zh-CN' | 'en-US'
  readonly messages?: Readonly<Partial<SteadyMessages>>
  /** English source phrases, listed in @steady-ui/studio/labels.json. */
  readonly labels?: Readonly<Record<string, string>>
}

export const zhCN = Object.freeze({ locale: 'zh-CN', messages: chinese })
export const enUS = Object.freeze({ locale: 'en-US', messages: english })

function variables(template: string) {
  return [...new Set(template.match(/\{\w+\}/g))].sort().join(' ')
}

export function defineLocale(pack: SteadyLocalePack): SteadyLocalePack {
  const [locale] = Intl.getCanonicalLocales(pack.locale)
  if (!locale) throw new RangeError('Missing locale')
  for (const [key, value] of Object.entries(pack.messages ?? {})) {
    // Quarter labels accept either localized month names or numeric endpoints.
    const name = key as keyof SteadyMessages
    if (!Object.hasOwn(english, key) || typeof value !== 'string' ||
        (variables(value) !== variables(english[name]) && variables(value) !== variables(chinese[name]))) {
      throw new TypeError('Invalid message or placeholders in ' + locale + ' / ' + key)
    }
  }
  for (const [key, value] of Object.entries(pack.labels ?? {})) {
    if (variables(key) !== variables(value)) throw new TypeError('Invalid placeholders in ' + locale + ' / ' + key)
  }
  return Object.freeze({ locale, fallback: pack.fallback, messages: Object.freeze({ ...pack.messages }), labels: Object.freeze({ ...pack.labels }) })
}

// Resolve the requested locale independently from Intl formatting. Merge from
// least to most specific, preserving registration order within the same tag.
export function resolveLocale(locale: string, packs: readonly SteadyLocalePack[]) {
  const tag = new Intl.Locale(locale)
  const levels = [tag.language, tag.script && tag.language + '-' + tag.script, tag.baseName, tag.toString()]
  const matching = [...new Set(levels)].flatMap(level => packs.filter(pack => pack.locale === level))
  const fallback = matching.reduce<SteadyLocalePack["fallback"]>((prev, pack) => pack.fallback ?? prev, undefined)
  const useEnglish = fallback ? fallback === 'en-US' : tag.language === 'en' || (matching.length > 0 && tag.language !== 'zh')
  const messages = { ...(useEnglish ? english : chinese) }
  const labels: Record<string, string> = Object.create(null)
  for (const pack of matching) {
    Object.assign(messages, pack.messages)
    Object.assign(labels, pack.labels)
  }
  const translate = Object.assign((en: string, zh: string, values?: Record<string, string | number>) => {
    const template = labels[en] ?? (useEnglish ? en : zh)
    return values ? message(template, values) : template
  }, { english: useEnglish })
  return { locale, messages, translate }
}
