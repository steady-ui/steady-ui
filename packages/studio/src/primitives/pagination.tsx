import { message } from '../tokens/control-messages'
import { useSteadyConfig } from '../tokens/provider'
import { useState } from 'react'
import './pagination.css'

export type PaginationProps = {
  /** Number of pages, with page numbers starting at one. */
  total: number
  value?: number
  defaultValue?: number
  onChange?: (page: number) => void
  label?: string
}

function clampPage(page: number, total: number) {
  return Math.max(1, Math.min(total, Number.isFinite(page) ? Math.trunc(page) : 1))
}

export function Pagination({ total, value, defaultValue = 1, onChange, label }: PaginationProps) {
  const { messages: t } = useSteadyConfig()
  const count = Number.isSafeInteger(total) && total > 0 ? total : 0
  const [local, setLocal] = useState(defaultValue)
  const page = clampPage(value ?? local, count)
  if (value === undefined && local !== page) setLocal(page)
  if (count === 0) return null

  // Keep endpoints and a compact window even for very large server-side totals.
  const start = count <= 7 ? 2 : Math.max(2, Math.min(page - 1, count - 3))
  const end = count <= 7 ? count - 1 : Math.min(count - 1, start + 2)
  const pages = [1]
  if (start === 3) pages.push(2)
  for (let n = start; n <= end; n++) pages.push(n)
  if (end === count - 2) pages.push(count - 1)
  if (count > 1) pages.push(count)

  function select(next: number) {
    if (next === page) return
    if (value === undefined) setLocal(next)
    onChange?.(next)
  }

  return <nav className="cx-pagination" aria-label={label ?? t.pagination}>
    <button type="button" aria-label={t.previousPage} disabled={page === 1} onClick={() => select(page - 1)}>‹</button>
    {pages.map((n, index) => <span className="cx-pagination-item" key={n}>
      {index > 0 && n > pages[index - 1] + 1 && <span className="cx-pagination-gap" aria-hidden="true">…</span>}
      <button type="button" aria-label={message(t.pageNumber, { page: n })} aria-current={page === n ? 'page' : undefined}
        onClick={() => select(n)}>{n}</button>
    </span>)}
    <button type="button" aria-label={t.nextPage} disabled={page === count} onClick={() => select(page + 1)}>›</button>
  </nav>
}

export { Pagination as SteadyPagination }
