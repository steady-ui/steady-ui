import { finite } from '../charts/finance-chart'
import { periodReturn } from './investment-ui'

export type SteadyPosition = {
  symbol: string
  name: string
  account: string
  quantity: number | null
  value: number | null
  gain: number | null
  currency?: string
  asOf?: string
  openingValue?: number | null
  netFlow?: number | null
  quote?: { price: number | null; changePct?: number | null; asOf: string; currency: string; url?: string }
  closed?: boolean
}
export type SteadyExecution = {
  id: string
  name?: string
  time: string
  symbol: string
  account: string
  side: '买入' | '卖出'
  quantity: number
  price: number | null
  amount: number | null
  fee: number | null
  currency: string
}
/** One end-of-day valuation in the series currency. Net flow is external funding since the previous snapshot;
 * pass zero for a known absence of transfers and null for an unknown flow. */
export type SteadyAccountSnapshot = {
  day: string
  assets: number | null
  netFlow: number | null
  benchmark: number | null
  positions: readonly SteadyPosition[]
  trades: readonly SteadyExecution[]
}
export type SteadyAccountSeries = {
  id: string
  name: string
  kind: '全部' | '账户' | '资产类别'
  currency: string
  snapshots: readonly SteadyAccountSnapshot[]
}
export function accountDays(snapshots: readonly SteadyAccountSnapshot[]) {
  const ordered = [...snapshots].sort((a, b) => a.day.localeCompare(b.day))
  const opening = ordered[0]?.assets
  let cumulative: number | null = finite(opening) && opening > 0 ? 1 : null
  return ordered.map((snapshot, i) => {
    const previous = ordered[i - 1]?.assets
    const gain =
      finite(previous) && finite(snapshot.assets) && finite(snapshot.netFlow)
        ? Math.round((snapshot.assets - previous - snapshot.netFlow) * 100) / 100
        : null
    const rate =
      finite(gain) && finite(previous) && previous > 0 && previous + gain >= 0 ? gain / previous : null
    if (i) cumulative = finite(cumulative) && finite(rate) ? cumulative * (1 + rate) : null
    const returns = cumulative === null ? null : (cumulative - 1) * 100
    const benchmark = periodReturn(ordered[0].benchmark, snapshot.benchmark)
    return {
      ...snapshot,
      gain,
      rate,
      returns,
      benchmarkReturn: benchmark,
      excess: finite(returns) && finite(benchmark) ? returns - benchmark : null,
    }
  })
}
