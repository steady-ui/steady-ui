import { useSteadyConfig } from '../tokens/provider'
import { useSteadyText } from '../tokens/locale'
import { Axis, FinanceChart, Labels, axisInset, center, changeColor, extent, finite, left, palette, project, right, slot, top } from './finance-chart'
import type { ComponentProps } from 'react'
import type { ChartContext, Column, Row, Value } from './finance-chart'

export const seriesDasharray = '5 4'

export type SeriesCurve = 'linear' | 'smooth' | 'step'
type Series = Column & { color: string; strokeWidth?: number; axis?: 'left' | 'right'; curve?: SeriesCurve }
type ReferenceLine = { value: number; label?: string }
type HighlightRange = { start: string; end: string; label?: string }
export type SeriesAnnotations = {
  yUnit?: string
  zeroLine?: boolean
  reference?: ReferenceLine | readonly ReferenceLine[]
  highlightRange?: HighlightRange | null
}
type SeriesChartProps<T> = ChartContext & Omit<SeriesAnnotations, 'reference' | 'highlightRange'> & {
  composite?: boolean; stacked?: boolean; middle?: boolean; showSeriesKey?: boolean; height?: number; showTimeAxis?: boolean; showReadout?: boolean
  tableOpen?: boolean; onTableChange?: (open: boolean) => void
  extraReadings?: readonly Column[]
  headerControl?: ComponentProps<typeof FinanceChart>['headerControl']
  title: string; rows: readonly (Row & { source?: T })[]; series: readonly Series[]; includeZero?: boolean
  domain?: [number, number]; band?: readonly [number, number]; histogram?: readonly [string, string]
  curve?: SeriesCurve; showDots?: boolean
  reference?: SeriesAnnotations['reference'] | readonly number[]
  highlightRange?: SeriesAnnotations['highlightRange'] | readonly [string, string]
  ticks?: readonly {index:number; label:string}[]
  onPointClick?: (row: T, index: number) => void
}

type Point = { x: number; y: number }

function seriesPath(points: readonly Point[], curve: SeriesCurve, start = 'M') {
  const slopes = curve === 'smooth' ? points.slice(1).map((p, i) => (p.y - points[i].y) / (p.x - points[i].x)) : []
  const tangents = curve === 'smooth' ? points.map((_, i) => {
    const before = slopes[i - 1], after = slopes[i]
    if (before === undefined || after === undefined) return before ?? after ?? 0
    return before * after <= 0 ? 0 : (before + after) / 2
  }) : []
  // Fritsch–Carlson limiter keeps cubic segments within the range of their endpoints.
  slopes.forEach((slope, i) => {
    if (slope === 0) {
      tangents[i] = tangents[i + 1] = 0
      return
    }
    const magnitude = Math.hypot(tangents[i] / slope, tangents[i + 1] / slope)
    if (magnitude > 3) {
      tangents[i] *= 3 / magnitude
      tangents[i + 1] *= 3 / magnitude
    }
  })
  return points.map(({ x, y }, i) => {
    if (!i) return start + x + ',' + y
    const previous = points[i - 1]
    if (curve === 'step') return `H${(previous.x + x) / 2} V${y} H${x}`
    if (curve === 'smooth') {
      const third = (x - previous.x) / 3
      return `C${previous.x + third},${previous.y + tangents[i - 1] * third} ${x - third},${y - tangents[i] * third} ${x},${y}`
    }
    return 'L' + x + ',' + y
  }).join(' ')
}

function highlightedIndices(rows: readonly Row[], range: HighlightRange | readonly [string, string] | null | undefined) {
  if (!range) return null
  if ('start' in range) {
    const first = rows.findIndex(row => (row.day ?? row.label) === range.start)
    const last = rows.findIndex(row => (row.day ?? row.label) === range.end)
    if (first >= 0 && last >= 0) return [Math.min(first, last), Math.max(first, last)] as const
  }
  const [start, end] = 'start' in range ? [range.start, range.end] : range
  const matches = rows.flatMap((row, i) => {
    const day = row.day ?? row.label
    return day >= start && day <= end ? [i] : []
  })
  return matches.length ? [matches[0], matches.at(-1)!] as const : null
}

