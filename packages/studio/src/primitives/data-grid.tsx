import { message } from '../tokens/control-messages'
import { useSteadyConfig } from '../tokens/provider'
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import {
  ArrowDown,
  ArrowUp,
  Columns3,
  Copy,
  Download,
  Filter,
  Redo2,
  Trash2,
  Undo2,
} from 'lucide-react'
import { SteadyButton, SteadyIconButton } from './button'
import { SteadyCheckbox, SteadyOptionMenu, SteadySearchField } from './forms'
import { SteadyPopover } from './overlays'
import {
  applyGridEdits,
  columnLetter,
  computeGridSummary,
  parseGridClipboard,
  parseGridValue,
  serializeGridRows,
  type GridCell,
  type GridEdit,
} from './data-grid-utils'
import './data-grid.css'

export type SteadyDataGridColumn<T extends object> = {
  key: Extract<keyof T, string>
  header: string
  /** Pixel width. Columns can also be resized with pointer or keyboard. */
  width?: number
  type?: 'text' | 'number' | 'select'
  options?: readonly string[]
  editable?: boolean
  filterable?: boolean
  min?: number
  max?: number
  align?: 'start' | 'center' | 'end'
  summary?: 'sum' | 'average' | 'count'
  format?: (value: T[keyof T], row: T) => ReactNode
  formatSummary?: (value: number) => ReactNode
  /** Return an error message to reject an edit or an entire paste transaction. */
  validate?: (value: string | number, row: T) => string | undefined
}

export type SteadyDataGridProps<T extends object> = {
  /** Accessible name for the grid. */
  label: string
  data: readonly T[]
  columns: readonly SteadyDataGridColumn<T>[]
  /** Unique, stable identity; edits and selection survive sorting and filtering. */
  getRowId: (row: T) => string
  /** Omit to make the grid read-only. The host owns persistence. */
  onDataChange?: (data: T[]) => void
  height?: number
  density?: 'compact' | 'comfortable'
  exportFileName?: string
  emptyText?: ReactNode
  className?: string
}

type Range = { anchor: GridCell; focus: GridCell }
type Bounds = { top: number; bottom: number; start: number; end: number }
type GridTransaction<T extends object> =
  | { type: 'edit'; edits: GridEdit<T>[] }
  | { type: 'delete'; rows: { row: T; index: number }[] }

const OVERSCAN = 5
const MAX_HISTORY = 100
const MIN_COL_WIDTH = 80

