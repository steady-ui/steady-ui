const defaultPercent = new Intl.NumberFormat('zh-CN', { style:'percent', maximumFractionDigits:1 })

/** Keep the actual reading for the detail view, even when the arc is already full. */
export function goalProgress(value: number | null, target?: number, formatter = defaultPercent) {
  const actual = value !== null && Number.isFinite(value) && value >= 0 ? value : null
  const goal = target !== undefined && Number.isFinite(target) && target > 0 ? target : null
  const ratio = actual !== null && goal !== null ? actual / goal : null
  return {
    actual, goal,
    fraction: ratio === null ? null : Math.min(1, ratio),
    percent: ratio === null || !Number.isFinite(ratio) ? '—' : formatter.format(ratio),
  }
}

/** Reserve space for each target independently of its current result. */
export function goalSegments(weights: readonly number[], roundCaps: boolean) {
  const count = weights.filter(weight => weight > 0).length
  const radius = 104
  const thickness = Math.min(16, Math.PI * radius / Math.max(1, count) * .55)
  const gap = Math.min((roundCaps ? thickness + 5 : 4) / radius, Math.PI / Math.max(1, count) * .65)
  const inset = roundCaps ? thickness / (2 * radius) : 0
  const sweep = Math.PI - inset * 2 - gap * Math.max(0, count - 1)
  let angle = inset
  const point = (at: number) => `${-radius * Math.cos(at)} ${-radius * Math.sin(at)}`
  return weights.map(weight => {
    if (!weight) return null
    const end = angle + weight * sweep
    const d = `M ${point(angle)} A ${radius} ${radius} 0 0 1 ${point(end)}`
    angle = end + gap
    return { d, thickness }
  })
}
