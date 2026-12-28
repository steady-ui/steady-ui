import { codeToTokens, isSupportedLanguage, tokenNames } from '@pierre/highlights'
import hljs from 'highlight.js/lib/core'
import type { Language } from 'highlight.js'
import bash from 'highlight.js/lib/languages/bash'
import c from 'highlight.js/lib/languages/c'
import cpp from 'highlight.js/lib/languages/cpp'
import css from 'highlight.js/lib/languages/css'
import diff from 'highlight.js/lib/languages/diff'
import dockerfile from 'highlight.js/lib/languages/dockerfile'
import go from 'highlight.js/lib/languages/go'
import graphql from 'highlight.js/lib/languages/graphql'
import java from 'highlight.js/lib/languages/java'
import javascript from 'highlight.js/lib/languages/javascript'
import json from 'highlight.js/lib/languages/json'
import lisp from 'highlight.js/lib/languages/lisp'
import markdown from 'highlight.js/lib/languages/markdown'
import mathematica from 'highlight.js/lib/languages/mathematica'
import plaintext from 'highlight.js/lib/languages/plaintext'
import python from 'highlight.js/lib/languages/python'
import rust from 'highlight.js/lib/languages/rust'
import scss from 'highlight.js/lib/languages/scss'
import shell from 'highlight.js/lib/languages/shell'
import sql from 'highlight.js/lib/languages/sql'
import typescript from 'highlight.js/lib/languages/typescript'
import xml from 'highlight.js/lib/languages/xml'
import yaml from 'highlight.js/lib/languages/yaml'
import source from '../generated/code-highlighting.generated.json'
import { pendingSteadyCodeLanguages } from './code-language-registry'
import { codexTSRX } from './code-language-tsrx'

export { registerSteadyCodeLanguage } from './code-language-registry'

const highlighter = hljs.newInstance()
for (const [name, grammar] of Object.entries({
  plaintext, javascript, typescript, json, bash, shell, python, css, scss, xml,
  sql, go, rust, yaml, markdown, diff, java, c, cpp, dockerfile, graphql, lisp, mathematica, tsrx: codexTSRX,
})) highlighter.registerLanguage(name, grammar)
for (const [languageName, names] of Object.entries({
  javascript: ['threejs'], lisp: ['commonlisp'], mathematica: ['wolfram'],
  typescript: ['recharts'], xml: ['vue'],
})) highlighter.registerAliases(names, { languageName })

const customLanguages = new WeakSet<Language>()
const cache = new Map<string, { html: string; size: number }>()
let cacheSize = 0

const aliases: Record<string, string> = source.aliases
const classes: Record<string, string> = source.tokenClasses
function tokenClass(name: string): string | undefined {
  return classes[name] ?? (name.includes('.') ? tokenClass(name.slice(0, name.lastIndexOf('.'))) : undefined)
}
const colors = new Map(tokenNames.map(name => [`var(--hls-${name.replace(/[._]/g, '-')})`, tokenClass(name)]))
const escape = (text: string) => text.replace(/[&<>"']/g, value => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[value]!)
/** UFQA token-class adapter. Only the independent highlighter generates HTML. */
export function highlightSteadyCode(text: string, language?: string): string {
  if (pendingSteadyCodeLanguages.size) {
    for (const [name, grammar] of pendingSteadyCodeLanguages) {
      highlighter.registerLanguage(name, grammar)
      const registered = highlighter.getLanguage(name)
      if (registered) customLanguages.add(registered)
    }
    pendingSteadyCodeLanguages.clear()
    cache.clear()
    cacheSize = 0
  }
  const requested = language?.trim().toLowerCase()
  const key = `${requested || ''}\0${text}`, cached = cache.get(key)
  if (cached) { cache.delete(key); cache.set(key, cached); return cached.html }
  const detected = !requested ? highlighter.highlightAuto(text, source.languages.filter(name => highlighter.getLanguage(name))) : undefined
  const resolved = requested || detected?.language || 'plaintext'
  const grammar = highlighter.getLanguage(resolved)
  const normalized = aliases[resolved] ?? resolved
  let result: string | undefined
  if (grammar && resolved !== 'tsrx' && grammar !== highlighter.getLanguage('plaintext') &&
    !customLanguages.has(grammar) && isSupportedLanguage(normalized)) {
   try {
    const { tokens } = codeToTokens(text, { lang: normalized, theme: { name: 'codex-code-classes', appearance: 'dark', cssVariables: true, style: {} } })
    const html: string[] = []
    let offset = 0
    for (const line of tokens) for (const token of line) {
      html.push(escape(text.slice(offset, token.offset)))
      const value = escape(token.content), name = token.color ? colors.get(token.color) : undefined
      html.push(name ? `<span class="${name}">${value}</span>` : value)
      offset = token.offset + token.content.length
    }
    html.push(escape(text.slice(offset)))
    result = html.join('')
   } catch { /* cVab preserves Highlight.js as the renderer fallback. */ }
  }
  result ??= detected?.value ?? highlighter.highlight(text, { language: grammar ? resolved : 'plaintext' }).value
  const size = 2 * (key.length + text.length + result.length + resolved.length) + 128
  if (size <= 1048576) {
    while (cache.size >= 100 || cacheSize + size > 4194304) { const oldest = cache.keys().next().value!; cacheSize -= cache.get(oldest)!.size; cache.delete(oldest) }
    cache.set(key, { html: result, size }); cacheSize += size
  }
  return result
}
