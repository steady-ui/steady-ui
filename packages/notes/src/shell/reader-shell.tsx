import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import './shell.css'

export type ReadingProgressProps = { value?: number; scrollTarget?: HTMLElement | Window }
export type ReaderShellProps = {
  onBack?: () => void
  backLabel?: string
  topMeta?: ReactNode
  focusMode?: boolean
  onFocusModeChange?: (active: boolean) => void
  progress?: number
  toc?: ReactNode
  companion?: ReactNode
  children: ReactNode
}

function scrollOwner(node: HTMLElement) {
  const view = node.ownerDocument.defaultView
  for (let parent = node.parentElement; parent && parent !== node.ownerDocument.body; parent = parent.parentElement) {
    if (view && /auto|scroll/.test(view.getComputedStyle(parent).overflowY)) return parent
  }
  return view
}

export function ReadingProgress({ value, scrollTarget }: ReadingProgressProps) {
  const track = useRef<HTMLDivElement>(null)
  const [scrollValue, setScrollValue] = useState(0)
  useEffect(() => {
    const element = track.current
    if (value !== undefined || !element) return
    const view = element.ownerDocument.defaultView
    const target = scrollTarget ?? scrollOwner(element)
    if (!view || !target) return
    const root = 'scrollTop' in target ? target : target.document.scrollingElement
    if (!root) return
    let frame = 0
    const update = () => {
      const distance = root.scrollHeight - root.clientHeight
      setScrollValue(distance > 0 ? 100 * root.scrollTop / distance : 0)
    }
    const schedule = () => {
      view.cancelAnimationFrame(frame)
      frame = view.requestAnimationFrame(update)
    }
    const observer = new ResizeObserver(schedule)
    observer.observe(root)
    if (target === view) observer.observe(element.ownerDocument.body)
    if (element.parentElement) observer.observe(element.parentElement)
    target.addEventListener('scroll', schedule, { passive: true })
    view.addEventListener('resize', schedule)
    update()
    return () => {
      view.cancelAnimationFrame(frame)
      observer.disconnect()
      target.removeEventListener('scroll', schedule)
      view.removeEventListener('resize', schedule)
    }
  }, [value, scrollTarget])

  const current = value ?? scrollValue
  const percentage = Math.max(0, Math.min(100, Number.isFinite(current) ? current : 0))
  return <div ref={track} className="jn-reading-progress" role="progressbar" aria-label="阅读进度" aria-valuenow={Math.round(percentage)}>
    <span style={{ inlineSize: percentage + '%' }} />
  </div>
}

export function ReaderShell({ onBack, backLabel = '返回收藏', topMeta, focusMode, onFocusModeChange, progress, toc, companion, children }: ReaderShellProps) {
  const [focus, setFocus] = useState(false)
  const [companionOpen, setCompanionOpen] = useState(true)
  const companionId = useId()
  const focused = focusMode ?? focus
  const showCompanion = Boolean(companion) && !focused && companionOpen
  return <section className="jn-reader-shell">
    <ReadingProgress value={progress} />
    <div className="jn-reader-wrap">
      <header className="jn-reader-nav">
        {onBack && <button type="button" className="jn-button" onClick={onBack}><span aria-hidden="true">←</span>{backLabel}</button>}
        {topMeta && <div className="jn-reader-meta">{topMeta}</div>}
        <div className="jn-reader-actions">
          {companion && <button type="button" className="jn-button" aria-controls={companionId} aria-expanded={showCompanion}
            disabled={focused} onClick={() => setCompanionOpen(open => !open)}>{companionOpen ? '收起伴读' : '展开伴读'}</button>}
          <button type="button" className="jn-button" aria-pressed={focused} onClick={() => {
            setFocus(!focused)
            onFocusModeChange?.(!focused)
          }}>专注模式</button>
        </div>
      </header>
      <div className="jn-reader-grid" data-companion={showCompanion}>
        <div className="jn-reader-paper">{!focused && toc && <nav className="jn-reader-extra-toc" aria-label="阅读导航">{toc}</nav>}{children}</div>
        {companion && <aside className="jn-reader-companion" aria-label="伴读" id={companionId} hidden={!showCompanion}>{companion}</aside>}
      </div>
    </div>
  </section>
}
