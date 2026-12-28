import { numberFormat } from '../tokens/number-formats'
import { useSteadyConfig } from '../tokens/provider'
import { useSteadyText } from '../tokens/locale'
import { createContext, useContext, useEffect, useId, useRef, useState } from 'react'
import type { MouseEvent, PointerEvent, ReactNode } from 'react'
import { ChartNoAxesColumn, Table2 } from 'lucide-react'
import { SteadyResourceCard } from '../blocks/resource-card'
import { SteadyBadge } from '../primitives/feedback'
import { SteadyIconButton } from '../primitives/button'
import { ChartReadout } from './chart-readout'
import './finance-chart.css'

export type ChartContext = { title?: string; subtitle?: string; sample?: boolean }
export type Value = number | null
export type FieldName<T, V> = Extract<{ [K in keyof T]-?: T[K] extends V ? K : never }[keyof T], string>
export type Column = {
  label: string; masked?: boolean; unit?: string; digits?: number; color?: string
  mark?: 'line' | 'area' | 'bar'; dashed?: boolean; colorAt?: (index: number) => string
}
export type Row = { day?: string; label: string; values: readonly Value[] }
export const blue = 'var(--cx-finance-blue)', purple = 'var(--cx-finance-purple)', lime = 'var(--cx-finance-lime)'
export const gain = 'var(--cx-market-red)', loss = 'var(--cx-market-teal)'
export function changeColor(value: Value | undefined) {
  if (!finite(value) || value === 0) return 'var(--cx-secondary)'
  return value > 0 ? gain : loss
}
export const amber = 'var(--cx-chart-amber)'
export const palette = [blue, purple, lime, amber]
export const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
export const valid = (v: unknown): Value => finite(v) ? v : null
export function numberText(v: Value | undefined, digits = 2, locale = 'zh-CN') {
  return finite(v) ? numberFormat(locale, digits).format(v) : '—'
}
function reading(v: Value | undefined, col: Column, locale: string) {
  return finite(v) && col.masked ? '••••' : finite(v) ? numberText(v, col.digits, locale) + (col.unit ?? '') : '—'
}

export const left = 46, top = 14, bottom = 150
export const right = (w: number) => w - 12
export const slot = (w: number, count: number, plotLeft = left) => (right(w) - plotLeft) / Math.max(1, count)
export const center = (w: number, count: number, i: number, plotLeft = left) => plotLeft + (i + .5) * slot(w, count, plotLeft)
export const clamp = (v: number, max: number) => Math.max(0, Math.min(max, v))
export function extent(values: Iterable<Value>, zero = false): [number, number] {
  let low = zero ? 0 : Infinity, high = zero ? 0 : -Infinity
  for (const v of values) if (finite(v)) { low = Math.min(low, v); high = Math.max(high, v) }
  if (!finite(low)) return [0, 1]
  if (high > low) return [low, high]
  if (zero) return [0, 1]
  const padding = Math.abs(low) * .03 || 1
  return [low - padding, high + padding]
}
export function project(v: number, domain: readonly [number, number], start: number, end: number) {
  return start + (v - domain[0]) / (domain[1] - domain[0]) * (end - start)
}
function axisTick(value: number, unit: string, locale: string) {
  const text = Math.abs(value) >= 10000 ? numberFormat(locale, 'compact').format(value) : numberText(value, Math.abs(value) < 1 ? 3 : 2, locale)
  return text + unit
}
const labelWidth = (text: string) => Array.from(text).reduce((width, char) =>
  width + (/[0-9.,-]/.test(char) ? 7 : 12), 0)
