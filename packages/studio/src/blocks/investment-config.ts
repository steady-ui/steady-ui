import type { SteadyStrategyConfig } from './investment-strategy'
import { finite } from '../charts/finance-chart'

export function readEtfDraft(text: string, isEnglish = false): SteadyStrategyConfig {
  const next = JSON.parse(text)
  if (
    !next ||
    next.market !== 'ETF' ||
    !['name', 'universe', 'factors'].every((k) => typeof next[k] === 'string' && next[k].trim())
  )
    throw Error((isEnglish ? 'Enter a valid ETF strategy name, universe and allocation rule' : '请填写有效的 ETF 策略名称、标的池及配置规则'))
  if (
    !['holdings', 'rebalanceDays'].every((k) => Number.isInteger(next[k]) && next[k] >= 1) ||
    !finite(next.feeBps) ||
    next.feeBps < 0
  )
    throw Error((isEnglish ? 'Invalid holdings, interval or fees' : '持仓数量、调仓间隔或费用无效'))
  for (const k of [
    'capital',
    'lookback',
    'exposurePct',
    'maxWeightPct',
    'minCommission',
    'executionDelay',
    'maxParticipationPct',
    'slippageBps',
  ]) {
    if (next[k] != null && (!finite(next[k]) || next[k] < 0 || (k.endsWith('Pct') && next[k] > 100)))
      throw Error((isEnglish ? 'Invalid value: ' : '配置数值无效：') + k)
  }
  if (
    ['start', 'end'].some(
      (k) => next[k] != null && (typeof next[k] !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(next[k])),
    ) ||
    next.start > next.end
  )
    throw Error((isEnglish ? 'Invalid dates' : '日期范围无效'))
  for (const k of ['schedule', 'selection', 'filter'])
    if (next[k] != null && typeof next[k] !== 'string') throw Error((isEnglish ? 'Invalid option: ' : '配置选项无效：') + k)
  for (const k of ['capital', 'lookback'])
    if (next[k] != null && next[k] < 1) throw Error((isEnglish ? 'Invalid value: ' : '配置数值无效：') + k)
  for (const k of ['lookback', 'executionDelay'])
    if (next[k] != null && !Number.isInteger(next[k])) throw Error((isEnglish ? 'Trading days must be whole numbers' : '交易日数量必须是整数'))
  if (
    next.weights != null &&
    (!Array.isArray(next.weights) ||
      !next.weights.every(
        (w: unknown) =>
          w != null &&
          typeof w === 'object' &&
          'factor' in w &&
          typeof w.factor === 'string' &&
          'weight' in w &&
          finite(w.weight),
      ))
  )
    throw Error((isEnglish ? 'Invalid factor weights' : '因子权重格式无效'))
  if (
    next.codes != null &&
    (!Array.isArray(next.codes) || !next.codes.every((code: unknown) => typeof code === 'string'))
  )
    throw Error((isEnglish ? 'Invalid ticker format' : '股票代码格式无效'))
  if (next.tags !== undefined && (!Array.isArray(next.tags) || !next.tags.every((tag: unknown) => typeof tag === 'string')))
    throw Error((isEnglish ? 'Invalid strategy tags' : '策略标签格式无效'))
  for (const k of ['start', 'end']) {
    if (next[k] == null) continue
    const date = new Date(next[k] + 'T00:00:00Z')
    if (!finite(date.getTime()) || date.toISOString().slice(0, 10) !== next[k]) throw Error((isEnglish ? 'Invalid dates' : '日期范围无效'))
  }
  return next
}
