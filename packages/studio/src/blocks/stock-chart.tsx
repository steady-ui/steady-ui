import { useEnglish, useSteadyText } from '../tokens/locale'
import { useLayoutEffect, useMemo, useState, type ReactNode, type Ref } from 'react'
import { SteadySegmented } from '../primitives/segmented'
import { SteadyResourceCard } from './resource-card'
import { LinkedCharts, numberText } from '../charts/finance-chart'
import { candleTimeAxisHeight, SteadyCandlestick } from '../charts/finance-market'
import { SeriesChart } from '../charts/finance-series'
import { macdPlot, rsiPlot } from './stock-indicators'
import { quoteChange, signedPercent } from './stock-watchlist'
import { alignStock, type SteadyStockHistory } from '../templates/stock-workspace-model'
import './stock-chart.css'

export type SteadyStockChartProps = {
  stock: SteadyStockHistory
  /** Selected exchange-local session (YYYY-MM-DD). Unmatched dates have no marker. */
  day?: string
  /** Click/tap or keyboard selection. Hovering only previews a session. */
  onDayChange?: (day: string) => void
  /** Lets a host move focus to the quote after the user selects a new symbol. */
  headingRef?: Ref<HTMLHeadingElement>
}

const indicators = [{ value: 'MACD', label: 'MACD' }, { value: 'RSI', label: 'RSI' }] as const

type DaySelection = Pick<SteadyStockChartProps, 'day' | 'onDayChange'>

function LinkedPanes({ children, day, onDayChange }: DaySelection & { children: ReactNode }) {
  const [previewDay, select] = useState<string | null>(null)
  const [localDay, setLocalDay] = useState<string>()
  const selectedDay = day ?? localDay
  // A host can navigate while the pointer is still over a different candle.
  useLayoutEffect(() => { select(previous => previous === selectedDay ? previous : null) }, [selectedDay])
  const cursor = useMemo(() => ({
    day: previewDay, select, selectedDay,
    commit: onDayChange && ((next: string) => {
      if (next === selectedDay) return
      if (day === undefined) setLocalDay(next)
      onDayChange(next)
    }),
  }), [previewDay, selectedDay, day, onDayChange])
  return <div onPointerLeave={e => { if (e.pointerType !== 'touch') select(null) }}
    onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) select(null) }}>
    <LinkedCharts value={cursor}>{children}</LinkedCharts>
  </div>
}

function StockChartBody({ stock, indicator, changeIndicator, headingRef, day, onDayChange }: DaySelection & {
  stock: ReturnType<typeof alignStock>; indicator: 'MACD' | 'RSI'; changeIndicator: (value: 'MACD' | 'RSI') => void; headingRef?: Ref<HTMLHeadingElement>
}) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const { quote, asOf, currency } = stock, change = quoteChange(quote)
  const [priceTable, setPriceTable] = useState(false)
  const [indicatorTable, setIndicatorTable] = useState(false)
  const study = useMemo(() => indicator === 'MACD' ? macdPlot(stock.macd, isEnglish) : rsiPlot(stock.rsi), [stock, indicator, isEnglish])
  // alignStock supplies candles and both indicators on the same sorted trading-day calendar.
  const candles = useMemo(() => stock.candles.map((candle, i) => ({
    ...candle, extraValues: study.rows[i].values,
  })), [stock, study])
  const picker = (resumeInspection: () => void) => <SteadySegmented label={translate('Technical indicators', "技术指标")} options={indicators} value={indicator}
    onChange={next => { changeIndicator(next); resumeInspection() }} />
  return <SteadyResourceCard className="cx-stock-detail" data-readout-scope>
    <header className="cx-stock-quotehead">
      <div><h2 ref={headingRef} tabIndex={-1}>{quote.name}</h2><span>{quote.symbol} {translate(' · Daily', '· 日线')}</span></div>
      <div className="cx-stock-price"><strong>{numberText(quote.price)}</strong><span>{currency}</span></div>
      <div className="cx-stock-asof"><strong data-sign={Math.sign(change ?? 0)}>{signedPercent(change)}</strong><small>{asOf ? asOf + translate(' Close', ' 收盘') : translate('No closing price', '暂无收盘价')}</small></div>
    </header>
    <LinkedPanes day={day} onDayChange={onDayChange}>
      <SteadyCandlestick title={translate('Candles and volume', "K 线与成交量")} currency={currency} volumeUnit={stock.volumeUnit}
        data={candles} extraReadings={study.series} earnings={stock.earnings} movingAverageWindow={5}
        pricePaneHeight={268 - (indicatorTable ? candleTimeAxisHeight : 0)} volumePaneHeight={32} showTimeAxis={indicatorTable}
        tableOpen={priceTable} onTableChange={setPriceTable} />
      <div className="cx-stock-indicator">
        <SeriesChart {...study} showSeriesKey={false} title={indicator} headerControl={picker} height={80}
          showReadout={priceTable} tableOpen={indicatorTable} onTableChange={setIndicatorTable} />
      </div>
    </LinkedPanes>
  </SteadyResourceCard>
}

export function SteadyStockChart({ stock, headingRef, day, onDayChange }: SteadyStockChartProps) {
  const isEnglish = useEnglish()
  const aligned = useMemo(() => alignStock(stock, isEnglish), [stock, isEnglish])
  const [indicator, setIndicator] = useState<'MACD' | 'RSI'>('MACD')
  return <StockChartBody key={stock.symbol} stock={aligned} indicator={indicator}
    changeIndicator={setIndicator} headingRef={headingRef} day={day} onDayChange={onDayChange} />
}