/** Equally spaced observations (trading sessions, reporting periods or bins), in caller order. */
export function SeriesChart<T>({ rows, series, composite, stacked = false, middle = false, extraReadings, includeZero, domain: fixed, band, histogram, yUnit = '', zeroLine = false, reference = [], highlightRange, onPointClick, ticks, height = 176, showTimeAxis = true, showSeriesKey = true, curve = 'linear', showDots = false, ...card }: SeriesChartProps<T>) {
  const { locale } = useSteadyConfig()
  const translate = useSteadyText()
  const plotBottom = height - (showTimeAxis ? 26 : 6)
  const bars = series.filter(s => s.mark === 'bar')
  const hasRight = composite && series.some(s => s.axis === 'right')
  const references = 'value' in reference ? [reference] : reference
  const referenceValues = references.map(line => typeof line === 'number' ? line : line.value)
  const stacks = stacked ? rows.map(row => {
    const totals = new Map<string, number>()
    return series.map((s, i) => {
      const value = row.values[i]
      if ((s.mark !== 'bar' && s.mark !== 'area') || !finite(value)) return null
      const key = `${s.axis ?? 'left'}:${s.mark}:${value >= 0}`
      const base = totals.get(key) ?? 0
      const end = base + value
      totals.set(key, end)
      return { base, end }
    })
  }) : []
  const hasStacks = stacked && series.some(s => s.mark === 'bar' || s.mark === 'area')
  function domainValues(row: Row, rowIndex: number, columnIndex: number) {
    const stack = stacks[rowIndex]?.[columnIndex]
    return stack ? [stack.base, stack.end] : [row.values[columnIndex]]
  }
  function compositeDomain(side: 'left' | 'right') {
    const indices = series.flatMap((s, i) => (s.axis ?? 'left') === side ? [i] : [])
    const values = rows.flatMap((row, rowIndex) => indices.flatMap(i => domainValues(row, rowIndex, i)))
    if (!values.some(finite)) return null
    return extent(side === 'left' ? [...values, ...referenceValues] : values, indices.some(i => series[i].mark === 'bar'))
  }
  const rightDomain = hasRight ? compositeDomain('right') : null
  const leftDomain = composite ? compositeDomain('left') : null
  const key = composite ? series.map(s => ({
    ...s, label: s.label + (s.unit ? '（' + s.unit + '）' : '') + (hasRight ? s.axis === 'right' ? translate(' · Right axis', ' · 右轴') : translate(' · Left axis', ' · 左轴') : ''),
  })) : series
  const layers = series.map((s, j) => ({ s, j }))
  if (composite) layers.sort((a, b) => Number(b.s.mark === 'bar') - Number(a.s.mark === 'bar'))
  const baseDomain: [number, number] = composite ? leftDomain ?? [0, 1] : fixed ?? extent(
    [
      ...rows.flatMap((row, rowIndex) => hasStacks
        ? series.flatMap((_, i) => domainValues(row, rowIndex, i))
        : extraReadings ? row.values.slice(0, series.length) : row.values),
      ...referenceValues,
    ],
    includeZero || bars.length > 0,
  )
  const domain: [number, number] = zeroLine && includeZero
    ? [Math.min(0, baseDomain[0]), Math.max(0, baseDomain[1])]
    : baseDomain
  const masked = series.length > 0 && series.every(s => s.masked)
  const showMiddle = composite || middle
  const inset = yUnit && !masked ? axisInset(domain, yUnit, showMiddle, locale) : left
  const showZeroLine = zeroLine || references.some(line => typeof line !== 'number' && line.value === 0)
  const guides = references.map(line => typeof line === 'number' ? { value: line } : line)
    .filter(({ value }) => finite(value) && value >= domain[0] && value <= domain[1])
  const y = (v: number) => project(v, domain, plotBottom, top)
  const highlighted = highlightedIndices(rows, highlightRange)
  const rangeText = highlightRange && ('start' in highlightRange ? highlightRange.start + '/' + highlightRange.end : highlightRange.join('/'))
  const annotatedRange = highlightRange && 'start' in highlightRange ? highlightRange : undefined
  const rangeLabel = annotatedRange?.label
  // Marks, ticks, and pointer hit testing share the same category centers.
  const plotWidth = (width: number) => hasRight ? Math.max(left + 13, width - 34) : width
  const plotBounds = (surfaceWidth: number) => {
    const width = plotWidth(surfaceWidth)
    return { left: Math.max(left, Math.min(inset, width / 3)), right: right(width), top, bottom: plotBottom }
  }
  return <FinanceChart {...card} plotBounds={plotBounds}
    onSelectIndex={onPointClick && (index => {
      const source = rows[index]?.source
      if (source !== undefined) onPointClick(source, index)
    })}
    keyBelowTitle={composite} seriesKey={showSeriesKey ? key : undefined} height={height} rows={rows} columns={extraReadings ? [...series,...extraReadings] : series}>{({ width: surfaceWidth, active, uid }) => {
    const width = plotWidth(surfaceWidth)
    const plotLeft = plotBounds(surfaceWidth).left
    const categoryWidth = slot(width, rows.length, plotLeft)
    const x = (i: number) => center(width, rows.length, i, plotLeft)
    const barWidth = histogram
      ? categoryWidth
      : stacked
        ? Math.min(34, categoryWidth * .56)
        : Math.min(composite ? 36 : 42, categoryWidth * (composite ? .56 : .72)) / Math.max(1, bars.length)
    const envelopes: string[] = []
    if (band) {
      let upper: string[] = [], lower: string[] = []
      function closeBand() {
        if (upper.length) envelopes.push('M' + upper.join(' L') + ' L' + lower.reverse().join(' L') + ' Z')
        upper = []; lower = []
      }
      rows.forEach((row,i) => {
        const lo = row.values[band[0]], hi = row.values[band[1]]
        if (!finite(lo) || !finite(hi) || lo > hi) { closeBand(); return }
        upper.push(x(i) + ',' + y(hi)); lower.push(x(i) + ',' + y(lo))
      })
      closeBand()
    }
    const rangeLeft = highlighted ? x(highlighted[0]) - categoryWidth / 2 : null
    return <>
      {highlighted && rangeLeft !== null && <rect data-highlight-range={rangeText || undefined}
        fill="var(--cx-market-blue)" fillOpacity={annotatedRange ? .1 : .14}
        x={rangeLeft} y={top} width={(highlighted[1] - highlighted[0] + 1) * categoryWidth} height={plotBottom - top} />}
      {(!composite || leftDomain) && <Axis yBottom={plotBottom} width={width} domain={domain} middle={showMiddle} masked={masked}
        unit={yUnit} plotLeft={plotLeft} zeroLine={showZeroLine} />}
      {rightDomain && <Axis side="right" yBottom={plotBottom} width={width} domain={rightDomain} middle />}
      {envelopes.map((path,i) => <path key={i} d={path} fill="var(--cx-finance-purple)" opacity=".10" />)}
      {guides.map(({ value }, i) => value !== 0 && <line key={i} x1={plotLeft} x2={right(width)} y1={y(value)} y2={y(value)}
        className="cx-fchart-guide cx-fchart-reference" />)}
      {active !== null && <line x1={x(active)} x2={x(active)} y1={top} y2={plotBottom} className="cx-fchart-guide" />}
      {layers.map(({ s, j }) => {
        const scale = s.axis === 'right' && rightDomain ? rightDomain : domain
        const seriesY = (value: number) => project(value, scale, plotBottom, top)
        const baseline = seriesY(Math.min(scale[1], Math.max(scale[0], 0)))
        if (s.mark === 'bar') return <g key={j} fill={s.color}>{rows.map((r, i) => {
          const v = r.values[j]
          if (!finite(v) || (stacked && v === 0)) return null
          // Per-bar colors already encode the state (e.g. strengthening vs weakening MACD).
          const emphasis = active === i ? 1 : .92
          const paintedWidth = barWidth * (histogram ? .98 : stacked ? 1 : .92)
          const stack = stacks[i]?.[j]
          if (stack) {
            const yTop = Math.min(seriesY(stack.end), seriesY(stack.base))
            const yBot = Math.max(seriesY(stack.end), seriesY(stack.base))
            return <rect key={i} data-readout-anchor={active === i || undefined} fill={s.colorAt?.(i)}
              x={x(i) - paintedWidth / 2} y={yTop}
              width={paintedWidth} height={Math.max(2, yBot - yTop)} rx={2} opacity={s.colorAt ? 1 : emphasis} />
          }
          const barStart = x(i) + (bars.indexOf(s) - bars.length / 2) * barWidth
          return <rect key={i} data-readout-anchor={active === i || undefined} fill={s.colorAt?.(i)} x={barStart + (composite ? (barWidth - paintedWidth) / 2 : 0)} y={Math.min(seriesY(v), baseline)}
            width={paintedWidth} height={Math.max(composite ? 0 : 1, Math.abs(seriesY(v) - baseline))} rx={histogram ? 0 : Math.min(2, barWidth / 4)} opacity={s.colorAt ? 1 : emphasis} />
        })}</g>
        const segments: (Point & { base: number })[][] = []
        let segment: (Point & { base: number })[] = []
        rows.forEach((row, i) => {
          const v = row.values[j]
          if (!finite(v)) { segment = []; return }
          if (!segment.length) segments.push(segment)
          const stack = stacks[i]?.[j]
          segment.push({ x: x(i), y: seriesY(stack?.end ?? v), base: stack ? seriesY(stack.base) : baseline })
        })
        const value = active === null ? null : rows[active].values[j]
        const interpolation = s.curve ?? curve
        return <g key={j} color={s.color}>
          {s.mark === 'area' && <defs><linearGradient id={uid + '-area-' + j} x1="0" x2="0" y1={baseline === top ? '100%' : '0%'} y2={baseline === top ? '0%' : '100%'}>
            <stop stopColor="currentColor" stopOpacity=".38" /><stop offset="1" stopColor="currentColor" stopOpacity=".04" />
          </linearGradient></defs>}
          {segments.map((seg, k) => {
            const path = seriesPath(seg, interpolation)
            const basePath = stacked
              ? ' ' + seriesPath(seg.map(p => ({ x: p.x, y: p.base })).reverse(), interpolation, 'L')
              : ' V' + baseline + ' H' + seg[0].x
            return <g key={k}>
              {s.mark === 'area' && <path d={path + basePath + ' Z'} fill={`url(#${uid}-area-${j})`} />}
              {seg.length === 1 ? <circle cx={seg[0].x} cy={seg[0].y} r="3" fill="currentColor" /> :
                <path d={path} stroke="currentColor" fill="none" strokeWidth={s.strokeWidth ?? 2.4} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={s.dashed ? seriesDasharray : undefined} />}
              {showDots && seg.length > 1 && seg.map(p => <circle key={p.x} cx={p.x} cy={p.y} r="3" fill="currentColor" />)}
            </g>
          })}
          {active !== null && finite(value) && <circle data-readout-anchor cx={x(active)} cy={seriesY(stacks[active]?.[j]?.end ?? value)} r="4" fill="currentColor" stroke="var(--cx-elevated)" strokeWidth="2" />}
        </g>
      })}
      {guides.map(({ value, label }, i) => label && <text key={i} x={right(width) - 4} y={Math.max(top + 10, y(value) - 4)}
        textAnchor="end" className="cx-fchart-label cx-fchart-annotation">{label}</text>)}
      {rangeLeft !== null && rangeLabel && <text
        x={Math.max(plotLeft + 4, Math.min(rangeLeft + 4, right(width) - 4 - Array.from(rangeLabel).length * 11))}
        y={top + 13} className="cx-fchart-label cx-fchart-annotation">{rangeLabel}</text>}
      {!showTimeAxis ? null : histogram ? <g className="cx-fchart-axis"><text x={plotLeft} y={plotBottom+19}>{histogram[0]}</text>
        {histogram[1] !== histogram[0] && <text x={right(width)} y={plotBottom+19} textAnchor="end">{histogram[1]}</text>}</g>
        : ticks ? <g className="cx-fchart-axis">{ticks.filter((_,i) => i % Math.max(1, Math.ceil(ticks.length*38/(right(width)-plotLeft))) === 0)
          .map(tick => <text key={tick.index} x={x(tick.index)} y={plotBottom+19} textAnchor="middle">{tick.label}</text>)}</g>
        : <Labels y={plotBottom + 19} labels={rows.map(r => r.label)} width={width} plotLeft={plotLeft} />}
    </>
  }}</FinanceChart>
}

