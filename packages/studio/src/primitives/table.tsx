import { message } from '../tokens/control-messages'
import { useSteadyConfig } from '../tokens/provider'
import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type Key, type KeyboardEvent, type ReactNode } from 'react'
import { SteadyCheckbox } from './forms'
import './table.css'

export type TableColumn<Row> = {
  key: string
  header: ReactNode
  render: (row: Row) => ReactNode
  align?: 'start' | 'center' | 'end'
  width?: number | string
  truncate?: boolean
  title?: (row: Row) => string | undefined
  sortDirection?: 'ascending' | 'descending'
  onSort?: () => void
}

export type TableProps<Row> = {
  caption: string
  captionHidden?: boolean
  data: readonly Row[]
  columns: readonly TableColumn<Row>[]
  rowKey: (row: Row) => Key
  selectedRowKey?: Key | null
  selectedRowKeys?: ReadonlySet<Key> | readonly Key[]
  onSelectedRowKeysChange?: (keys: Key[]) => void
  selectionLabel?: (row: Row) => string
  density?: 'compact' | 'comfortable'
  onRowClick?: (row: Row) => void
  stickyHeader?: boolean
  maxHeight?: number | string
  groupBy?: (row: Row) => string | undefined
  emptyText?: ReactNode
  className?: string
}

const rowControl = 'button, a, input, label, select, textarea, summary, [contenteditable]:not([contenteditable="false"]), [role="checkbox"], [role="button"], [role="link"], [role="switch"], [role="combobox"], [role="slider"], [role="radio"]'
const selectionWidth = 40
const overscan = 5

/** Row order and sorting are controlled by the host. The first column identifies each row. */
export function Table<Row>(props: TableProps<Row>) {
  return <TableView {...props} />
}

export { Table as SteadyTable }

