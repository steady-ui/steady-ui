import { useSteadyText } from '../tokens/locale'
import { useState } from 'react'
import { finite, numberText } from '../charts/finance-chart'
import { SteadyDrawdown, SteadyEquityCurve } from '../charts/finance-research'
import { SteadyResourceCard, SteadyResourceCardHeader } from './resource-card'
import './market-studies.css'

/** Times use the same exchange-local calendar as the daily equity series. Fees are total trade costs. */
export type SteadyBacktestTrade = {
  id: string; symbol: string; side: 'long' | 'short'; quantity: number
  entryTime: string; exitTime: string | null; entryPrice: number | null; exitPrice: number | null
  fees: number | null; netPnl?: number | null
}
export type SteadyBacktestEquity = { day: string; strategy: number | null; benchmark: number | null }
function netResult(t: SteadyBacktestTrade) {
  if (!t.exitTime) return null
  if (t.netPnl !== undefined) return t.netPnl
  if (!finite(t.entryPrice) || !finite(t.exitPrice) || !finite(t.quantity) || t.quantity <= 0 || !finite(t.fees)) return null
  return (t.side === 'long' ? 1 : -1) * (t.exitPrice - t.entryPrice) * t.quantity - t.fees
}
export function SteadyBacktestTrades(inputProps: {
  trades: readonly SteadyBacktestTrade[]; equity: readonly SteadyBacktestEquity[]; currency?: string; strategyName?: string
}) {
  const translate = useSteadyText()
  const { trades, equity, currency = translate(' CNY', '元'), strategyName } = inputProps
  const [selectedId, select] = useState<string | null>(null)
  const selected = trades.find(t => t.id === selectedId)
  const curve = [...equity].sort((a,b) => a.day.localeCompare(b.day))
  const end = selected?.exitTime?.slice(0,10) ?? curve.at(-1)?.day
  const range = selected && end ? [selected.entryTime.slice(0,10), end] as const : undefined
  return <div className="cx-study-group">
    <SteadyResourceCard className="cx-study">
      <SteadyResourceCardHeader title={translate('Backtest trades', "回测交易明细")} subtitle={[strategyName,translate('Execution price, round-trip fees and net P&L', '成交价、往返费用与净盈亏'),currency].filter(Boolean).join(' · ')} />
      {trades.length ? <div role="region" aria-label={translate('Trade details', "交易明细")} tabIndex={0} className="cx-study-table"><table>
        <thead><tr>{[translate('Instrument / Side', '标的 / 方向'),translate('Net P&L', '净盈亏'),translate('Entry price / time', '进场价 / 时间'),translate('Exit price / time', '出场价 / 时间'),translate('Quantity', '数量'),translate('Fees', '费用')].map(h => <th scope="col" key={h}>{h}</th>)}</tr></thead>
        <tbody>{trades.map(t => {
          const net = netResult(t), active = t.id === selectedId
          return <tr key={t.id} data-selected={active || undefined} onClick={() => select(active ? null : t.id)}>
            <th scope="row"><button type="button" aria-pressed={active} aria-label={t.symbol+' '+t.entryTime} >{t.symbol}<small>{t.side === 'long' ? translate('Long', '做多') : translate('Short', '做空')}</small></button></th>
            <td data-sign={Math.sign(net ?? 0)}>{finite(net) && net > 0 ? '+' : ''}{numberText(net)}</td>
            <td>{numberText(t.entryPrice)}<small>{t.entryTime.replace('T',' ')}</small></td>
            <td>{numberText(t.exitPrice)}<small>{t.exitTime?.replace('T',' ') ?? translate('Open', '持仓中')}</small></td>
            <td>{numberText(t.quantity)}</td><td>{numberText(t.fees)}</td></tr>
        })}</tbody></table></div> : <p className="cx-finance-empty">{translate('No trades', '暂无交易记录')}</p>}
    </SteadyResourceCard>
    <div className="cx-backtest-plots">
      <SteadyEquityCurve data={curve.map(p => ({...p, label:p.day}))} highlightRange={range} subtitle={range?.join(translate(' to ', ' 至 '))} />
      <SteadyDrawdown data={curve.map(p => ({label:p.day, value:p.strategy}))} highlightRange={range} subtitle={range?.join(translate(' to ', ' 至 '))} />
    </div>
  </div>
}
