import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useBrowserLayoutEffect } from '../tokens/use-browser-layout-effect.js'
import type { HighlightTone } from '../reader/editorial-blocks.js'
import './companion.css'

export type SelectionToolbarProps = {
  rect?: Pick<DOMRect, 'left' | 'top' | 'right' | 'bottom'>
  onHighlight?: (tone: HighlightTone) => void
  onNote?: () => void
  onAskAi?: () => void
  onSaveQuote?: () => void
  onDismiss?: () => void
}

const tones = [['blue', '蓝色高亮'], ['green', '绿色高亮'], ['amber', '琥珀色高亮']] as const

export function SelectionToolbar({ rect, onHighlight, onNote, onAskAi, onSaveQuote, onDismiss }: SelectionToolbarProps) {
  const toolbar = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState<CSSProperties>()
  useBrowserLayoutEffect(() => {
    const element = toolbar.current
    const view = element?.ownerDocument.defaultView
    if (!rect || !element || !view) return
    const place = () => {
      const { width, height } = element.getBoundingClientRect()
      const left = Math.max(8, Math.min((rect.left + rect.right - width) / 2, view.innerWidth - width - 8))
      const preferredTop = rect.top > height + 16 ? rect.top - height - 8 : rect.bottom + 8
      const top = Math.max(8, Math.min(preferredTop, view.innerHeight - height - 8))
      setPosition({ left, top })
    }
    place()
    view.addEventListener('resize', place)
    return () => view.removeEventListener('resize', place)
  }, [rect])

  useEffect(() => {
    if (!rect || !onDismiss) return
    const document = toolbar.current?.ownerDocument
    const discard = (event: Event) => {
      if (event.type === 'scroll' || (event instanceof KeyboardEvent && event.key === 'Escape')) onDismiss()
    }
    document?.addEventListener('keydown', discard)
    document?.addEventListener('scroll', discard, true)
    return () => {
      document?.removeEventListener('keydown', discard)
      document?.removeEventListener('scroll', discard, true)
    }
  }, [rect, onDismiss])

  return <div ref={toolbar} className="jn-selection-toolbar" data-floating={Boolean(rect)} style={rect ? position : undefined}
    role="group" aria-label="划词工具" onMouseDown={event => event.preventDefault()}>
    {tones.map(([tone, label]) => <button key={tone} type="button" className="jn-selection-tone" data-tone={tone}
      aria-label={label} title={label} disabled={!onHighlight} onClick={() => onHighlight?.(tone)} />)}
    {(onNote || onAskAi || onSaveQuote) && <span className="jn-selection-divider" aria-hidden="true" />}
    {onNote && <button type="button" onClick={onNote}>写批注</button>}
    {onAskAi && <button type="button" onClick={onAskAi}>问 AI</button>}
    {onSaveQuote && <button type="button" onClick={onSaveQuote}>存为摘录卡</button>}
  </div>
}
