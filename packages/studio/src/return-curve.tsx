import { useEffect, useId, useRef, useState } from 'react'

export type ReturnCurvePoint = {
  date: string
  returnPct: number | null
  benchmarkPct: number | null
}

export type ReturnCurveProps = {
  points: readonly ReturnCurvePoint[]
  activeIndex: number
  onInspect: (index: number | null) => void
  label: string
  description?: string
  filled?: boolean
}

const plotLeft = 56
const plotTop = 20
const plotBottom = 194
const plotHeight = 230

function pathSegments(points: readonly ReturnCurvePoint[], key: 'returnPct' | 'benchmarkPct',
  x: (index: number) => number, y: (value: number) => number) {
  const segments: { x: number; y: number }[][] = []
  let segment: { x: number; y: number }[] = []
  points.forEach((point, index) => {
    const value = point[key]
    if (value === null || !Number.isFinite(value)) {
      segment = []
      return
    }
    if (!segment.length) segments.push(segment)
    segment.push({ x: x(index), y: y(value) })
  })
  return segments.map((part) => ({
    start: part[0].x,
    end: part.at(-1)!.x,
    single: part.length === 1 ? part[0] : undefined,
    line: part.map((point, index) => `${index ? 'L' : 'M'}${point.x},${point.y}`).join(' '),
  }))
}

/** Plots caller-supplied percentages on a calendar timeline. */
export function ReturnCurve({ points, activeIndex, onInspect, label, description, filled = false }: ReturnCurveProps) {
  const host = useRef<HTMLDivElement>(null)
  const gradientId = useId()
  const [width, setWidth] = useState(720)
  const values = points.flatMap(({ returnPct, benchmarkPct }) => [returnPct, benchmarkPct])
    .filter((value): value is number => value !== null && Number.isFinite(value))
  const hasData = values.length > 0
  useEffect(() => {
    const element = host.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setWidth(Math.max(240, entry.contentRect.width))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [hasData])

  if (!hasData) return null
  const low = Math.min(...values)
  const high = Math.max(...values)
  const padding = Math.max(high - low, 1) * .15
  const min = low - padding
  const max = high + padding
  const right = width - 16
  const lastIndex = points.length - 1
  const last = points[lastIndex]
  const first = points[0]
  const clampIndex = (index: number) => Math.max(0, Math.min(index, lastIndex))
  const active = clampIndex(activeIndex)
  const dates = points.map(({ date }) => Date.parse(date + 'T00:00:00Z'))
  const span = dates[lastIndex] - dates[0]
  const positions = dates.map((date, index) => plotLeft +
    (span > 0 && Number.isFinite(date) ? (date - dates[0]) / span : index / Math.max(1, lastIndex)) * (right - plotLeft))
  const x = (index: number) => positions[index]
  const y = (value: number) => plotTop + (max - value) / (max - min) * (plotBottom - plotTop)
  const primary = pathSegments(points, 'returnPct', x, y)
  const benchmark = pathSegments(points, 'benchmarkPct', x, y)
  const ticks = [min, min < 0 && max > 0 ? 0 : (min + max) / 2, max]

  return <div className="cx-return-curve" data-filled={filled || undefined} ref={host}>
    <svg viewBox={`0 0 ${width} ${plotHeight}`} role="img" tabIndex={0} aria-label={label}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
        event.preventDefault()
        onInspect(clampIndex(active + (event.key === 'ArrowRight' ? 1 : -1)))
      }}
      onPointerMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect()
        if (!rect.width) return
        const position = (event.clientX - rect.left) / rect.width * width
        onInspect(positions.reduce((closest, point, index) =>
          Math.abs(point - position) < Math.abs(positions[closest] - position) ? index : closest, 0))
      }}
      onPointerLeave={() => onInspect(null)}>
      {description && <title>{description}</title>}
      {filled && <><defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" className="cx-return-curve-fill-start" />
          <stop offset="100%" className="cx-return-curve-fill-end" />
        </linearGradient>
      </defs><path d={primary.map(({ start, end, line }) => `${line} L${end},${plotBottom} L${start},${plotBottom} Z`).join(' ')}
        fill={`url(#${gradientId})`} /></>}
      {ticks.map((value) => <g key={value} className="cx-return-curve-grid">
        <line x1={plotLeft} x2={right} y1={y(value)} y2={y(value)} />
        <text x={plotLeft - 8} y={y(value) + 4} textAnchor="end">{value.toFixed(1)}%</text>
      </g>)}
      <path className="cx-return-curve-primary" d={primary.map(({ line }) => line).join(' ')} />
      <path className="cx-return-curve-benchmark" d={benchmark.map(({ line }) => line).join(' ')} />
      <line className="cx-return-curve-cursor" x1={x(active)} x2={x(active)} y1={plotTop} y2={plotBottom} />
      {primary.map(({ single }, i) => single && <circle key={i} className="cx-return-curve-primary-point" cx={single.x} cy={single.y} r={3} />)}
      {benchmark.map(({ single }, i) => single && <circle key={i} className="cx-return-curve-benchmark-point" cx={single.x} cy={single.y} r={2} />)}
      <text className="cx-return-curve-date" x={plotLeft} y="220">{first.date}</text>
      {lastIndex > 0 && <text className="cx-return-curve-date" x={right} y="220" textAnchor="end">{last.date}</text>}
    </svg>
  </div>
}
