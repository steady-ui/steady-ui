import { message } from '../tokens/control-messages'
import { useSteadyConfig } from '../tokens/provider'
import { useState, type ReactNode } from 'react'
import { PrimitiveIcon } from '../tokens/primitive-icons'
import { SteadyButton, SteadyIconButton } from './button'
import { SteadyCheckbox } from './forms'
import { SteadyPopover } from './overlays'
import { TableView, type TableColumn, type TableProps } from './table'
import './data-table.css'

export type DataTableColumn<Row> = Omit<TableColumn<Row>, 'header' | 'width'> & {
  header: string
  /** Pixel width. Values below 80 are clamped for the header and sort control. */
  width?: number
}

export type DataTableProps<Row> = Omit<TableProps<Row>, 'columns' | 'maxHeight' | 'stickyHeader' | 'groupBy'> & {
  columns: readonly DataTableColumn<Row>[]
  /** Maximum viewport height in pixels. */
  maxHeight?: number
  /** Visible keys in display order. The first column always identifies the record. */
  columnKeys?: readonly string[]
  defaultColumnKeys?: readonly string[]
  onColumnKeysChange?: (keys: string[]) => void
  freezeFirstColumn?: boolean
  /** Compact inline filter/search/action controls merged into the single top bar beside record count and column management. */
  toolbar?: ReactNode
  footer?: ReactNode
}

export function DataTable<Row>({
  columns, columnKeys, defaultColumnKeys, onColumnKeysChange, freezeFirstColumn = true,
  maxHeight = 400, caption, captionHidden, toolbar, footer, className = '', ...table
}: DataTableProps<Row>) {
  const { messages: t, locale } = useSteadyConfig()
  const [localKeys, setLocalKeys] = useState(defaultColumnKeys)
  const all = columns.map(column => column.key)
  const first = all[0]
  const keys = [...new Set([first, ...(columnKeys ?? localKeys ?? all)])].filter(key => all.includes(key))
  const byKey = new Map(columns.map(column => [column.key, column]))
  const visible = keys.map(key => {
    const column = byKey.get(key)!
    return { ...column, width: column.width && Number.isFinite(column.width) ? Math.max(80, column.width) : 144 }
  })
  function change(next: string[]) {
    if (columnKeys === undefined) setLocalKeys(next)
    onColumnKeysChange?.(next)
  }
  function move(index: number, delta: number) {
    const next = keys.slice()
    const [key] = next.splice(index, 1)
    next.splice(index + delta, 0, key)
    change(next)
  }

  return <div className={('cx-data-table ' + className).trim()} data-frozen={freezeFirstColumn || undefined}>
    <div className="cx-data-table-bar">
      <span className={captionHidden ? 'sr-only' : 'cx-data-table-caption'}>{caption}</span>
      {toolbar ? <div className="cx-data-table-toolbar">{toolbar}</div> : null}
      <span className="cx-data-table-count">{message(table.data.length === 1 ? t.rowCountOne : t.rowCount, { count: table.data.length.toLocaleString(locale) })}</span>
      {columns.length > 1 && (columnKeys === undefined || onColumnKeysChange) &&
        <SteadyPopover align="end" size="sm" title={t.columnSettings} trigger={<SteadyButton size="compact">{t.manageColumns}</SteadyButton>}>
          <div className="cx-data-table-columns">
            {[...keys, ...all.filter(key => !keys.includes(key))].map(key => {
              const index = keys.indexOf(key)
              const label = byKey.get(key)!.header
              return <div key={key}>
                <SteadyCheckbox label={label} checked={index >= 0} disabled={key === first}
                  onChange={checked => change(checked ? [...keys, key] : keys.filter(item => item !== key))} />
                {index > 0 && <>
                  <SteadyIconButton label={message(t.moveUp, { name: label })} icon={<PrimitiveIcon name="chevronUp" size={14} />}
                    disabled={index === 1} onClick={() => move(index, -1)} />
                  <SteadyIconButton label={message(t.moveDown, { name: label })} icon={<PrimitiveIcon name="chevronDown" size={14} />}
                    disabled={index === keys.length - 1} onClick={() => move(index, 1)} />
                </>}
              </div>
            })}
          </div>
          <SteadyButton size="compact" tone="ghost" onClick={() => change(all)}>{t.resetColumns}</SteadyButton>
        </SteadyPopover>}
    </div>
    <TableView {...table} caption={caption} captionHidden columns={visible} stickyHeader
      windowHeight={Number.isFinite(maxHeight) ? Math.max(120, maxHeight) : 400} />
    {footer != null && <div className="cx-data-table-footer">{footer}</div>}
  </div>
}

export { DataTable as SteadyDataTable }
