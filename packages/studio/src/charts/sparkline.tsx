import { useSteadyText } from '../tokens/locale'
export type SparklineProps = {
  /** Equally spaced observations. Missing or non-finite values leave a gap. */
  data: readonly (number | null | undefined)[]
  width?: number
  height?: number
  color?: string
  strokeWidth?: number
  /** Describe the trend for assistive technology. Omit for a decorative chart. */
  label?: string
}

const isObservation = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)

export function Sparkline({ data, width = 56, height = 26, color = 'currentColor', strokeWidth = 1.6, label }: SparklineProps) {
  const translate = useSteadyText()
  let low = Infinity
  let high = -Infinity
  for (const value of data) {
    if (!isObservation(value)) continue
    low = Math.min(low, value)
    high = Math.max(high, value)
  }

  const empty = low === Infinity
  const radius = Math.max(1.5, strokeWidth / 2)
  const insetX = Math.min(width / 2, Math.max(2, radius))
  const top = Math.min(height / 2, Math.max(3, radius))
  const bottom = height - Math.min(height / 2, Math.max(4, radius))
  // Halve opposite extremes before subtraction if their range overflows.
  const scale = Number.isFinite(high - low) ? 1 : 0.5
  const lines: string[] = []
  const dots: { index: number; x: number; y: number }[] = []
  data.forEach((value, index) => {
    if (!isObservation(value)) return
    const x = data.length === 1 ? width / 2 : insetX + index / (data.length - 1) * (width - 2 * insetX)
    const fraction = high === low ? 0.5 : (value * scale - low * scale) / (high * scale - low * scale)
    const y = bottom - fraction * (bottom - top)
    const continues = isObservation(data[index - 1])
    if (!continues && !isObservation(data[index + 1])) dots.push({ index, x, y })
    else lines.push(`${continues ? 'L' : 'M'}${x},${y}`)
  })

  return <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}
    style={{ display: 'inline-block', verticalAlign: 'middle' }}
    role={label ? 'img' : undefined} aria-hidden={label ? undefined : true}
    aria-label={label && empty ? translate("{label}, no data", "{label}，暂无数据", { label }) : label}>
    {lines.length > 0 && <path d={lines.join(' ')} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />}
    {dots.map(({ index, x, y }) => <circle key={index} cx={x} cy={y} r={radius} fill={color} />)}
    {empty && <text x="50%" y="50%" textAnchor="middle" dominantBaseline="central" fill="currentColor">—</text>}
  </svg>
}