export function axisInset(domain: [number, number], unit: string, middle: boolean, locale = 'zh-CN') {
  const ticks = middle ? [...domain, (domain[0] + domain[1]) / 2] : domain
  return Math.max(left, ...ticks.map(value => labelWidth(axisTick(value, unit, locale)) + 11))
}
export function Axis({ width, domain, yBottom = bottom, yTop = top, zero = true, masked = false, side = 'left', middle = false, unit = '', plotLeft = left, zeroLine = false }: {
  width: number; domain: [number, number]; yBottom?: number; yTop?: number; zero?: boolean; masked?: boolean; side?: 'left' | 'right'; middle?: boolean
  unit?: string; plotLeft?: number; zeroLine?: boolean
}) {
  const { locale } = useSteadyConfig()
  const crosses = zero && domain[0] <= 0 && domain[1] >= 0
  const baseline = crosses ? project(0, domain, yBottom, yTop) : yBottom
  const x = side === 'right' ? right(width) + 7 : plotLeft - 7
  function tick(value: number, y: number) {
    const text = masked ? '••••' : axisTick(value, unit, locale)
    const available = x - 4
    const fit = !masked && side === 'left' && labelWidth(text) > available
    return <text x={x} y={y} textLength={fit ? available : undefined} lengthAdjust={fit ? 'spacingAndGlyphs' : undefined}>{text}</text>
  }
  const showZero = crosses && baseline > yTop + 22 && baseline < yBottom - 22
  const dashedZero = crosses && zeroLine
  const midY = (yTop + yBottom) / 2
  return <g className="cx-fchart-axis" data-y-axis={side} textAnchor={side === 'right' ? 'start' : 'end'}>
    {side === 'left' && <>
      {!(dashedZero && baseline === yTop) && <line x1={plotLeft} x2={right(width)} y1={yTop} y2={yTop} className="cx-fchart-gridline" />}
      {middle && !showZero && !(dashedZero && baseline === midY) && <line x1={plotLeft} x2={right(width)} y1={midY} y2={midY} className="cx-fchart-gridline" />}
      <line x1={plotLeft} x2={right(width)} y1={baseline} y2={baseline} className={dashedZero ? 'cx-fchart-zero' : undefined} />
    </>}
    {tick(domain[1], yTop + 4)}
    {tick(domain[0], yBottom)}
    {showZero ? tick(0, baseline + 3) : middle && tick((domain[0] + domain[1]) / 2, midY + 3)}
  </g>
}
export function Labels({ labels, width, y = bottom + 19, plotLeft = left }: { labels: readonly string[]; width: number; y?: number; plotLeft?: number }) {
  if (!labels.length) return null
  // Reserve both endpoints, then place only labels whose complete text fits the gap.
  const box = (i: number) => {
    const size = Math.min(width, Array.from(labels[i]).reduce((n, c) => n + (c.charCodeAt(0) > 255 ? 11 : 6.7), 0))
    const x = Math.max(size / 2, Math.min(width - size / 2, center(width, labels.length, i, plotLeft)))
    return { i, x, start: x - size / 2, end: x + size / 2 }
  }
  const first = box(0), last = box(labels.length - 1)
  const ticks = [first]
  for (let i = 1; i < labels.length - 1; i++) {
    const t = box(i)
    if (t.start >= ticks[ticks.length-1].end + 16 && t.end + 16 <= last.start) ticks.push(t)
  }
  if (labels.length > 1 && last.start > first.end + 4) ticks.push(last)
  return <g className="cx-fchart-axis">{ticks.map(t =>
    <text key={t.i} x={t.x} y={y} textAnchor="middle">{labels[t.i]}</text>)}</g>
}

// Linked trading panes publish calendar keys; all other charts keep their local cursor.
export type TradingCursor = {
  day: string | null; select: (day: string | null) => void; open?: (day: string) => void
  selectedDay?: string; commit?: (day: string) => void
  clearOnLeave?: boolean; range?: (start: string, end: string) => void; resetRange?: () => void
}
const TradingDayCursor = createContext<(TradingCursor & { inspectedPlot: HTMLElement | null; inspect: (plot: HTMLElement | null) => void }) | null>(null)
export function LinkedCharts({ value, children }: { value: TradingCursor; children: ReactNode }) {
  // A ledger or an indicator switch can retain its trading day after the readout closes.
  const [inspectedPlot, inspect] = useState<HTMLElement | null>(null)
  return <TradingDayCursor.Provider value={{ ...value, inspectedPlot, inspect }}>{children}</TradingDayCursor.Provider>
}
// Embedded charts share the surface of the surrounding investment card.
export const EmbeddedChart = createContext(false)

