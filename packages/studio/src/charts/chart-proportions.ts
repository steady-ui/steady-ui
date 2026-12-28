import { numberFormat } from '../tokens/number-formats'
export type PartDatum = { label: string; value: number | null; color?: string }

export const partColors = ['#547ac5', '#399b9a', '#947ac5', '#ce9653', '#83909f', '#aa627a']

/** Format a positive observation's share, including shares too small to display precisely. */
export function shareText(share: number, locale = 'zh-CN') {
  if (share < 0.001) return '<' + numberFormat(locale, 'percent').format(0.001)
  if (share < 1 && share > 0.999) return '>' + numberFormat(locale, 'percent').format(0.999)
  return numberFormat(locale, 'percent').format(share)
}

/** Compute shares of finite nonnegative weights without overflowing the sum. */
export function sharesOf(weights: readonly number[]) {
  const largest = weights.reduce((max, value) => Math.max(max, value), 0)
  const scaled = largest ? weights.map(value => value / largest) : weights
  const total = scaled.reduce((sum, value) => sum + value, 0)
  return scaled.map(value => total ? value / total : 0)
}
