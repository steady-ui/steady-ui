import { useSteadyText } from '../tokens/locale'
import { useMemo, useRef, useState } from 'react'
import { ArrowLeft, ChartCandlestick, Moon, Sun } from 'lucide-react'
import { SteadyTheme, type SteadyThemeMode } from '../tokens/theme'
import { SteadyBadge } from '../primitives/feedback'
import { SteadyIconButton } from '../primitives/forms'
import { SteadyStockChart } from '../blocks/stock-chart'
import { SteadyStockWatchlist, quoteChange } from '../blocks/stock-watchlist'
import { stockOverview, type SteadyStockHistory } from './stock-workspace-model'
import { sampleStockHistories, stockSample } from './stock-workspace-data'
import { SteadyEarningsEvents } from '../blocks/earnings-events'
import { SteadyMarketHeatmap } from '../blocks/market-heatmap'
import './stock-workspace.css'

export type { SteadyStockHistory } from './stock-workspace-model'
export type SteadyStockWorkspaceProps = {
  stocks?: readonly SteadyStockHistory[]
  defaultSymbol?: string
  backHref?: string
  initialTheme?: SteadyThemeMode
  /** Earnings calendar cutoff, in YYYY-MM-DD. Defaults to the selected stock's latest session. */
  asOf?: string
}
export function SteadyStockWorkspaceTemplate({ stocks: provided, defaultSymbol, backHref, initialTheme = 'dark', asOf }: SteadyStockWorkspaceProps = {}) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const stocks = useMemo(() => provided ?? (isEnglish ? stockSample(true) : sampleStockHistories), [provided, isEnglish])
  const [theme, setTheme] = useState(initialTheme)
  const [symbol, setSymbol] = useState(defaultSymbol)
  const heading = useRef<HTMLHeadingElement>(null)
  const histories = useMemo(() => stocks.map(stock => ({ stock, ...stockOverview(stock, undefined, isEnglish) })), [stocks, isEnglish])
  const selected = histories.find(s => s.quote.symbol === symbol) ?? histories[0]
  return <SteadyTheme theme={theme} windowType="browser" className="cx-stock-workspace">
    <main id="main" tabIndex={-1} className="cx-stock-main">
      <header className="cx-stock-bar">
        {backHref ? <a className="cx-icon" href={backHref} aria-label={translate('Back to template details', "返回模板详情")} title={translate('Back to template details', "返回模板详情")}><ArrowLeft size={17} /></a>
          : <ChartCandlestick aria-hidden="true" size={21} />}
        <h1>{translate('Watchlist workspace', '自选行情工作台')}</h1>
        {provided === undefined && <SteadyBadge variant="outline">{translate('Sample data', '模拟数据')}</SteadyBadge>}
        <SteadyIconButton label={theme === 'dark' ? translate('Light', '切换浅色') : translate('Dark', '切换深色')} icon={theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} />
      </header>
      <div className="cx-stock-columns">
        <div className="cx-stock-stack"><SteadyStockWatchlist quotes={histories.map(s => s.quote)} selectedSymbol={selected?.quote.symbol ?? null} onSelect={setSymbol} />
          {histories.some(s => s.marketCap !== null && s.marketCap > 0) && <SteadyMarketHeatmap
            stocks={histories.map(s => ({...s.quote, sector:s.sector, marketCap:s.marketCap, changePercent:quoteChange(s.quote)}))}
            selectedSymbol={selected?.quote.symbol} onSelect={symbol => { setSymbol(symbol); requestAnimationFrame(() => heading.current?.focus()) }} />}
        </div>
        {selected && <div className="cx-stock-stack"><SteadyStockChart stock={selected.stock} headingRef={heading} />
          {selected.earnings.length > 0 && <SteadyEarningsEvents events={selected.earnings} currency={selected.currency} company={selected.quote.name} asOf={asOf ?? selected.asOf ?? new Date().toLocaleDateString('sv-SE')} />}
        </div>}
      </div>
    </main>
  </SteadyTheme>
}