type Surface = { width: number; active: number | null; uid: string }
type PlotBounds = { left: number; right: number; top: number; bottom: number }
type ChartProps = ChartContext & {
  keyBelowTitle?: boolean; description?: string; headerControl?: ReactNode | ((resumeInspection: () => void) => ReactNode); seriesKey?: readonly Column[]
  title: string; columns: readonly Column[]; rows: readonly Row[]; children: (surface: Surface) => ReactNode
  showReadout?: boolean; tableOpen?: boolean; onTableChange?: (open: boolean) => void
  plottedColumns?: number; height?: number; gridColumns?: number; rowStep?: number; initialIndex?: number; legend?: ReactNode
  locate?: (x: number, y: number, width: number) => number
  plotBounds?: (width: number) => PlotBounds
  onSelectIndex?: (index: number) => void
}

export function FinanceChart({ title, subtitle, sample, columns, plottedColumns = columns.length, rows, children, height = 176, gridColumns, rowStep, initialIndex, legend, locate, plotBounds, onSelectIndex, description, headerControl, seriesKey, keyBelowTitle, showReadout = true, tableOpen, onTableChange }: ChartProps) {
  const translate = useSteadyText()
  const { locale } = useSteadyConfig()
  const uid = useId()
  const container = useRef<HTMLDivElement>(null)
  const surface = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(480)
  const [localIndex, setLocalIndex] = useState<number | null>(null)
  const cursor = useContext(TradingDayCursor)
  const embedded = useContext(EmbeddedChart)
  const [localTable, setLocalTable] = useState(false)
  const table = tableOpen ?? localTable
  useEffect(() => {
    if (!container.current) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setWidth(entry.contentRect.width)
    })
    observer.observe(container.current)
    return () => observer.disconnect()
  }, [])
  const hasData = rows.some(row => row.values.some((value, i) => i < plottedColumns && finite(value)))
  const last = rows.length - 1
  const matched = cursor?.day != null ? rows.findIndex(r => (r.day ?? r.label) === cursor.day) : -1
  const index = cursor ? (matched < 0 ? null : matched) : localIndex !== null && localIndex <= last ? localIndex : null
  function setIndex(next: number | null, commit = false) {
    if (cursor) {
      const row = next === null ? undefined : rows[next]
      const day = row?.day ?? row?.label ?? null
      cursor.inspect(next === null ? null : surface.current)
      cursor.select(day)
      if (commit && day) cursor.commit?.(day)
    } else setLocalIndex(next)
  }
  function resumeInspection() {
    if (cursor?.day && surface.current) cursor.inspect(surface.current)
  }
  function stopInspecting() {
    if (cursor && !cursor.clearOnLeave) cursor.inspect(null)
    else setIndex(null)
  }
  function toggleTable() {
    if (tableOpen === undefined) setLocalTable(!table)
    onTableChange?.(!table)
    stopInspecting()
  }
  const Frame = cursor || embedded ? 'div' : SteadyResourceCard
  const active = cursor && !cursor.inspectedPlot ? null : index
  const pinned = cursor?.selectedDay !== undefined ? rows.findIndex(row => (row.day ?? row.label) === cursor.selectedDay) : -1
  const marker = active ?? (pinned >= 0 ? pinned : null)
  const selected = clamp(marker ?? index ?? initialIndex ?? last, last)
  const row = rows[selected]
  const dragStart = useRef<{index:number; x:number; y:number; pointer:number} | null>(null)
  const beforeTouch = useRef<{ id: number; day: string | null; plot: HTMLElement | null } | null>(null)
  const suppressClick = useRef(false)
  const [brush,setBrush] = useState<[number,number] | null>(null)
  const plot = plotBounds?.(width)
  const categoryWidth = ((plot?.right ?? right(width)) - (plot?.left ?? left)) / Math.max(1, rows.length)
  function pointerPosition(event: MouseEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    return { x: (event.clientX - rect.left) * width / rect.width, y: (event.clientY - rect.top) * height / rect.height }
  }
  function indexAt({ x, y }: { x: number; y: number }) {
    return clamp(locate ? locate(x, y, width) : Math.floor((x - (plot?.left ?? left)) / categoryWidth), last)
  }
  function selectIndex(next: number) {
    if (hasData && rows[next]) onSelectIndex?.(next)
  }
  function clickPlot(event: MouseEvent<HTMLDivElement>) {
    const suppressed = suppressClick.current
    suppressClick.current = false
    const point = event.detail ? pointerPosition(event) : null
    const next = point ? indexAt(point) : selected
    if (cursor?.commit) setIndex(next, true)
    else if (!suppressed && row.day) cursor?.open?.(row.day)
    if (!onSelectIndex || suppressed) return
    if (point && plot && (point.x < plot.left || point.x > plot.right || point.y < plot.top || point.y > plot.bottom)) return
    if (point || active !== null) selectIndex(next)
  }
  // Switching indicators can fire pointerenter under a stationary mouse. Only a move or press should change the day.
  function inspect(event: PointerEvent<HTMLDivElement>) {
    const next = indexAt(pointerPosition(event))
    const start = dragStart.current
    if (start?.pointer === event.pointerId) {
      if (onSelectIndex && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 6) suppressClick.current = true
      if (cursor?.range) setBrush([start.index, next])
    }
    setIndex(next)
  }
  function startBrush(event:PointerEvent<HTMLDivElement>) {
    if(event.button!==0)return
    suppressClick.current=false
    if (event.isPrimary && event.pointerType === 'touch' && cursor && !cursor.range) {
      beforeTouch.current = { id: event.pointerId, day: cursor.day, plot: cursor.inspectedPlot }
    }
    inspect(event)
    if (!cursor?.range && !onSelectIndex) return
    dragStart.current = { index: indexAt(pointerPosition(event)), x: event.clientX, y: event.clientY, pointer: event.pointerId }
    if (cursor?.range) event.currentTarget.setPointerCapture(event.pointerId)
  }
  function cancelPointer(event: PointerEvent<HTMLDivElement>) {
    dragStart.current = null
    setBrush(null)
    if (onSelectIndex) suppressClick.current = true
    const previous = beforeTouch.current
    beforeTouch.current = null
    // Native vertical scrolling cancels the tentative touch selection.
    if (previous?.id === event.pointerId && cursor) {
      cursor.select(previous.day)
      cursor.inspect(previous.plot)
    } else setIndex(null)
  }
  function endBrush(event:PointerEvent<HTMLDivElement>) {
    beforeTouch.current = null
    const start=dragStart.current
    if(!start || start.pointer!==event.pointerId)return
    const end = indexAt(pointerPosition(event))
    if (onSelectIndex && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 6) suppressClick.current = true
    if (cursor?.range && Math.abs(event.clientX - start.x) > 6 && start.index !== end) {
      const first = rows[Math.min(start.index, end)], final = rows[Math.max(start.index, end)]
      const from = first?.day ?? first?.label, to = final?.day ?? final?.label
      if (from && to) { suppressClick.current = true; cursor.range(from, to) }
    }
    dragStart.current=null;setBrush(null)
    if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId)

  }
  const key = hasData && seriesKey && seriesKey.length >= (keyBelowTitle ? 1 : 2) && <div className="cx-series-key" aria-label={translate('Legend', "图例")}>
    {seriesKey.map((s, i) => <span key={i} title={s.label}>
      <i aria-hidden="true" data-mark={s.dashed ? 'dashed' : s.mark ?? 'line'} style={{ color: s.color }} />{s.label}
    </span>)}
  </div>
  return <article className="cx-finance cx-fchart" aria-labelledby={headerControl ? undefined : uid + '-title'} aria-label={headerControl ? title : undefined}>
    <Frame className={embedded ? 'cx-fchart-inline' : 'cx-finance-card'}>
      <header className="cx-finance-header" data-readout-controls>
        {headerControl ? <>{typeof headerControl === 'function' ? headerControl(resumeInspection) : headerControl}{key}</> : <div className="cx-finance-identity">
          <div className="cx-fchart-title" data-key-below={keyBelowTitle || undefined}><h3 id={uid + '-title'}>{title}</h3>{key}</div>
          {subtitle && <p>{subtitle}</p>}
        </div>}
        {sample && <SteadyBadge variant="outline">{translate('Sample data', '模拟数据')}</SteadyBadge>}
        {rows.length > 0 && <SteadyIconButton label={table ? translate('Show chart', '显示图表') : translate('View data table', '查看数据表')} aria-pressed={table}
          icon={table ? <ChartNoAxesColumn size={15} /> : <Table2 size={15} />} onClick={toggleTable} />}
      </header>
      <div className="cx-fchart-body" ref={container}>
        {table ? <div className="cx-fchart-table" style={{ height }}><table aria-label={title + translate('Data table', '数据表')}>
          <thead><tr><th scope="col">{translate('Observation', '观测项')}</th>{columns.map((c, i) => <th key={i} scope="col">{c.label}{c.unit && ' (' + c.unit + ')'}</th>)}</tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i}><th scope="row">{r.label}</th>{columns.map((c, j) => <td key={j}>{c.masked ? reading(r.values[j], c, locale) : numberText(r.values[j], c.digits, locale)}</td>)}</tr>)}</tbody>
        </table></div> : !hasData && !(cursor && rows.length) ? <div className="cx-finance-empty" style={rows.length ? { minHeight: height } : undefined}>{translate('No data to plot', '暂无可绘制数据')}</div> : <>
          <div ref={surface} className="cx-fchart-surface" data-selectable={hasData && !!onSelectIndex || undefined} data-linked-readout-source={!showReadout || undefined} data-trading-day={row.day} role="slider" tabIndex={0} aria-label={title + translate('Inspect', '查值')} aria-description={description} aria-keyshortcuts={onSelectIndex ? 'Enter' : undefined} aria-valuemin={0} aria-valuemax={last}
            aria-valuenow={selected} aria-valuetext={[row.label, ...columns.map((c, i) => c.label + ' ' + reading(row.values[i], c, locale))].join('，')}
            onClick={onSelectIndex || cursor?.commit || (cursor?.open && row.day) ? clickPlot : undefined}
            onPointerMove={inspect} onPointerDown={startBrush} onPointerUp={endBrush} onLostPointerCapture={()=>{dragStart.current=null;setBrush(null)}} onPointerCancel={cancelPointer}
            onPointerLeave={e => { if (e.pointerType !== 'touch') stopInspecting() }}
            onBlur={stopInspecting} onFocus={() => setIndex(selected)}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                if (row.day && cursor?.commit) { e.preventDefault(); cursor.commit(row.day) }
                else if (row.day && cursor?.open) { e.preventDefault(); cursor.open(row.day) }
                if (onSelectIndex && active !== null) { e.preventDefault(); if (!e.repeat) selectIndex(active) }
                return
              }
              if (e.key === 'Escape') { cursor?.resetRange?.();setIndex(null); return }
              const vertical = gridColumns ?? rowStep ?? -1
              const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: vertical, ArrowUp: -vertical }
              if (e.key === 'Home' || e.key === 'End') {
                e.preventDefault()
                setIndex(e.key === 'Home' ? 0 : last, true)
              } else if (Object.hasOwn(steps, e.key)) {
                e.preventDefault()
                const next = selected + steps[e.key]
                if (gridColumns) {
                  const horizontal = e.key === 'ArrowLeft' || e.key === 'ArrowRight'
                  const crossesRow = Math.floor(next / gridColumns) !== Math.floor(selected / gridColumns)
                  if (next < 0 || next > last || (horizontal && crossesRow)) return
                }
                setIndex(clamp(next, last), true)
              }
            }}>
            <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
              {children({ width, active: marker, uid })}
              {brush && brush[0]!==brush[1] && <rect x={(plot?.left ?? left) + (Math.min(...brush) + .5) * categoryWidth} y={top} width={Math.abs(brush[1] - brush[0]) * categoryWidth} height={height - top - 24} fill="var(--cx-market-blue)" opacity=".15"/>}
              {!hasData && <text x={width / 2} y={height / 2} textAnchor="middle" className="cx-fchart-label">{translate('No data to plot', '暂无可绘制数据')}</text>}
            </svg>
            {showReadout && active !== null && <ChartReadout className="cx-fchart-reading" atStart={selected >= last / 2}
              linkedSource={cursor?.inspectedPlot?.hasAttribute('data-linked-readout-source') ? cursor.inspectedPlot : null}
              heading={row.label} onDismiss={stopInspecting} fields={columns.map((c, j) => ({
                label: c.label, value: reading(row.values[j], c, locale),
                marker: c.color && <i data-mark={c.dashed ? 'dashed' : c.mark} style={{ color: c.colorAt?.(selected) ?? c.color }} />,
              }))} />}
          </div>
        </>}
        {legend}
      </div>
    </Frame>
  </article>
}

