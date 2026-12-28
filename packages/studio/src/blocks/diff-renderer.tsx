import { useSteadyText } from '../tokens/locale'
import { useInsertionEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { FileDiff } from '@pierre/diffs/react'
import type { DiffLineAnnotation, FileDiffMetadata, SelectedLineRange } from '@pierre/diffs'
import { DEFAULT_VIRTUAL_FILE_METRICS, registerCustomTheme } from '@pierre/diffs'
import { Plus } from 'lucide-react'
import { useSteadyPortalTheme } from '../tokens/theme'
import originalStyles from '../generated/diff-styles.generated.json'
import codeThemes from '../generated/code-themes.generated.json'
import './diff-view.css'

// Hosts can split the diff engine and Studio into mutually dependent chunks.
// Register once after module evaluation, before FileDiff's first layout pass.
let registered = false
function registerDiffThemes() {
  if (registered) return
  registerCustomTheme('Codex Dark', async () => ({ ...codeThemes.dark, type: 'dark' as const }))
  registerCustomTheme('Codex Light', async () => ({ ...codeThemes.light, type: 'light' as const }))
  registered = true
}

export type SteadyDiffViewProps = {
  fileDiff: FileDiffMetadata; mode?: 'unified' | 'split'; theme?: 'dark' | 'light'; markers?: 'color' | 'symbols'
  wrap?: boolean; lineNumbers?: boolean; expandUnchanged?: boolean; fontSize?: number
  annotations?: DiffLineAnnotation<ReactNode>[]; onComment?: (selection: SelectedLineRange) => void
}

/** Diff presentation powered by @pierre/diffs.
 * The engine owns its Shadow DOM, real line mapping, hunks and expansion. */
export function SteadyDiffView({ fileDiff, mode = 'unified', theme, markers = 'color', wrap = false, lineNumbers = true, expandUnchanged = false, fontSize, annotations, onComment }: SteadyDiffViewProps) {
  const translate = useSteadyText()
  useInsertionEffect(registerDiffThemes, [])
  const context = useSteadyPortalTheme()
  const [selection, setSelection] = useState<SelectedLineRange | null>(null)
  const themeVariables = context.style as Record<string, unknown> | undefined
  const codeSize = fontSize ?? (Number.parseFloat(String(themeVariables?.['--font-code-size'] ?? themeVariables?.['--cx-code-size'] ?? '12')) || 12)
  const colorScheme = theme ?? context['data-theme'] ?? (typeof document !== 'undefined' && document.documentElement.classList.contains('dark') ? 'dark' : 'light')
  return <FileDiff<ReactNode> fileDiff={fileDiff} className="cx-diff-view" disableWorkerPool
    options={{ diffStyle: mode, diffIndicators: markers === 'symbols' ? 'classic' : 'bars', disableFileHeader: true,
      overflow: wrap ? 'wrap' : 'scroll', disableLineNumbers: !lineNumbers, lineDiffType: 'word-alt', hunkSeparators: 'line-info',
      expandUnchanged, theme: colorScheme === 'dark' ? 'Codex Dark' : 'Codex Light', themeType: colorScheme,
      enableLineSelection: !!onComment, enableGutterUtility: !!onComment, onLineSelectionEnd: setSelection,
      unsafeCSS: originalStyles.review + `\n:host{--diffs-font-family:var(--cx-mono);--diffs-font-size:${codeSize}px;--diffs-line-height:${codeSize * 1.8}px;--diffs-tab-size:4;} [data-line-annotation]{font-family:var(--cx-font);}` }}
    metrics={{ ...DEFAULT_VIRTUAL_FILE_METRICS, lineHeight: codeSize * 1.8 }}
    lineAnnotations={annotations} renderAnnotation={annotation => annotation.metadata}
    renderGutterUtility={onComment ? getHovered => <button className="cx-diff-add-comment" type="button" aria-label={translate('Add inline comment', "添加行内评论")} onClick={() => { const line = getHovered(); if (selection && (!line || line.side === selection.side && line.lineNumber >= Math.min(selection.start, selection.end) && line.lineNumber <= Math.max(selection.start, selection.end))) onComment(selection); else if (line) onComment({ start: line.lineNumber, end: line.lineNumber, side: line.side }) }}><Plus aria-hidden /></button> : undefined} />
}