// One native table and one keyboard contract for both public entry points.
// DataTable alone opts into the fixed-height window and supplies pixel widths.
export function TableView<Row>({
  caption, captionHidden, data, columns, rowKey, selectedRowKey, onRowClick, stickyHeader, maxHeight,
  selectedRowKeys, onSelectedRowKeysChange, selectionLabel, density: tableDensity,
  groupBy, emptyText: customEmptyText, className = '', windowHeight,
}: TableProps<Row> & { windowHeight?: number }) {
  const { messages: t } = useSteadyConfig()
  const emptyText = customEmptyText === undefined ? t.noRecords : customEmptyText
  const config = useSteadyConfig()
  const density = tableDensity ?? config.density
  const captionId = useId()
  const viewport = useRef<HTMLDivElement>(null)
  const pendingFocus = useRef<number | null>(null)
  const [active, setActive] = useState(0)
  const [first, setFirst] = useState(0)
  const rowHeight = density === 'compact' ? 32 : 40
  const selectable = selectedRowKeys !== undefined || onSelectedRowKeysChange !== undefined
  const selectedKeys = new Set(selectedRowKeys)
  const pageKeys = selectable ? [...new Set(data.map(rowKey))] : []
  const pageSelected = pageKeys.filter(key => selectedKeys.has(key)).length
  const selectionChecked = pageSelected > 0 && (pageSelected === pageKeys.length || 'mixed')
  const columnCount = columns.length + Number(selectable)
  function selectKeys(keys: readonly Key[], checked: boolean) {
    const next = new Set(selectedKeys)
    for (const key of keys) {
      if (checked) next.add(key)
      else next.delete(key)
    }
    onSelectedRowKeysChange?.([...next])
  }
  const virtual = windowHeight !== undefined
  const count = data.length
  const visible = virtual ? Math.ceil(windowHeight / rowHeight) : count
  const top = Math.min(first, Math.max(0, count - visible))
  const start = virtual ? Math.max(0, top - overscan) : 0
  const end = virtual ? Math.min(count, top + visible + overscan) : count
  const tabStop = active >= top && active < top + visible && active < count ? active : top

  const groups = new Map<string, Row[]>()
  if (groupBy) {
    for (const row of data) {
      const label = groupBy(row) ?? ''
      const group = groups.get(label)
      if (group) group.push(row)
      else groups.set(label, [row])
    }
  }

  function focusRow(index: number) {
    const root = viewport.current
    const row = root?.querySelector<HTMLElement>('[data-row-index="' + index + '"]')
    if (!root || !row) return false
    row.focus({ preventScroll: true })
    const frame = root.getBoundingClientRect()
    const bounds = row.getBoundingClientRect()
    const header = stickyHeader ? root.querySelector('thead')?.offsetHeight ?? 0 : 0
    if (bounds.top < frame.top + header) root.scrollTop += bounds.top - frame.top - header
    else if (bounds.bottom > frame.top + root.clientHeight) root.scrollTop += bounds.bottom - frame.top - root.clientHeight
    return true
  }

  useLayoutEffect(() => {
    const index = pendingFocus.current
    if (index !== null && (index >= count || focusRow(index))) pendingFocus.current = null
  })

  function navigate(event: KeyboardEvent<HTMLTableRowElement>, row: Row, index: number) {
    if (event.target !== event.currentTarget || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (!event.repeat) onRowClick?.(row)
      return
    }
    const page = Math.max(1, Math.floor(((viewport.current?.clientHeight ?? 0) - rowHeight) / (event.currentTarget.offsetHeight || rowHeight)))
    const targets: Record<string, number> = {
      ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: count - 1, PageDown: index + page, PageUp: index - page,
    }
    if (!Object.hasOwn(targets, event.key)) return
    event.preventDefault()
    const next = Math.min(count - 1, Math.max(0, targets[event.key]))
    if (!focusRow(next) && virtual) {
      pendingFocus.current = next
      setFirst(next)
    }
  }

  function renderRow(row: Row, index: number) {
    const key = rowKey(row)
    const selected = (selectedRowKey != null && key === selectedRowKey) || selectedKeys.has(key)
    return <tr key={key} data-row-index={index} aria-rowindex={virtual ? index + 2 : undefined}
      data-selected={selected || undefined} aria-selected={selectable || selectedRowKey !== undefined ? selected : undefined}
      data-clickable={onRowClick ? 'true' : undefined}
      tabIndex={onRowClick ? (index === tabStop ? 0 : -1) : undefined}
      onFocus={onRowClick && (() => setActive(index))}
      onKeyDown={onRowClick && (event => navigate(event, row, index))}
      onClick={onRowClick && (event => {
        const { target, currentTarget } = event
        if (event.defaultPrevented || !(target instanceof Element) || !currentTarget.contains(target)) return
        const control = target.closest(rowControl)
        if (!control || !currentTarget.contains(control)) onRowClick(row)
      })}>
      {selectable && <td className="cx-table-selection" onClick={event => event.stopPropagation()}>
        <SteadyCheckbox hideLabel label={selectionLabel?.(row) ?? message(t.selectRecord, { name: String(key) })} checked={selectedKeys.has(key)}
          disabled={!onSelectedRowKeysChange} onChange={checked => selectKeys([key], checked)} />
      </td>}
      {columns.map((column, position) => {
        const Cell = position === 0 ? 'th' : 'td'
        const content = column.render(row)
        const truncate = column.truncate ?? virtual
        const title = truncate ? column.title?.(row) ?? (typeof content === 'string' || typeof content === 'number' ? String(content) : undefined) : undefined
        return <Cell key={column.key} scope={position === 0 ? 'row' : undefined}
          style={{ textAlign: column.align, width: column.width, maxWidth: column.width }}>
          {virtual ? <div className="cx-table-cell" title={title} data-truncate={truncate}>{content}</div>
            : truncate ? <span className="cx-table-truncate" title={title}>{content}</span> : content}
        </Cell>
      })}
    </tr>
  }

  function spacer(rows: number) {
    return rows > 0 && <tr aria-hidden="true" className="cx-table-spacer">
      <td colSpan={columnCount} style={{ height: rows * rowHeight }} />
    </tr>
  }

  let offset = 0
  return <div ref={viewport} className={('cx-table ' + className).trim()} role="region"
    aria-labelledby={captionId} tabIndex={0} data-selectable={selectedRowKey !== undefined || undefined}
    data-sticky-header={stickyHeader || undefined} data-windowed={virtual || undefined} data-density={density}
    data-multi-select={selectable || undefined}
    style={{ maxBlockSize: windowHeight ?? maxHeight, '--cx-row-height': rowHeight + 'px', '--cx-table-selection-width': selectionWidth + 'px' } as CSSProperties}
    onScroll={virtual ? event => setFirst(Math.floor(event.currentTarget.scrollTop / rowHeight)) : undefined}>
    <table aria-rowcount={virtual ? count + 1 : undefined}
      style={virtual ? { minWidth: columns.reduce((sum, column) => sum + Number(column.width), selectable ? selectionWidth : 0) } : undefined}>
      <caption id={captionId} className={captionHidden ? 'sr-only' : undefined}>{caption}</caption>
      <thead><tr aria-rowindex={virtual ? 1 : undefined}>
        {selectable && <th scope="col" className="cx-table-selection">
          <SteadyCheckbox hideLabel label={t.selectPage} checked={selectionChecked}
            disabled={!pageKeys.length || !onSelectedRowKeysChange} onChange={checked => selectKeys(pageKeys, checked)} />
        </th>}
        {columns.map(column =>
        <th key={column.key} scope="col" aria-sort={column.sortDirection}
          style={{ textAlign: column.align, width: column.width, maxWidth: column.width }}>
          {column.onSort ? <button className="cx-table-sort" type="button" onClick={column.onSort}>
            <span className="cx-table-sort-label">{column.header}</span>
            <span className="cx-table-sort-glyph" aria-hidden="true">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                {column.sortDirection === 'ascending' ? (
                  <><path d="M12 19V5" /><path d="m6 11 6-6 6 6" /></>
                ) : column.sortDirection === 'descending' ? (
                  <><path d="M12 5v14" /><path d="m18 13-6 6-6-6" /></>
                ) : (
                  <><path d="m7 15 5 5 5-5" /><path d="m7 9 5-5 5 5" /></>
                )}
              </svg>
            </span>
          </button> : column.header}
        </th>
      )}</tr></thead>
      {groupBy ? Array.from(groups, ([label, rows]) => {
        const base = offset
        offset += rows.length
        return <tbody key={label}>
          {label && <tr className="cx-invest-table-group"><th scope="rowgroup" colSpan={columnCount}>{label}</th></tr>}
          {rows.map((row, index) => renderRow(row, base + index))}
        </tbody>
      }) : <tbody>
        {spacer(start)}
        {virtual ? data.slice(start, end).map((row, index) => renderRow(row, start + index)) : data.map(renderRow)}
        {spacer(count - end)}
      </tbody>}
    </table>
    {!count && <p className="cx-table-empty cx-invest-empty">{emptyText}</p>}
  </div>
}