export type LabeledValue = { label: string; value: Value }
export type RankedChartProps = ChartContext & {
  data: readonly LabeledValue[]
  metric: string
  unit?: string
  color?: string
  negativeColor?: string
  composition?: boolean
  directional?: boolean
}
export function RankedChart(inputProps: RankedChartProps) {
  const translate = useSteadyText()
  const { data, title = translate('Horizontal bar chart', '横向条形图'), metric, unit = '', color = palette[0], negativeColor = 'var(--cx-finance-purple)',
  composition = false, directional = false, ...context } = inputProps
  const rows = data.map(d => ({ label: d.label, values: [finite(d.value) && (!composition || d.value >= 0 && d.value <= 100) ? d.value : null] }))
  const domain = composition ? [0, 100] as [number, number] : extent(rows.map(r => r.values[0]), true)
  const shares: number[] = []
  let total = 0
  for (const row of rows) { shares.push(total); total += row.values[0] ?? 0 }
  const complete = composition && rows.every(r => finite(r.values[0])) && Math.abs(total - 100) < .01
  const band = 26, inset = complete ? 30 : 6
  return <FinanceChart {...context} title={title} rows={rows} columns={[{ label: metric, unit }]} initialIndex={0} rowStep={1}
    height={Math.max(40, rows.length * band + inset + 6)} locate={(x, y, width) => {
      if (complete && y < inset) {
        const pct = Math.max(0, Math.min(100, x / width * 100))
        const i = shares.findIndex((start, j) => pct < start + rows[j].values[0]!)
        return i < 0 ? rows.length - 1 : i
      }
      return Math.floor((y - inset) / band)
    }}>
    {({ width, active }) => {
      const start = Math.min(104, width * .27), end = width - 60
      const x = (v: number) => project(v, domain, start, end)
      return <>
        {complete && shares.map((start, i) => <rect key={i} x={width*start/100} y="2" height="15" rx="2"
          width={Math.max(0, width*rows[i].values[0]!/100 - 1.5)} fill={palette[i % palette.length]} />)}
        {domain[0] < 0 && <line x1={x(0)} x2={x(0)} y1={inset} y2={inset + rows.length * band} className="cx-fchart-guide" />}
        {rows.map((r, i) => {
        const v = r.values[0], cy = inset + band * (i + .5)
        return <g key={i} data-readout-anchor={active === i || undefined}>
          <text x="0" y={cy + 4} className="cx-fchart-label">{r.label.length > Math.floor(start / 12) ? r.label.slice(0, Math.max(1, Math.floor(start / 12) - 1)) + '…' : r.label}</text>
          {composition && <rect x={start} width={end - start} y={cy - 5} height="10" rx="4" fill="var(--cx-border)" opacity=".46" />}
          {finite(v) && <rect x={Math.min(x(0), x(v))} y={cy - 5} width={Math.max(1, Math.abs(x(v) - x(0)))} height="10" rx="3"
            fill={composition ? palette[i % palette.length] : directional ? changeColor(v) : v < 0 ? negativeColor : color} opacity={active === i ? 1 : .92} />}
          <text x={width - 1} y={cy + 4} textAnchor="end" className="cx-fchart-label">{finite(v) ? Number(v.toFixed(2)) + unit : '—'}</text>
        </g>
      })}</>
    }}
  </FinanceChart>
}

