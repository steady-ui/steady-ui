import { SteadyExampleStage as Stage } from './demo-stage'
import { SteadyMarketHeatmap } from '../blocks/market-heatmap'
import { SteadyEarningsEvents } from '../blocks/earnings-events'
import { SteadyBacktestTrades, type SteadyBacktestTrade } from '../blocks/backtest-trades'
import { SteadySeasonality, type SteadySeasonalPrice } from '../blocks/seasonality'
import { SteadyCandlestick } from '../charts/finance-market'
import { sampleStockHistories } from '../templates/stock-workspace-data'
import { alignStock } from '../templates/stock-workspace-model'
import { quoteChange } from '../blocks/stock-watchlist'

const market = sampleStockHistories.map(stock => alignStock(stock))
export function MarketHeatmapExample() {
  return <Stage id="market-heatmap"><SteadyMarketHeatmap periodLabel="模拟行情 · 当日" stocks={market.map(s => ({
    ...s.quote, marketCap:s.marketCap, sector:s.sector, changePercent:quoteChange(s.quote),
  }))} onSelect={symbol => window.location.assign('/steady-ui/templates/stock-workspace?symbol=' + encodeURIComponent(symbol))} /></Stage>
}
export function EarningsEventsExample() {
  const stock = market[0]
  return <Stage id="earnings-events"><SteadyEarningsEvents events={stock.earnings} asOf={stock.asOf!} company={stock.quote.name + ' · 模拟财报'} />
    <SteadyCandlestick data={stock.candles} earnings={stock.earnings} subtitle={stock.quote.name + ' · E 为披露日'} sample /></Stage>
}

const trades: SteadyBacktestTrade[] = [
  {id:'1', symbol:'XH.TECH', side:'long', quantity:100, entryTime:'2026-11-02T09:35', exitTime:'2026-11-05T14:50', entryPrice:100, exitPrice:107, fees:12},
  {id:'2', symbol:'YF.IND', side:'long', quantity:200, entryTime:'2026-11-06T10:15', exitTime:'2026-11-11T13:20', entryPrice:75, exitPrice:70, fees:16},
  {id:'3', symbol:'SL.ENE', side:'short', quantity:400, entryTime:'2026-11-12T09:41', exitTime:'2026-11-16T14:10', entryPrice:48, exitPrice:46, fees:22},
  {id:'4', symbol:'QC.MED', side:'long', quantity:150, entryTime:'2026-11-17T10:03', exitTime:null, entryPrice:69, exitPrice:null, fees:6},
]
const days = ['02','03','04','05','06','09','10','11','12','13','16','17','18','19','20']
const pnl = [94,294,494,688,672,372,72,-328,-259,21,450,444,669,519,744]
const equity = days.map((d,i) => ({day:'2026-11-'+d, strategy:1+pnl[i]/20000, benchmark:1+(i+Math.sin(i)*3)*.0014}))
export function BacktestTradesExample() {
  return <Stage id="backtest-trades"><SteadyBacktestTrades trades={trades} equity={equity} strategyName="模拟策略" /></Stage>
}

const prices: SteadySeasonalPrice[] = []
for (let year=2022; year<=2026; year++) {
  for (let i=0; i<366; i++) {
    const d = new Date(Date.UTC(year,0,1+i)), day = d.toISOString().slice(0,10)
    if (d.getUTCFullYear() !== year || [0,6].includes(d.getUTCDay()) || day > '2026-11-27') continue
    const phase = year-2022
    prices.push({ day, close: 100 + i*(.02 + phase*.005) + 5*Math.sin(i/31+phase) + 2*Math.cos(i/9+phase*.6) })
  }
}
export function SeasonalityExample() {
  return <Stage id="seasonality"><SteadySeasonality prices={prices} symbol="星河科技 · 模拟日收盘" /></Stage>
}
