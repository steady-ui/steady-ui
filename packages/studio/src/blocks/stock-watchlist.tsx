import { numberFormat } from '../tokens/number-formats'
import { useSteadyConfig } from '../tokens/provider'
import { useSteadyText } from '../tokens/locale'
import { useState } from 'react'
import { finite, numberText } from '../charts/finance-chart'
import { Sparkline } from '../charts/sparkline'
import { SteadyResourceCard } from './resource-card'
import './stock-watchlist.css'

export type SteadyWatchlistQuote = {
  symbol: string; name: string; price: number | null; previousClose: number | null
  closes?: readonly (number | null)[]
  /** Total traded value in the caller's common quote currency. */
  turnover?: number | null
}
export function quoteChange({ price, previousClose }: SteadyWatchlistQuote) {
  if (!finite(price) || !finite(previousClose) || previousClose <= 0) return null
  return (price - previousClose) / previousClose * 100
}
export const signedPercent = (v: number | null) => finite(v) ? (v > 0 ? '+' : '') + v.toFixed(2) + '%' : '—'

export function SteadyStockWatchlist({ quotes, selectedSymbol, onSelect }: {
  quotes: readonly SteadyWatchlistQuote[]; selectedSymbol: string | null; onSelect: (symbol: string) => void
}) {
  const translate = useSteadyText()
  const { locale } = useSteadyConfig()
  const amountFormat = numberFormat(locale, 'turnover')
  const [ranking, setRanking] = useState('all')
  const ranked = quotes.map(quote => ({ quote, change: quoteChange(quote) }))
  const visible = ranking === 'all' ? ranked : ranking === 'turnover'
    ? ranked.filter(r => finite(r.quote.turnover) && r.quote.turnover >= 0).sort((a,b) => b.quote.turnover! - a.quote.turnover!)
    : ranked.filter(r => finite(r.change) && (ranking === 'gainers' ? r.change > 0 : r.change < 0))
      .sort((a,b) => ranking === 'gainers' ? b.change! - a.change! : a.change! - b.change!)
  return <SteadyResourceCard className="cx-stock-list">
    <table><caption>{translate('Watchlist', '自选行情')} <span>{visible.length}</span>
      <select aria-label={translate('Rankings', "行情榜单")} value={ranking} onChange={event => setRanking(event.target.value)}>
        <option value="all">{translate('All', '全部自选')}</option><option value="gainers">{translate('Gainers', '涨幅榜')}</option>
        <option value="losers">{translate('Losers', '跌幅榜')}</option><option value="turnover">{translate('Turnover', '成交额榜')}</option>
      </select></caption>
      <thead><tr><th scope="col">{translate('Stock', '股票')}</th><th scope="col" className="cx-stock-trend">{translate('Trend', '走势')}</th><th scope="col">{translate('Last', '最新价')}</th><th scope="col" aria-sort={ranking === 'gainers' ? 'descending' : ranking === 'losers' ? 'ascending' : undefined}>{translate('Change', '涨跌幅')}</th>{ranking === 'turnover' && <th scope="col" aria-sort="descending">{translate('Turnover', '成交额')}</th>}</tr></thead>
      <tbody>{visible.map(({ quote: q, change }) => {
        const selected = q.symbol === selectedSymbol
        return <tr key={q.symbol} data-selected={selected || undefined} onClick={() => onSelect(q.symbol)}>
          <th scope="row"><button type="button" aria-pressed={selected} aria-label={q.name + ' ' + q.symbol}>
            <strong>{q.name}</strong><small>{q.symbol}</small></button></th>
          <td className="cx-stock-trend"><Sparkline data={q.closes ?? []} label={q.name + translate('Closing prices', '收盘走势')} /></td>
          <td>{numberText(q.price)}</td><td data-sign={Math.sign(change ?? 0)}>{signedPercent(change)}</td>
          {ranking === 'turnover' && <td>{amountFormat.format(q.turnover!)}</td>}
        </tr>
      })}</tbody>
    </table>
    {!visible.length && <p className="cx-finance-empty">{ranking === 'all' ? translate('Watchlist is empty', '自选列表为空') : translate('No matching quotes', '暂无符合条件的行情')}</p>}
  </SteadyResourceCard>
}

