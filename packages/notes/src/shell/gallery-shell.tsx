import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { NotesLayout } from '../cards/masonry-grid.js'
import './shell.css'

export type GalleryShellProps = {
  brand?: ReactNode
  brandMark?: ReactNode
  count?: number
  searchValue?: string
  onSearchChange?: (query: string) => void
  searchPlaceholder?: string
  action?: ReactNode
  filterBar?: ReactNode
  children: ReactNode
}

export type MediaFilterItem = { id: string; label: ReactNode; count?: number }
export type MediaFilterBarProps = {
  items: readonly MediaFilterItem[]
  activeId: string
  onChange: (id: string) => void
  sortLabel?: ReactNode
  sort?: ReactNode
  layout: NotesLayout
  onLayoutChange: (layout: NotesLayout) => void
}

export function GalleryShell({ brand = '收藏画廊', brandMark = 'N', count, searchValue, onSearchChange,
  searchPlaceholder = '搜索收藏、摘录或专题', action, filterBar, children }: GalleryShellProps) {
  const [query, setQuery] = useState('')
  const search = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const input = search.current
    const window = input?.ownerDocument.defaultView
    const focus = (event: KeyboardEvent) => {
      if (event.defaultPrevented || !(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k' || !input?.getClientRects().length) return
      event.preventDefault()
      input.focus()
      input.select()
    }
    window?.addEventListener('keydown', focus)
    return () => window?.removeEventListener('keydown', focus)
  }, [])

  return <section className="jn-gallery-shell">
    <div className="jn-gallery-wrap">
      <header className="jn-gallery-top">
        <div className="jn-brand">
          <span className="jn-brand-mark" aria-hidden="true">{brandMark}</span>
          <h1>{brand}</h1>
          {count !== undefined && <span className="jn-brand-count jn-mono">{count} 件</span>}
        </div>
        <label className="jn-gallery-search">
          <span className="jn-search-icon" aria-hidden="true" />
          <input ref={search} type="search" aria-label="搜索收藏" aria-keyshortcuts="Meta+K Control+K"
            value={searchValue ?? query} placeholder={searchPlaceholder} onChange={event => {
              const value = event.currentTarget.value
              setQuery(value)
              onSearchChange?.(value)
            }} />
          <kbd className="jn-mono" aria-hidden="true">⌘K</kbd>
        </label>
        {action && <div className="jn-gallery-actions">{action}</div>}
      </header>
      {filterBar}
      <div className="jn-gallery-content">{children}</div>
    </div>
  </section>
}

export function MediaFilterBar({ items, activeId, onChange, sortLabel, sort, layout, onLayoutChange }: MediaFilterBarProps) {
  return <div className="jn-filter-bar">
    <div className="jn-filters" role="group" aria-label="媒介筛选">
      {items.map(({ id, label, count }) => <button type="button" className="jn-filter" key={id} aria-pressed={id === activeId} onClick={() => onChange(id)}>
        {label}{count !== undefined && <span className="jn-mono">{count}</span>}
      </button>)}
    </div>
    <div className="jn-view-meta">
      {sort ?? sortLabel}
      <div className="jn-layout-switch" role="group" aria-label="收藏视图">
        <button type="button" aria-pressed={layout === 'masonry'} onClick={() => onLayoutChange('masonry')}>瀑布流</button>
        <button type="button" aria-pressed={layout === 'list'} onClick={() => onLayoutChange('list')}>列表</button>
      </div>
    </div>
  </div>
}
