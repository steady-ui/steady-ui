// Fictional observations for February 2026. Null preserves a gap in the source.
const days = (values: readonly (number | null)[]) => Object.fromEntries(
  values.map((value, i) => ['2026-02-' + String(i + 1).padStart(2, '0'), value]),
) as Record<string, number | null>

export const dailyReturns = days([
  null, 0.6, -1.2, 0, null, 0.8, null,
  null, -0.4, 0.3, 1.6, 0, -0.7, null,
  null, 1.1, -0.2, null, -0.9, 0.5, null,
  null, 0, 0.8, -1.5, 0.4, 0.7, null,
])
export const dailyActivity = days([
  2, 4, 8, 0, null, 11, 3,
  1, 7, 5, 12, 8, 6, 0,
  3, 9, 6, 4, 10, null, 2,
  0, 5, 9, 4, 7, 11, 3,
])