export function SteadyDataGrid<T extends object>({
  label,
  data,
  columns,
  getRowId,
  onDataChange,
  height = 380,
  density: initialDensity,
  exportFileName = 'data-grid.csv',
  emptyText: customEmptyText,
  className = '',
}: SteadyDataGridProps<T>) {
  const { messages: t, locale, density: inheritedDensity } = useSteadyConfig()
  const numberFormat = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }), [locale])
  const emptyText = customEmptyText === undefined ? t.gridEmpty : customEmptyText
  const canEdit = Boolean(onDataChange)
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [sort, setSort] = useState<{ key: Extract<keyof T, string>; dir: 'asc' | 'desc' } | null>(null)
  const [localDensity, setDensity] = useState(initialDensity)
  const density = localDensity ?? inheritedDensity
  const [hiddenKeys, setHiddenKeys] = useState<ReadonlySet<string>>(() => new Set())
  const [widths, setWidths] = useState<Record<string, number>>({})
  const [range, setRange] = useState<Range | null>(null)
  const [checkedRows, setCheckedRows] = useState<ReadonlySet<string>>(() => new Set())
  const [editing, setEditing] = useState<{ cell: GridCell; draft: string } | null>(null)
  const [error, setError] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const [scrollTop, setScrollTop] = useState(0)
  const [undoStack, setUndoStack] = useState<GridTransaction<T>[]>([])
  const [redoStack, setRedoStack] = useState<GridTransaction<T>[]>([])

  const viewportRef = useRef<HTMLDivElement>(null)
  const editorRef = useRef<HTMLInputElement>(null)
  const draggingRef = useRef(false)
  const lastEmittedDataRef = useRef<readonly T[] | null>(null)

  const rowHeight = density === 'compact' ? 32 : 40

  // Clear undo/redo history if the host mutates `data` externally.
  useEffect(() => {
    if (lastEmittedDataRef.current !== null && data !== lastEmittedDataRef.current) {
      setUndoStack([])
      setRedoStack([])
    }
    lastEmittedDataRef.current = data
  }, [data])

  useEffect(() => {
    function stopDrag() {
      draggingRef.current = false
    }
    window.addEventListener('pointerup', stopDrag)
    return () => window.removeEventListener('pointerup', stopDrag)
  }, [])

  useEffect(() => {
    if (editing && editorRef.current) {
      editorRef.current.focus()
      editorRef.current.select()
    }
  }, [editing?.cell.rowId, editing?.cell.columnKey])

  const visibleColumns = useMemo(
    () => columns.filter((col, index) => index === 0 || !hiddenKeys.has(col.key)),
    [columns, hiddenKeys],
  )

  const filterableColumns = useMemo(
    () => columns.filter(col => col.filterable),
    [columns],
  )

  const filterOptions = useMemo(() => {
    const out: Record<string, string[]> = {}
    for (const col of filterableColumns) {
      const vals = Array.from(new Set(data.map(row => String(row[col.key] ?? '')).filter(Boolean))).sort()
      out[col.key] = vals
    }
    return out
  }, [data, filterableColumns])

  const processedRows = useMemo(() => {
    const query = search.trim().toLowerCase()
    const filtered = data.filter(row => {
      for (const [key, expected] of Object.entries(filters)) {
        if (expected && String(row[key as keyof T] ?? '') !== expected) return false
      }
      if (!query) return true
      return columns.some(col => String(row[col.key] ?? '').toLowerCase().includes(query))
    })
    if (!sort) return filtered
    const dir = sort.dir === 'asc' ? 1 : -1
    return filtered.slice().sort((a, b) => {
      const va = a[sort.key]
      const vb = b[sort.key]
      if (va === vb) return 0
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir
      return String(va ?? '').localeCompare(String(vb ?? ''), locale, { numeric: true }) * dir
    })
  }, [columns, data, filters, locale, search, sort])

  const rowIds = useMemo(() => processedRows.map(getRowId), [processedRows, getRowId])
  const rowIndexById = useMemo(() => new Map(rowIds.map((id, i) => [id, i])), [rowIds])
  const colIndexByKey = useMemo(() => new Map<string, number>(visibleColumns.map((col, i) => [col.key, i])), [visibleColumns])

  const bounds = useMemo<Bounds | null>(() => {
    if (!range) return null
    const ar = rowIndexById.get(range.anchor.rowId)
    const fr = rowIndexById.get(range.focus.rowId)
    const ac = colIndexByKey.get(range.anchor.columnKey)
    const fc = colIndexByKey.get(range.focus.columnKey)
    if (ar === undefined || fr === undefined || ac === undefined || fc === undefined) return null
    return {
      top: Math.min(ar, fr),
      bottom: Math.max(ar, fr),
      start: Math.min(ac, fc),
      end: Math.max(ac, fc),
    }
  }, [colIndexByKey, range, rowIndexById])

  const selectionStats = useMemo(() => {
    if (!bounds) return null
    let count = 0
    let numCount = 0
    let sum = 0
    for (let r = bounds.top; r <= bounds.bottom; r++) {
      const row = processedRows[r]
      if (!row) continue
      for (let c = bounds.start; c <= bounds.end; c++) {
        const col = visibleColumns[c]
        if (!col) continue
        count++
        const value = row[col.key]
        const numeric = typeof value === 'number' ? value : typeof value === 'string' && value.trim() ? Number(value) : NaN
        if (Number.isFinite(numeric)) {
          numCount++
          sum += numeric
        }
      }
    }
    const startRef = `${columnLetter(bounds.start)}${bounds.top + 1}`
    const endRef = `${columnLetter(bounds.end)}${bounds.bottom + 1}`
    return {
      coord: startRef === endRef ? startRef : `${startRef}:${endRef}`,
      count,
      numCount,
      sum,
      average: numCount > 0 ? sum / numCount : 0,
    }
  }, [bounds, processedRows, visibleColumns])

  const hasSummary = useMemo(() => visibleColumns.some(col => Boolean(col.summary)), [visibleColumns])

  const visibleRowCount = Math.max(1, Math.ceil(height / rowHeight))
  const firstVisible = Math.max(0, Math.floor(scrollTop / rowHeight) - OVERSCAN)
  const lastVisible = Math.min(processedRows.length, firstVisible + visibleRowCount + OVERSCAN * 2)
  const topSpacer = firstVisible * rowHeight
  const bottomSpacer = Math.max(0, (processedRows.length - lastVisible) * rowHeight)

  const activeFilterCount = Object.values(filters).filter(Boolean).length
  const visibleCheckedCount = rowIds.filter(id => checkedRows.has(id)).length
  const allVisibleChecked = rowIds.length > 0 && visibleCheckedCount === rowIds.length
  const someVisibleChecked = visibleCheckedCount > 0 && !allVisibleChecked

  function emitData(next: T[], transaction?: GridTransaction<T>) {
    if (!onDataChange) return
    lastEmittedDataRef.current = next
    if (transaction) {
      setUndoStack(prev => [...prev.slice(-(MAX_HISTORY - 1)), transaction])
      setRedoStack([])
    }
    onDataChange(next)
  }

  function colWidth(col: SteadyDataGridColumn<T>) {
    const w = widths[col.key] ?? col.width ?? 144
    return Math.max(MIN_COL_WIDTH, Number.isFinite(w) ? w : 144)
  }

  const combinedWidth = visibleColumns.reduce((sum, column) => sum + colWidth(column), 0)

  function isColumnEditable(col: SteadyDataGridColumn<T>) {
    return canEdit && col.editable !== false
  }

  function focusCellDom(rowId: string, columnKey: string) {
    // A double click can mount the editor before the pointer-down selection frame runs.
    if (viewportRef.current?.querySelector('[data-grid-row][data-editing]')) return
    const el = viewportRef.current?.querySelector<HTMLElement>(
      `[data-grid-row="${CSS.escape(rowId)}"][data-grid-col="${CSS.escape(columnKey)}"]`,
    )
    el?.focus({ preventScroll: false })
  }

  function selectCell(rowIndex: number, colIndex: number, extend = false) {
    const clampedRow = Math.max(0, Math.min(processedRows.length - 1, rowIndex))
    const clampedCol = Math.max(0, Math.min(visibleColumns.length - 1, colIndex))
    const row = processedRows[clampedRow]
    const col = visibleColumns[clampedCol]
    if (!row || !col) return
    const nextCell: GridCell = { rowId: getRowId(row), columnKey: col.key }
    setRange(prev => (extend && prev ? { anchor: prev.anchor, focus: nextCell } : { anchor: nextCell, focus: nextCell }))
    setError('')
    const root = viewportRef.current
    if (root) {
      const targetTop = clampedRow * rowHeight
      if (targetTop < root.scrollTop) root.scrollTop = targetTop
      else if (targetTop + rowHeight > root.scrollTop + root.clientHeight - 64) {
        root.scrollTop = Math.max(0, targetTop + rowHeight - (root.clientHeight - 64))
      }
    }
    requestAnimationFrame(() => focusCellDom(nextCell.rowId, nextCell.columnKey))
  }

  function startEdit(cell: GridCell, initialDraft?: string) {
    const col = visibleColumns.find(item => item.key === cell.columnKey)
    const row = processedRows.find(item => getRowId(item) === cell.rowId)
    if (!col || !row || !isColumnEditable(col)) return
    setError('')
    setEditing({ cell, draft: initialDraft ?? String(row[col.key] ?? '') })
  }

  function commitEdit(draftOverride?: string) {
    if (!editing || !onDataChange) return true
    const col = visibleColumns.find(item => item.key === editing.cell.columnKey)
    const row = data.find(item => getRowId(item) === editing.cell.rowId)
    if (!col || !row) {
      setEditing(null)
      return true
    }
    const rawDraft = draftOverride ?? editing.draft
    try {
      const parsed = parseGridValue(rawDraft, col, t)
      const customError = col.validate?.(parsed, row)
      if (customError) {
        setError(customError)
        return false
      }
      const before = row[col.key]
      const after = parsed as T[Extract<keyof T, string>]
      setEditing(null)
      setError('')
      if (before !== after) {
        const edits: GridEdit<T>[] = [{ rowId: editing.cell.rowId, key: col.key, before, after }]
        const next = applyGridEdits(data, getRowId, edits, false)
        emitData(next, { type: 'edit', edits })
        setStatusMessage(message(t.updatedField, { name: col.header }))
      }
      requestAnimationFrame(() => focusCellDom(editing.cell.rowId, editing.cell.columnKey))
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : t.validationFailed)
      return false
    }
  }

  function handleUndo() {
    if (!undoStack.length || !onDataChange) return
    const tx = undoStack[undoStack.length - 1]
    setUndoStack(prev => prev.slice(0, -1))
    setRedoStack(prev => [...prev, tx])
    let next: T[]
    if (tx.type === 'edit') {
      next = applyGridEdits(data, getRowId, tx.edits, true)
    } else {
      next = data.slice()
      const sorted = tx.rows.slice().sort((a, b) => a.index - b.index)
      for (const item of sorted) {
        next.splice(Math.min(item.index, next.length), 0, item.row)
      }
    }
    lastEmittedDataRef.current = next
    onDataChange(next)
    setError('')
    setStatusMessage(t.undone)
  }

  function handleRedo() {
    if (!redoStack.length || !onDataChange) return
    const tx = redoStack[redoStack.length - 1]
    setRedoStack(prev => prev.slice(0, -1))
    setUndoStack(prev => [...prev, tx])
    let next: T[]
    if (tx.type === 'edit') {
      next = applyGridEdits(data, getRowId, tx.edits, false)
    } else {
      const removedIds = new Set(tx.rows.map(item => getRowId(item.row)))
      next = data.filter(row => !removedIds.has(getRowId(row)))
    }
    lastEmittedDataRef.current = next
    onDataChange(next)
    setError('')
    setStatusMessage(t.redone)
  }

  function deleteCheckedRows() {
    if (!canEdit || checkedRows.size === 0) return
    const removed: { row: T; index: number }[] = []
    const remaining: T[] = []
    data.forEach((row, index) => {
      if (checkedRows.has(getRowId(row))) removed.push({ row, index })
      else remaining.push(row)
    })
    if (!removed.length) return
    setCheckedRows(new Set())
    setRange(null)
    emitData(remaining, { type: 'delete', rows: removed })
    setStatusMessage(message(t.deletedRows, { count: removed.length }))
  }

  function buildSelectionTsv(): string {
    if (checkedRows.size > 0) {
      const selected = processedRows.filter(row => checkedRows.has(getRowId(row)))
      return serializeGridRows(
        selected.map(row => visibleColumns.map(col => row[col.key])),
        '\t',
      )
    }
    if (!bounds) return ''
    const matrix: unknown[][] = []
    for (let r = bounds.top; r <= bounds.bottom; r++) {
      const row = processedRows[r]
      if (!row) continue
      const line: unknown[] = []
      for (let c = bounds.start; c <= bounds.end; c++) {
        const col = visibleColumns[c]
        if (col) line.push(row[col.key])
      }
      matrix.push(line)
    }
    return serializeGridRows(matrix, '\t')
  }

  function copySelection() {
    const tsv = buildSelectionTsv()
    if (!tsv) return
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(tsv)
    }
    setStatusMessage(t.copiedSelection)
  }

  function handleCopyEvent(event: ClipboardEvent<HTMLDivElement>) {
    if (editing) return
    const tsv = buildSelectionTsv()
    if (!tsv) return
    event.preventDefault()
    event.clipboardData.setData('text/plain', tsv)
    setStatusMessage(t.copiedCells)
  }

  function handlePasteEvent(event: ClipboardEvent<HTMLDivElement>) {
    if (editing || !canEdit || !bounds) return
    const text = event.clipboardData.getData('text/plain')
    if (!text) return
    event.preventDefault()
    const matrix = parseGridClipboard(text)
    if (!matrix.length) return

    const edits: GridEdit<T>[] = []
    for (let rOffset = 0; rOffset < matrix.length; rOffset++) {
      const targetRowIndex = bounds.top + rOffset
      const row = processedRows[targetRowIndex]
      if (!row) break
      const rowId = getRowId(row)
      const cells = matrix[rOffset]
      for (let cOffset = 0; cOffset < cells.length; cOffset++) {
        const targetColIndex = bounds.start + cOffset
        const col = visibleColumns[targetColIndex]
        if (!col) break
        const coord = `${columnLetter(targetColIndex)}${targetRowIndex + 1}`
        if (!isColumnEditable(col)) {
          setError(message(t.pasteReadOnly, { cell: coord, name: col.header }))
          return
        }
        try {
          const parsed = parseGridValue(cells[cOffset], col, t)
          const customErr = col.validate?.(parsed, row)
          if (customErr) {
            setError(message(t.pasteError, { cell: coord, reason: customErr }))
            return
          }
          const before = row[col.key]
          const after = parsed as T[Extract<keyof T, string>]
          if (before !== after) {
            edits.push({ rowId, key: col.key, before, after })
          }
        } catch (err) {
          setError(message(t.pasteError, { cell: coord, reason: err instanceof Error ? err.message : t.invalidValue }))
          return
        }
      }
    }

    if (!edits.length) {
      setError('')
      return
    }
    const next = applyGridEdits(data, getRowId, edits, false)
    emitData(next, { type: 'edit', edits })
    setError('')
    setStatusMessage(message(t.pastedCells, { count: edits.length }))
  }

  function exportCsv() {
    const targetRows = checkedRows.size > 0
      ? processedRows.filter(row => checkedRows.has(getRowId(row)))
      : processedRows
    const rows = [
      visibleColumns.map(col => col.header),
      ...targetRows.map(row => visibleColumns.map(col => row[col.key])),
    ]
    const csv = '\uFEFF' + serializeGridRows(rows, ',')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = exportFileName
    link.click()
    URL.revokeObjectURL(url)
    setStatusMessage(message(t.exportedRows, { count: targetRows.length, file: exportFileName }))
  }

  function handleCellKeyDown(event: KeyboardEvent<HTMLDivElement>, rowIndex: number, colIndex: number) {
    if (editing) return
    const mod = event.metaKey || event.ctrlKey
    if (mod && event.key.toLowerCase() === 'z') {
      event.preventDefault()
      if (event.shiftKey) handleRedo()
      else handleUndo()
      return
    }
    if (mod && event.key.toLowerCase() === 'y') {
      event.preventDefault()
      handleRedo()
      return
    }
    if (mod && event.key.toLowerCase() === 'a') {
      event.preventDefault()
      if (processedRows.length && visibleColumns.length) {
        setRange({
          anchor: { rowId: getRowId(processedRows[0]), columnKey: visibleColumns[0].key },
          focus: {
            rowId: getRowId(processedRows[processedRows.length - 1]),
            columnKey: visibleColumns[visibleColumns.length - 1].key,
          },
        })
      }
      return
    }

    const row = processedRows[rowIndex]
    const col = visibleColumns[colIndex]
    if (!row || !col) return
    const cell: GridCell = { rowId: getRowId(row), columnKey: col.key }

    switch (event.key) {
      case 'ArrowUp':
        event.preventDefault()
        selectCell(rowIndex - 1, colIndex, event.shiftKey)
        return
      case 'ArrowDown':
        event.preventDefault()
        selectCell(rowIndex + 1, colIndex, event.shiftKey)
        return
      case 'ArrowLeft':
        event.preventDefault()
        selectCell(rowIndex, colIndex - 1, event.shiftKey)
        return
      case 'ArrowRight':
        event.preventDefault()
        selectCell(rowIndex, colIndex + 1, event.shiftKey)
        return
      case 'Tab':
        event.preventDefault()
        selectCell(rowIndex, colIndex + (event.shiftKey ? -1 : 1), false)
        return
      case 'Home':
        event.preventDefault()
        selectCell(mod ? 0 : rowIndex, 0, event.shiftKey)
        return
      case 'End':
        event.preventDefault()
        selectCell(mod ? processedRows.length - 1 : rowIndex, visibleColumns.length - 1, event.shiftKey)
        return
      case 'PageUp':
        event.preventDefault()
        selectCell(rowIndex - visibleRowCount, colIndex, event.shiftKey)
        return
      case 'PageDown':
        event.preventDefault()
        selectCell(rowIndex + visibleRowCount, colIndex, event.shiftKey)
        return
      case 'Enter':
      case 'F2':
        if (isColumnEditable(col)) {
          event.preventDefault()
          startEdit(cell)
        }
        return
      case 'Delete':
      case 'Backspace':
        if (canEdit && bounds) {
          event.preventDefault()
          const edits: GridEdit<T>[] = []
          for (let r = bounds.top; r <= bounds.bottom; r++) {
            const targetRow = processedRows[r]
            if (!targetRow) continue
            for (let c = bounds.start; c <= bounds.end; c++) {
              const targetCol = visibleColumns[c]
              if (!targetCol || !isColumnEditable(targetCol) || (targetCol.type && targetCol.type !== 'text')) continue
              const before = targetRow[targetCol.key]
              if (before !== '') {
                edits.push({
                  rowId: getRowId(targetRow),
                  key: targetCol.key,
                  before,
                  after: '' as T[Extract<keyof T, string>],
                })
              }
            }
          }
          if (edits.length) {
            emitData(applyGridEdits(data, getRowId, edits, false), { type: 'edit', edits })
            setStatusMessage(message(t.clearedCells, { count: edits.length }))
          }
        }
        return
      default:
        if (
          !mod &&
          !event.altKey &&
          event.key.length === 1 &&
          isColumnEditable(col) &&
          col.type !== 'select'
        ) {
          event.preventDefault()
          startEdit(cell, event.key)
        }
    }
  }

  function startResize(col: SteadyDataGridColumn<T>, startX: number) {
    const startWidth = colWidth(col)
    const onMove = (moveEvent: PointerEvent) => {
      const delta = moveEvent.clientX - startX
      setWidths(prev => ({ ...prev, [col.key]: Math.max(MIN_COL_WIDTH, Math.round(startWidth + delta)) }))
    }
    const onUp = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  function toggleAllVisible(checked: boolean) {
    setCheckedRows(prev => {
      const next = new Set(prev)
      for (const id of rowIds) {
        if (checked) next.add(id)
        else next.delete(id)
      }
      return next
    })
  }

  function toggleSort(key: Extract<keyof T, string>) {
    setSort(prev => {
      if (!prev || prev.key !== key) return { key, dir: 'asc' }
      if (prev.dir === 'asc') return { key, dir: 'desc' }
      return null
    })
  }

  return (
    <div
      className={['cx-data-grid', className].filter(Boolean).join(' ')}
      onCopy={handleCopyEvent}
      onPaste={handlePasteEvent}
    >
      <div className="cx-data-grid-toolbar">
        {checkedRows.size > 0 ? (
          <>
            <div className="cx-data-grid-toolbar-group">
              <span className="cx-data-grid-bulk-count">{message(t.checkedRows, { count: checkedRows.size.toLocaleString(locale) })}</span>
              <SteadyButton size="compact" tone="outline" onClick={copySelection}>{t.copy}</SteadyButton>
              <SteadyButton size="compact" tone="outline" onClick={exportCsv}>{t.exportCsv}</SteadyButton>
              {canEdit && (
                <SteadyButton size="compact" tone="danger-soft" onClick={deleteCheckedRows}>
                  <Trash2 size={13} aria-hidden="true" /> {t.deleteSelected}
                </SteadyButton>
              )}
              <SteadyButton size="compact" tone="ghost" onClick={() => setCheckedRows(new Set())}>{t.deselect}</SteadyButton>
            </div>
          </>
        ) : (
          <div className="cx-data-grid-toolbar-group">
            <div className="cx-data-grid-search">
              <SteadySearchField label={t.searchTable} placeholder={t.searchCells} value={search} onChange={setSearch} />
            </div>
            {filterableColumns.length > 0 && (
              <SteadyPopover
                align="start"
                size="sm"
                title={t.filterColumns}
                trigger={
                  <SteadyButton size="compact" tone="outline">
                    <Filter size={13} aria-hidden="true" /> {t.filter}{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                  </SteadyButton>
                }
              >
                <div className="cx-data-grid-popover-body">
                  {filterableColumns.map(col => (
                    <div key={col.key} style={{ display: 'grid', gap: 4 }}>
                      <strong style={{ fontSize: 12, color: 'var(--cx-secondary)' }}>{col.header}</strong>
                      <div className="cx-data-grid-filter-options">
                        {(filterOptions[col.key] ?? []).map(opt => {
                          const active = filters[col.key] === opt
                          return (
                            <SteadyButton
                              key={opt}
                              size="compact"
                              tone={active ? 'solid' : 'outline'}
                              onClick={() => setFilters(prev => ({ ...prev, [col.key]: active ? '' : opt }))}
                            >
                              {opt}
                            </SteadyButton>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                  {activeFilterCount > 0 && (
                    <SteadyButton size="compact" tone="ghost" onClick={() => setFilters({})}>{t.resetFilters}</SteadyButton>
                  )}
                </div>
              </SteadyPopover>
            )}
            {columns.length > 1 && (
              <SteadyPopover
                align="start"
                size="sm"
                title={t.columnVisibility}
                trigger={
                  <SteadyButton size="compact" tone="outline">
                    <Columns3 size={13} aria-hidden="true" /> {t.columns}
                  </SteadyButton>
                }
              >
                <div className="cx-data-grid-popover-body">
                  <div className="cx-data-grid-columns-list">
                    {columns.map((col, index) => (
                      <SteadyCheckbox
                        key={col.key}
                        label={col.header}
                        checked={index === 0 || !hiddenKeys.has(col.key)}
                        disabled={index === 0}
                        onChange={checked =>
                          setHiddenKeys(prev => {
                            const next = new Set(prev)
                            if (checked) next.delete(col.key)
                            else next.add(col.key)
                            return next
                          })
                        }
                      />
                    ))}
                  </div>
                  {hiddenKeys.size > 0 && (
                    <SteadyButton size="compact" tone="ghost" onClick={() => setHiddenKeys(new Set())}>{t.showAllColumns}</SteadyButton>
                  )}
                </div>
              </SteadyPopover>
            )}
          </div>
        )}

        <div className="cx-data-grid-toolbar-group">
          <SteadyButton
            size="compact"
            tone="ghost"
            onClick={() => setDensity(density === 'compact' ? 'comfortable' : 'compact')}
          >
            {density === 'compact' ? t.compactRows : t.standardRows}
          </SteadyButton>
          {canEdit && (
            <>
              <SteadyIconButton
                label={t.undo}
                icon={<Undo2 size={14} />}
                disabled={undoStack.length === 0}
                onClick={handleUndo}
              />
              <SteadyIconButton
                label={t.redo}
                icon={<Redo2 size={14} />}
                disabled={redoStack.length === 0}
                onClick={handleRedo}
              />
            </>
          )}
          <SteadyIconButton
            label={t.copySelection}
            icon={<Copy size={14} />}
            disabled={!bounds && checkedRows.size === 0}
            onClick={copySelection}
          />
          <SteadyIconButton
            label={t.exportCsv}
            icon={<Download size={14} />}
            disabled={processedRows.length === 0}
            onClick={exportCsv}
          />
        </div>
      </div>

      {error && (
        <div className="cx-data-grid-error" role="alert">
          <span>{error}</span>
          <SteadyButton size="compact" tone="ghost" onClick={() => setError('')}>{t.close}</SteadyButton>
        </div>
      )}

      <div
        ref={viewportRef}
        className="cx-data-grid-viewport"
        style={{ maxBlockSize: height }}
        onScroll={event => setScrollTop(event.currentTarget.scrollTop)}
      >
        <div
          role="grid"
          aria-label={label}
          aria-rowcount={processedRows.length + 1}
          aria-colcount={visibleColumns.length + 1}
          className="cx-data-grid-table"
        >
          <div role="row" aria-rowindex={1} className="cx-data-grid-header-row">
            <div role="columnheader" aria-colindex={1} className="cx-data-grid-gutter">
              <SteadyCheckbox
                label={t.selectFiltered}
                hideLabel
                checked={allVisibleChecked ? true : someVisibleChecked ? 'mixed' : false}
                disabled={processedRows.length === 0}
                onChange={toggleAllVisible}
              />
            </div>
            {visibleColumns.map((col, colIndex) => {
              const sorted = sort?.key === col.key ? sort.dir : undefined
              const width = colWidth(col)
              const align = col.align ?? (col.type === 'number' ? 'end' : 'start')
              return (
                <div
                  key={col.key}
                  role="columnheader"
                  aria-colindex={colIndex + 2}
                  aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : 'none'}
                  className="cx-data-grid-col-header"
                  style={{ inlineSize: width }}
                >
                  <button
                    type="button"
                    className="cx-data-grid-col-sort"
                    data-align={align}
                    data-sorted={sorted}
                    onClick={() => toggleSort(col.key)}
                  >
                    <span className="cx-data-grid-col-letter">{columnLetter(colIndex)}</span>
                    <span className="cx-data-grid-col-title">{col.header}</span>
                    {sorted === 'asc' && <ArrowUp size={12} aria-hidden="true" />}
                    {sorted === 'desc' && <ArrowDown size={12} aria-hidden="true" />}
                  </button>
                  <div
                    role="separator"
                    aria-orientation="vertical"
                    aria-valuenow={Math.round(100 * width / combinedWidth)}
                    aria-valuetext={width + ' px'}
                    aria-label={message(t.resizeColumn, { name: col.header })}
                    tabIndex={0}
                    className="cx-data-grid-resizer"
                    onPointerDown={event => {
                      event.preventDefault()
                      startResize(col, event.clientX)
                    }}
                    onDoubleClick={() => setWidths(prev => {
                      const next = { ...prev }
                      delete next[col.key]
                      return next
                    })}
                    onKeyDown={event => {
                      if (event.key === 'ArrowLeft') {
                        event.preventDefault()
                        setWidths(prev => ({ ...prev, [col.key]: Math.max(MIN_COL_WIDTH, colWidth(col) - 16) }))
                      } else if (event.key === 'ArrowRight') {
                        event.preventDefault()
                        setWidths(prev => ({ ...prev, [col.key]: colWidth(col) + 16 }))
                      }
                    }}
                  />
                </div>
              )
            })}
          </div>

          {processedRows.length === 0 ? (
            <div className="cx-data-grid-empty">{emptyText}</div>
          ) : (
            <>
              {topSpacer > 0 && <div style={{ blockSize: topSpacer }} aria-hidden="true" />}
              {processedRows.slice(firstVisible, lastVisible).map((row, sliceIndex) => {
                const rowIndex = firstVisible + sliceIndex
                const rowId = getRowId(row)
                const isRowChecked = checkedRows.has(rowId)
                return (
                  <div
                    key={rowId}
                    role="row"
                    aria-rowindex={rowIndex + 2}
                    aria-selected={isRowChecked || undefined}
                    data-row-selected={isRowChecked || undefined}
                    className="cx-data-grid-row"
                    style={{ blockSize: rowHeight }}
                  >
                    <div role="gridcell" aria-colindex={1} className="cx-data-grid-gutter">
                      <SteadyCheckbox
                        label={message(t.selectRow, { index: rowIndex + 1 })}
                        hideLabel
                        checked={isRowChecked}
                        onChange={checked =>
                          setCheckedRows(prev => {
                            const next = new Set(prev)
                            if (checked) next.add(rowId)
                            else next.delete(rowId)
                            return next
                          })
                        }
                      />
                    </div>
                    {visibleColumns.map((col, colIndex) => {
                      const width = colWidth(col)
                      const align = col.align ?? (col.type === 'number' ? 'end' : 'start')
                      const isActive = range?.focus.rowId === rowId && range?.focus.columnKey === col.key
                      const inRange = Boolean(
                        bounds &&
                        rowIndex >= bounds.top &&
                        rowIndex <= bounds.bottom &&
                        colIndex >= bounds.start &&
                        colIndex <= bounds.end,
                      )
                      const isCellEditing = editing?.cell.rowId === rowId && editing?.cell.columnKey === col.key
                      const tabStop = isActive || (!range && rowIndex === 0 && colIndex === 0)
                      const rawValue = row[col.key]
                      const rendered = col.format
                        ? col.format(rawValue, row)
                        : typeof rawValue === 'number'
                          ? numberFormat.format(rawValue)
                          : String(rawValue ?? '')

                      return (
                        <div
                          key={col.key}
                          role="gridcell"
                          aria-colindex={colIndex + 2}
                          aria-selected={inRange || undefined}
                          aria-readonly={!isColumnEditable(col) || undefined}
                          tabIndex={tabStop ? 0 : -1}
                          data-grid-row={rowId}
                          data-grid-col={col.key}
                          data-align={align}
                          data-active={isActive || undefined}
                          data-in-range={inRange || undefined}
                          data-editing={isCellEditing || undefined}
                          data-readonly={!isColumnEditable(col) || undefined}
                          className="cx-data-grid-cell"
                          style={{ inlineSize: width }}
                          onPointerDown={event => {
                            if (isCellEditing) return
                            if (editing && !commitEdit()) {
                              event.preventDefault()
                              return
                            }
                            draggingRef.current = true
                            selectCell(rowIndex, colIndex, event.shiftKey)
                          }}
                          onPointerEnter={() => {
                            if (!draggingRef.current || editing) return
                            const nextFocus: GridCell = { rowId, columnKey: col.key }
                            setRange(prev => (prev ? { anchor: prev.anchor, focus: nextFocus } : { anchor: nextFocus, focus: nextFocus }))
                          }}
                          onDoubleClick={() => {
                            if (isColumnEditable(col)) {
                              startEdit({ rowId, columnKey: col.key })
                            }
                          }}
                          onKeyDown={event => handleCellKeyDown(event, rowIndex, colIndex)}
                        >
                          {isCellEditing ? (
                            col.type === 'select' && col.options?.length ? (
                              <div
                                className="cx-data-grid-select-wrap"
                                onPointerDown={event => event.stopPropagation()}
                                onKeyDown={event => {
                                  if (event.key === 'Escape') {
                                    event.stopPropagation()
                                    setEditing(null)
                                    setError('')
                                    requestAnimationFrame(() => focusCellDom(rowId, col.key))
                                  }
                                }}
                              >
                                <SteadyOptionMenu
                                  label={col.header}
                                  value={editing.draft}
                                  options={col.options.map(opt => ({ value: opt, label: opt }))}
                                  onChange={nextVal => {
                                    setEditing(prev => (prev ? { ...prev, draft: nextVal } : prev))
                                    commitEdit(nextVal)
                                  }}
                                />
                              </div>
                            ) : (
                              <input
                                ref={editorRef}
                                type="text"
                                inputMode={col.type === 'number' ? 'decimal' : 'text'}
                                aria-label={message(t.editCell, { name: col.header })}
                                className="cx-data-grid-editor"
                                value={editing.draft}
                                onChange={event => {
                                  setEditing(prev => (prev ? { ...prev, draft: event.target.value } : prev))
                                  if (error) setError('')
                                }}
                                onBlur={() => { commitEdit() }}
                                onKeyDown={event => {
                                  event.stopPropagation()
                                  if (event.key === 'Enter') {
                                    event.preventDefault()
                                    if (commitEdit()) selectCell(rowIndex + 1, colIndex, false)
                                  } else if (event.key === 'Tab') {
                                    event.preventDefault()
                                    if (commitEdit()) selectCell(rowIndex, colIndex + (event.shiftKey ? -1 : 1), false)
                                  } else if (event.key === 'Escape') {
                                    event.preventDefault()
                                    setEditing(null)
                                    setError('')
                                    requestAnimationFrame(() => focusCellDom(rowId, col.key))
                                  }
                                }}
                              />
                            )
                          ) : (
                            <span className="cx-data-grid-cell-text">{rendered}</span>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )
              })}
              {bottomSpacer > 0 && <div style={{ blockSize: bottomSpacer }} aria-hidden="true" />}
            </>
          )}

          {hasSummary && processedRows.length > 0 && (
            <div role="row" className="cx-data-grid-summary-row">
              <div role="gridcell" className="cx-data-grid-gutter">
                <span className="cx-data-grid-summary-title" title={t.summary}>{t.summary}</span>
              </div>
              {visibleColumns.map(col => {
                const width = colWidth(col)
                const align = col.align ?? (col.type === 'number' ? 'end' : 'start')
                const computed = col.summary ? computeGridSummary(processedRows, col.key, col.summary) : undefined
                return (
                  <div
                    key={col.key}
                    role="gridcell"
                    data-align={align}
                    className="cx-data-grid-summary-cell"
                    style={{ inlineSize: width }}
                  >
                    {col.summary && computed !== undefined ? (
                      <>
                        <span className="cx-data-grid-summary-label">{t[col.summary]}</span>
                        <span>{col.formatSummary ? col.formatSummary(computed) : numberFormat.format(computed)}</span>
                      </>
                    ) : null}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      <footer className="cx-data-grid-statusbar">
        <span>{message(t.totalRows, { count: processedRows.length.toLocaleString(locale) })}</span>
        <div className="cx-data-grid-status-metrics">
          {selectionStats && (
            <>
              <span className="cx-data-grid-coord" data-grid-coord>{selectionStats.coord}</span>
              <span>{message(t.selectedCells, { count: selectionStats.count.toLocaleString(locale) })}</span>
              {selectionStats.numCount > 0 && (
                <>
                  <span>{t.selectionSum} {numberFormat.format(selectionStats.sum)}</span>
                  <span>{t.average} {numberFormat.format(selectionStats.average)}</span>
                </>
              )}
            </>
          )}
        </div>
        <span className="cx-visually-hidden" role="status" aria-live="polite">{statusMessage}</span>
      </footer>
    </div>
  )
}

export {
  SteadyDataGrid as DataGrid,
  type SteadyDataGridProps as DataGridProps,
  type SteadyDataGridColumn as DataGridColumn,
}
