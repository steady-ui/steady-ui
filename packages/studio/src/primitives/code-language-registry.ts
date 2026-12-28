import type { LanguageFn } from 'highlight.js'

// Keep language registration available before the highlighter chunk loads.
export const pendingSteadyCodeLanguages = new Map<string, LanguageFn>()

/** Register a Highlight.js grammar before rendering a code block that uses it. */
export function registerSteadyCodeLanguage(name: string, definition: LanguageFn): void {
  const language = name.trim().toLowerCase()
  if (language) pendingSteadyCodeLanguages.set(language, definition)
}
