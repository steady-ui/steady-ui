import type { LanguageFn, Mode } from 'highlight.js'
import typescript from 'highlight.js/lib/languages/typescript'
type Response = { ignoreMatch: () => void }

/** The release's ymKZ grammar extends TypeScript with JSX and @ control flow.
 * Source: 206026.ab756038be.js, module SHA-256 03357d918c641e672a17418e24af240a55ad8342348a08ab2574717dd31b9ead. */
export const codexTSRX: LanguageFn = highlighter => {
  const base = typescript(highlighter)
  const controlFlow: Mode = { scope: 'keyword', match: /@\{|@(?:if|else|for|empty|switch|case|default|try|pending|catch)\b/, relevance: 0 }
  const expression: Mode = { begin: /\{/, end: /\}/, keywords: base.keywords, contains: ['self', ...base.contains!], relevance: 0 }
  const attributes: Mode = {
    begin: /(?=[\s/>])/, end: /\/?>/, scope: 'tag', relevance: 0,
    'on:begin': (match: RegExpMatchArray, response: Response) => {
      const input = match.input ?? ''; let start = match.index ?? 0
      while (start > 0 && /[\w.:-]/.test(input[start - 1])) start--
      if (!(input[start - 1] === '<' && /[A-Za-z]/.test(input[start] ?? ''))) response.ignoreMatch()
    },
    contains: [expression, { scope: 'attr', match: /[A-Za-z_$][\w$:.-]*/, relevance: 0 }, highlighter.APOS_STRING_MODE, highlighter.QUOTE_STRING_MODE],
  }
  const selfClosingTag: Mode = {
    begin: [/<(?=[A-Za-z])/, /[A-Za-z][\w.:-]*(?=[\s/>])/], beginScope: { 1: 'tag', 2: 'name' }, end: /\/>/, endScope: 'tag', relevance: 0,
    'on:begin': (match: RegExpMatchArray, response: Response) => {
      const input = match.input ?? ''; let depth = 0, quote = ''
      const start = (match.index ?? 0) + match[0].length, end = Math.min(input.length, start + 4096)
      for (let index = start; index < end; index++) {
        const character = input[index]
        if (quote) { if (character === '\\') index++; else if (character === quote) quote = '' }
        else if (character === '"' || character === "'" || character === '`') quote = character
        else if (character === '{') depth++
        else if (character === '}' && depth > 0) depth--
        else if (character === '>' && depth === 0) { if (input[index - 1] !== '/') response.ignoreMatch(); return }
      }
      response.ignoreMatch()
    },
    contains: [{ ...attributes, begin: /\s+/, end: /(?=\/>)/ }],
  }
  const fragment: Mode = { begin: /<>/, end: /<\/>/, beginScope: 'tag', endScope: 'tag', relevance: 0, contains: [] }
  const tag: Mode = {
    begin: [/<(?=[A-Za-z])/, /[A-Za-z][\w.:-]*(?=[\s/>])/], beginScope: { 1: 'tag', 2: 'name' },
    end: [/<\/(?=[A-Za-z])/, /[A-Za-z][\w.:-]*/, /\s*>/], endScope: { 1: 'tag', 2: 'name', 3: 'tag' }, relevance: 0, contains: [],
    'on:begin': (match: RegExpMatchArray, response: Response) => { if (/[\w$]/.test(match.input?.[(match.index ?? 0) - 1] ?? '')) response.ignoreMatch() },
  }
  const nestedTag: Mode = { ...tag, 'on:begin': undefined, contains: [] }
  const extensions: Mode[] = [controlFlow, {
    begin: [/<(?=style[\s>])/, /style(?=[\s>])/], beginScope: { 1: 'tag', 2: 'name' },
    end: [/<\/(?=style\s*>)/, /style/, /\s*>/], endScope: { 1: 'tag', 2: 'name', 3: 'tag' }, relevance: 0,
    contains: [attributes, { begin: /(?!<\/style\s*>)/, end: /(?=<\/style\s*>)/, subLanguage: 'css', relevance: 0,
      'on:begin': (match: RegExpMatchArray, response: Response) => { if (match.input?.[(match.index ?? 0) - 1] !== '>') response.ignoreMatch() } }],
  }, selfClosingTag, fragment, tag, expression]
  const nested = extensions.map(mode => mode === tag ? nestedTag : mode)
  tag.contains = [attributes, ...nested]; nestedTag.contains = tag.contains; fragment.contains = nested
  expression.contains = ['self', ...extensions.filter(mode => mode !== expression), ...base.contains!]
  const baseModes = base.contains!.map(mode => typeof mode !== 'string' && mode.contains?.some(child => typeof child !== 'string' && child.subLanguage === 'xml') ? { ...mode, contains: [...extensions, ...mode.contains] } : mode)
  return { ...base, name: 'TSRX', aliases: [], disableAutodetect: true, contains: [...extensions, ...baseModes] }
}
