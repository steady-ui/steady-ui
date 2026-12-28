import type { ReactNode } from 'react'
import './cards.css'

export type NotesLayout = 'masonry' | 'list'
export type MasonryGridProps = { layout?: NotesLayout; columns?: 2 | 3 | 4; children: ReactNode; className?: string }

export function MasonryGrid({ layout = 'masonry', columns = 4, children, className }: MasonryGridProps) {
  return <div className={['jn-masonry', className].filter(Boolean).join(' ')}>
    <div className="jn-masonry-items" data-layout={layout} data-columns={columns}>{children}</div>
  </div>
}
