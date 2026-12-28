import { useSteadyText } from '../tokens/locale'
import { useState, type CSSProperties, type KeyboardEvent } from 'react'
import { ChartReadout } from '../charts/chart-readout'
import '../charts/calendar-heatmap.css'

export type CalendarTile = {
  key: string
  label: string
  reading: string
  value: number | null
  heading: string
  fields: readonly { label: string; value: string }[]
  selected: boolean
  available: boolean
  strength?: number
  /** A goal ring replaces the numeric line. An empty track represents a recorded zero. */
  progress?: number | null
  weekend?: boolean
}

const chineseWeekdays = ['日', '一', '二', '三', '四', '五', '六']

export function CalendarGrid({
  tiles,
  columns,
  label,
  daily,
  monthLabels,
  weekStartsOn = 0,
  onSelect,
  onInspect,
}: {
  tiles: readonly (CalendarTile | null)[]
  columns: number
  label: string
  daily: boolean
  monthLabels?: readonly { column: number; label: string }[]
  weekStartsOn?: 0 | 1
  onSelect: (id: string) => void
  onInspect?: (id?: string) => void
}) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const weekdays = isEnglish ? ['Su','Mo','Tu','We','Th','Fr','Sa'] : chineseWeekdays
  const orderedWeekdays = weekStartsOn === 1 ? [...weekdays.slice(1), weekdays[0]] : weekdays
  const [focused, setFocused] = useState('')
  const [inspected, setInspected] = useState<number | null>(null)
  function inspect(index: number | null) {
    if (onInspect) onInspect(index === null ? undefined : tiles[index]?.key)
    else setInspected(index)
  }
  const inspectedTile = inspected === null ? null : tiles[inspected]
  const weekly = monthLabels !== undefined
  const canInspect = (tile: CalendarTile | null | undefined) => tile != null && (weekly || tile.available)
  const active =
    tiles.find((c) => canInspect(c) && c?.key === focused) ??
    tiles.find((c) => c?.available && c.selected) ??
    tiles.find((tile, index) => (!weekly || index % columns === 0) && canInspect(tile))
  function move(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey || event.defaultPrevented) return
    const target = event.target
    if (!(target instanceof HTMLButtonElement)) return
    const i = Number(target.dataset.cell),
      rowStart = Math.floor(i / columns) * columns,
      rowEnd = Math.min(tiles.length, rowStart + columns)
    let next = i,
      step = 1,
      min = 0,
      max = tiles.length
    switch (event.key) {
      case 'ArrowLeft':
        step = -1
        min = rowStart
        next += step
        break
      case 'ArrowRight':
        max = rowEnd
        next += step
        break
      case 'ArrowUp':
        step = -columns
        next += step
        break
      case 'ArrowDown':
        step = columns
        next += step
        break
      case 'Home':
        next = rowStart
        max = rowEnd
        break
      case 'End':
        next = rowEnd - 1
        min = rowStart
        step = -1
        break
      default:
        return
    }
    while (next >= min && next < max && !canInspect(tiles[next])) next += step
    if (next === i || next < min || next >= max) return
    const button = event.currentTarget.querySelector<HTMLButtonElement>('button[data-cell="' + next + '"]')
    if (button) {
      event.preventDefault()
      button.focus()
    }
  }
  return (
    <div
      className="cx-cal-grid"
      data-period={!daily || undefined}
      data-weekly={weekly || undefined}
      role="grid"
      aria-label={label}
      style={{ '--cx-cal-cols': columns } as CSSProperties}
      onKeyDown={move}
    >
      {!!monthLabels?.length && <div className="cx-heatmap-months" aria-hidden="true">
        {monthLabels.map(({ column, label }) =>
          <span key={column} style={{ gridColumn: column + 2 }}>{label}</span>
        )}
      </div>}
      {daily && !weekly && (
        <div role="row">
          {orderedWeekdays.map((d, i) => {
            const actualDay = (i + weekStartsOn) % 7
            return (
              <span
                role="columnheader"
                aria-label={translate('Weekday ', '星期') + d}
                data-weekend={actualDay === 0 || actualDay === 6 || undefined}
                key={d}
              >
                {d}
              </span>
            )
          })}
        </div>
      )}
      {Array.from({ length: Math.ceil(tiles.length / columns) }, (_, r) => (
        <div role="row" key={r}>
          {weekly && <span className="cx-heatmap-weekday" role="rowheader" aria-label={translate('Weekday ', '星期') + orderedWeekdays[r]}>{orderedWeekdays[r]}</span>}
          {tiles.slice(r * columns, (r + 1) * columns).map((tile, j) => {
            if (!tile) return <span key={j} role="gridcell" aria-disabled="true" />
            const index = r * columns + j
            const description = [tile.heading, ...tile.fields.map(field => field.value)]
              .join(daily && !tile.available ? ' ' : ' · ')
            const content = tile.progress !== undefined ? (
              <span className="cx-cal-ring">
                {tile.progress !== null && <svg viewBox="0 0 36 36" fill="none" strokeWidth="3" aria-hidden="true">
                  <circle cx="18" cy="18" r="15" className="cx-cal-ring-track" />
                  {tile.progress > 0 && <circle cx="18" cy="18" r="15" pathLength="1"
                    transform="rotate(-90 18 18)" strokeLinecap="round" stroke="var(--cx-cal-positive)"
                    strokeDasharray={`${tile.progress} 1`} />}
                </svg>}
                <span className="cx-cal-date">{tile.label}</span>
              </span>
            ) : (
              <>
                <span className="cx-cal-date">{tile.label}</span>
                <span className="cx-cal-reading">{tile.reading}</span>
              </>
            )
            return (
              <div
                key={j}
                role="gridcell"
                aria-label={!tile.available && !weekly ? description : undefined}
                data-readout-anchor={index === inspected || undefined}
                aria-selected={tile.selected}
                aria-disabled={!tile.available || undefined}
                onPointerEnter={event => { if (event.pointerType !== 'touch') inspect(index) }}
                onPointerLeave={() => inspect(null)}
              >
                {canInspect(tile) ? (
                  <button
                    type="button"
                    className="cx-cal-tile"
                    data-cell={index}
                    data-day={tile.progress !== undefined ? tile.key : undefined}
                    data-sign={tile.value === null ? undefined : Math.sign(tile.value)}
                    data-empty={!tile.available || undefined}
                    style={tile.strength === undefined ? undefined : { '--cx-cal-strength': tile.strength + '%' } as CSSProperties}
                    data-weekend={tile.weekend || undefined}
                    aria-pressed={tile.selected}
                    aria-disabled={!tile.available || undefined}
                    aria-label={description}
                    tabIndex={active?.key === tile.key ? 0 : -1}
                    onFocus={() => { setFocused(tile.key); inspect(index) }}
                    onBlur={() => inspect(null)}
                    onClick={() => {
                      if (weekly) inspect(index)
                      if (tile.available) onSelect(tile.key)
                    }}
                  >
                    {!weekly && content}
                  </button>
                ) : (
                  <span
                    className="cx-cal-tile"
                    data-empty=""
                    aria-label={description}
                  >
                    {content}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      ))}
      {inspectedTile && inspected !== null && <ChartReadout heading={inspectedTile.heading}
        fields={inspectedTile.fields} atStart={inspected % columns >= columns / 2} onDismiss={() => inspect(null)} />}
    </div>
  )
}
