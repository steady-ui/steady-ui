import { useState } from 'react'
import { SteadyExampleStage } from './demo-stage'
import { SteadyStockWatchlist } from '../blocks/stock-watchlist'
import { sampleStockHistories } from '../templates/stock-workspace-data'
import { SteadyStockChart } from '../blocks/stock-chart'
import { stockOverview } from '../templates/stock-workspace-model'

const quotes = sampleStockHistories.map(s => stockOverview(s).quote)
export function StockWatchlistExample() {
  const [symbol, select] = useState(quotes[0].symbol)
  return <SteadyExampleStage id="stock-watchlist"><SteadyStockWatchlist quotes={quotes} selectedSymbol={symbol} onSelect={select} /></SteadyExampleStage>
}


const stock = sampleStockHistories[0]
// Use this fictional stock's closing prices for the demo executions.
const trades = [
  { day: '2026-11-27', time: '14:50', side: '卖出', shares: 200 },
  { day: '2026-11-26', time: '10:15', side: '买入', shares: 100 },
  { day: '2026-11-26', time: '09:40', side: '买入', shares: 300 },
  { day: '2026-11-24', time: '11:05', side: '买入', shares: 200 },
].map(trade => ({ ...trade, price: stock.candles.find(candle => candle.day === trade.day)?.close }))

export function StockChartExample() {
  const [day, setDay] = useState('2026-11-26')
  const dailyTrades = trades.filter(trade => trade.day === day)
  return <SteadyExampleStage id="stock-chart">
    <SteadyStockChart stock={stock} day={day} onDayChange={setDay} />
    <div className="cx-demo-stock-trades">
      <section aria-label="模拟成交记录">
        <h3>成交记录 <small>模拟</small></h3>
        {trades.map(trade => <button key={trade.day + trade.time} type="button"
          aria-pressed={trade.day === day} onClick={() => setDay(trade.day)}>
          <span>{trade.day.slice(5)} {trade.time}</span><span>{trade.side} {trade.shares} 股</span>
        </button>)}
      </section>
      <section aria-label="当日成交明细">
        <h3><time dateTime={day}>{day}</time> 成交明细</h3>
        {dailyTrades.length ? <table aria-label="当日成交">
          <thead><tr><th>时间</th><th>方向</th><th>数量（股）</th><th>价格（元）</th></tr></thead>
          <tbody>{dailyTrades.map(trade => <tr key={trade.time}>
            <td>{trade.time}</td><td>{trade.side}</td><td>{trade.shares}</td><td>{trade.price?.toFixed(2)}</td>
          </tr>)}</tbody>
        </table> : <p>当日无成交</p>}
      </section>
    </div>
  </SteadyExampleStage>
}
