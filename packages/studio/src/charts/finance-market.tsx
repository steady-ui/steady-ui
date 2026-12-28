import { useSteadyText } from '../tokens/locale'
import { Axis, FinanceChart, Labels, amber, blue, center, extent, finite, left, lime, project, purple, right, slot, valid } from './finance-chart'
import type { ChartContext, Column, Value } from './finance-chart'
import { RankedChart, SeriesChart } from './finance-series'
import type { LabeledValue } from './finance-series'
import type { SteadyEarningsEvent } from '../blocks/earnings-events'
import { macdPlot, rsiPlot, type MacdPoint, type RsiPoint } from '../blocks/stock-indicators'

export const candleTimeAxisHeight = 23
const marketBlue = 'var(--cx-market-blue)'

export type SteadyCandle = {
  day?: string; label: string; open: Value; close: Value; high: Value; low: Value; volume: Value
  extraValues?: readonly Value[]
}
type CandleProps = ChartContext & {
  data: readonly SteadyCandle[]; earnings?: readonly SteadyEarningsEvent[]
  currency?: string; volumeUnit?: string; movingAverageWindow?: number
  pricePaneHeight?: number; volumePaneHeight?: number; showTimeAxis?: boolean
  colorConvention?: 'red-up' | 'green-up'
  tableOpen?: boolean; onTableChange?: (open: boolean) => void
  /** Readout and table columns for each candle's extraValues, in the same order. */
  extraReadings?: readonly Column[]
}
export function SteadyCandlestick(inputProps: CandleProps) {
  const translate = useSteadyText()
  const {
  data, earnings = [], currency = translate(' CNY', '元'), volumeUnit = translate(' × 10k shares', '万股'), movingAverageWindow,
  pricePaneHeight = 105, volumePaneHeight = 49, extraReadings = [], showTimeAxis = true,
  colorConvention = 'red-up', title = translate('Candles and volume', 'K 线与成交量'), ...context
} = inputProps
  const rows = data.map(d => {
    const ohlc = [d.open, d.high, d.low, d.close]
    const consistent = ohlc.every(finite) && d.high! >= Math.max(d.open!, d.close!) && d.low! <= Math.min(d.open!, d.close!)
    return { day: d.day, label: d.label, values: [...(consistent ? ohlc : [null, null, null, null]), finite(d.volume) && d.volume >= 0 ? d.volume : null] }
  })
  const window = Number.isSafeInteger(movingAverageWindow) && movingAverageWindow! > 1 ? movingAverageWindow! : 0
  if (window) {
    let sum = 0, available = 0
    rows.forEach((r,i) => {
      const close = r.values[3], leaving = rows[i-window]?.values[3]
      if (finite(close)) { sum += close; available++ }
      if (finite(leaving)) { sum -= leaving; available-- }
      r.values.push(available === window ? sum/window : null)
    })
  }
  if (extraReadings.length) {
    rows.forEach((row, i) => row.values.push(...extraReadings.map((_, j) => data[i].extraValues?.[j] ?? null)))
  }
  const price = extent(rows.flatMap(r => r.values.slice(0, 4)))
  const volumeMax = extent(rows.map(r => r.values[4]), true)[1]
  const up = colorConvention === 'red-up' ? 'var(--cx-market-red)' : 'var(--cx-market-teal)'
  const down = colorConvention === 'red-up' ? 'var(--cx-market-teal)' : 'var(--cx-market-red)'
  const priceBottom = 12 + (finite(pricePaneHeight) ? Math.max(40, pricePaneHeight) : 105)
  const volumeBand = finite(volumePaneHeight) ? Math.max(16, volumePaneHeight) : 49
  const volumeBottom = priceBottom + volumeBand
  const maxVolumeBarHeight = Math.round(volumeBand * 0.65)
  const markers = new Map<string, { index: number; captions: string[] }>()
  if (earnings.length) {
    const timestamps = data.map(d => Date.parse((d.day ?? d.label) + 'T00:00:00Z'))
    for (const event of earnings) {
      const time = Date.parse(event.disclosureDay + 'T00:00:00Z')
      const after = timestamps.findIndex(stamp => stamp >= time)
      if (after < 0 || (after === 0 && timestamps[0] !== time)) continue
      const index = timestamps[after] === time ? after : after - (timestamps[after] - time) / (timestamps[after] - timestamps[after-1])
      if (!finite(index)) continue
      const marker = markers.get(event.disclosureDay) ?? { index, captions: [] }
      marker.captions.push(event.reportPeriod)
      markers.set(event.disclosureDay, marker)
    }
  }
  const axisBottom = volumeBottom + (markers.size ? 20 : 0)
  const y = (v: number) => project(v, price, priceBottom, 12)
  const priceColumns: Column[] = [
    ...[translate('Open', '开'),translate('High', '高'),translate('Low', '低'),translate('Close', '收')].map(label => ({ label, unit: currency })),
    { label: translate('Volume', '量'), unit: volumeUnit },
  ]
  if (window) priceColumns.push({ label: 'MA' + window, unit: currency, color: marketBlue, mark: 'line' })
  return <FinanceChart {...context} title={title} rows={rows}
    columns={[...priceColumns, ...extraReadings]} plottedColumns={priceColumns.length}
    height={axisBottom + 5 + (showTimeAxis ? candleTimeAxisHeight : 0)}
    description={markers.size ? translate('Earnings date ', '财报披露日 ') + [...markers].map(([day,m]) => day + ' ' + m.captions.join('、')).join('，') : undefined}>
    {({ width, active }) => {
      const bar = Math.min(18, slot(width, rows.length) * .7)
      let move = true
      const meanLine = rows.map((r,i) => {
        const mean = r.values[5]
        if (!finite(mean)) { move = true; return '' }
        const command = move ? 'M' : 'L'
        move = false
        return command + center(width, rows.length, i) + ',' + y(mean)
      }).join(' ')
      return <><Axis width={width} domain={price} yTop={12} yBottom={priceBottom} zero={false} />
        <text x={left - 7} y={volumeBottom - 5} className="cx-fchart-label" textAnchor="end">{translate('Volume', '量')}</text>
        {rows.map((r, i) => {
          const [o,h,l,c,v] = r.values, x = center(width, rows.length, i)
          const color = !finite(o) || !finite(c) || c === o ? 'var(--cx-secondary)' : c > o ? up : down
          return <g key={i} color={color} data-readout-anchor={i === active || undefined}>
            {finite(o) && finite(c) && finite(l) && finite(h) && <>
              <line x1={x} x2={x} y1={y(h)} y2={y(l)} stroke="currentColor" />
              <rect x={x - bar / 2} y={Math.min(y(o), y(c))} width={bar} height={Math.max(1, Math.abs(y(c) - y(o)))} stroke="currentColor" strokeWidth={c > o ? 1.5 : 1} fill={c > o ? 'var(--cx-elevated)' : 'currentColor'} />
            </>}
            {finite(v) && <rect x={x - bar / 2} y={volumeBottom - v / volumeMax * maxVolumeBarHeight} width={bar} height={v / volumeMax * maxVolumeBarHeight} fill="currentColor" fillOpacity=".86" />}
          </g>
        })}
        {window > 0 && <path d={meanLine} fill="none" stroke={marketBlue} strokeWidth="1.5" />}
        {active !== null && <line x1={center(width, rows.length, active)} x2={center(width, rows.length, active)} y1="7" y2={volumeBottom + 3} className="cx-fchart-guide" />}
        {Array.from(markers, ([day, marker]) => <g key={day} data-earnings-day={day} transform={'translate(' + center(width,rows.length,marker.index) + ' ' + (volumeBottom+12) + ')'} className="cx-earnings-marker">
          <title>{day} · {marker.captions.join('、')} {translate('Earnings', '财报')}</title><rect x="-7" y="-7" width="14" height="14" rx="3" /><text y="3.5" textAnchor="middle">E</text></g>)}
        {showTimeAxis && <Labels width={width} labels={rows.map(r => r.label)} y={axisBottom + 21} />}</>
    }}
  </FinanceChart>
}

export function SteadySectorPerformance(inputProps: ChartContext & { data: readonly LabeledValue[] }) {
  const translate = useSteadyText()
  const { data, title = translate('Sector performance', '板块涨跌幅'), ...context } = inputProps
  return <RankedChart {...context} title={title} directional metric={translate('Period change', "区间涨跌")} unit="%" color={blue} data={[...data].sort((a,b) => (valid(b.value) ?? -Infinity) - (valid(a.value) ?? -Infinity))} />
}
export function SteadyValuationBand(inputProps: ChartContext & {
  data: readonly { label: string; pe: Value; p25: Value; p75: Value }[]
}) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const { data, title = translate('Valuation range', '估值区间'), ...context } = inputProps
  return <SeriesChart {...context} title={title} band={[1, 2]} rows={data.map(d => ({ label: d.label, values: [d.pe, d.p25, d.p75] }))}
    series={[{ label: translate('P/E', '市盈率'), unit: (isEnglish ? '×' : '倍'), color: blue }, { label: 'P25', unit: (isEnglish ? '×' : '倍'), color: lime, dashed: true }, { label: 'P75', unit: (isEnglish ? '×' : '倍'), color: purple, dashed: true }]} />
}
export function SteadyCapitalFlow(inputProps: ChartContext & {
  unit?: string; data: readonly { label: string; inflow: Value; outflow: Value }[]
}) {
  const translate = useSteadyText()
  const { data, unit = translate(' CNY 100m', '亿元'), title = translate('Net inflow', '资金净流入'), ...context } = inputProps
  const rows = data.map(d => {
    const incoming = finite(d.inflow) && d.inflow >= 0 ? d.inflow : null
    const outgoing = finite(d.outflow) && d.outflow >= 0 ? d.outflow : null
    return { label: d.label, values: [incoming, outgoing === null ? null : -outgoing, incoming === null || outgoing === null ? null : incoming - outgoing] }
  })
  return <SeriesChart {...context} title={title} rows={rows} series={[
    { label: translate('Inflow', '流入'), unit, color: blue, mark: 'bar' }, { label: translate('Outflow', '流出'), unit, color: purple, mark: 'bar' }, { label: translate('Net', '净额'), unit, color: amber },
  ]} />
}
export function SteadyMacd(inputProps: ChartContext & { data: readonly MacdPoint[] }) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const { data, title = translate('MACD', 'MACD 指标'), ...context } = inputProps
  return <SeriesChart {...context} title={title} {...macdPlot(data, isEnglish)} />
}
export function SteadyRsi(inputProps: ChartContext & { data: readonly RsiPoint[] }) {
  const translate = useSteadyText()
  const { data, title = translate('Relative strength', '相对强弱指标'), ...context } = inputProps
  return <SeriesChart {...context} title={title} {...rsiPlot(data)} />
}

export function SteadyOrderDepth(inputProps: ChartContext & {
  data: readonly { price: number; size: number; side: 'bid' | 'ask' }[]; priceUnit?: string; volumeUnit?: string
}) {
  const translate = useSteadyText()
  const { data, priceUnit = translate(' CNY', '元'), volumeUnit = translate(' lots', '手'), title = translate('Market depth', '盘口深度'), ...context } = inputProps
  const levels = new Map<number, { bid: number; ask: number }>()
  for (const d of data) {
    if (!finite(d.price) || !finite(d.size) || d.size <= 0) continue
    const level = levels.get(d.price) ?? { bid: 0, ask: 0 }
    level[d.side] += d.size
    levels.set(d.price, level)
  }
  const prices = [...levels.keys()].sort((a,b) => a-b)
  let bid = prices.reduce((n,p) => n + levels.get(p)!.bid, 0), ask = 0
  const rows = prices.map(p => {
    const level = levels.get(p)!
    ask += level.ask
    const row = { label: p + priceUnit, values: [level.bid ? bid : null, level.ask ? ask : null] }
    bid -= level.bid
    return row
  })
  const domain = extent(rows.flatMap(r => r.values), true), priceRange = extent(prices)
  const x = (p: number, w: number) => project(p, priceRange, left, right(w))
  const y = (n: number) => project(n, domain, 150, 14)
  const sides = [{ label: translate('Bid volume', '累计买量'), unit: volumeUnit, color: blue }, { label: translate('Ask volume', '累计卖量'), unit: volumeUnit, color: purple }]
  return <FinanceChart {...context} title={title} rows={rows} columns={sides} seriesKey={sides}
    locate={(px, _, w) => prices.reduce((near, p, i) => Math.abs(x(p, w) - px) < Math.abs(x(prices[near], w) - px) ? i : near, 0)}>
    {({ width, active }) => <><Axis width={width} domain={domain} />
      {[blue, purple].map((color, j) => {
        const points = rows.flatMap((r,i) => finite(r.values[j]) ? [{ index: i, x: x(prices[i], width), y: y(r.values[j]!) }] : [])
        if (!points.length) return null
        const path = points.map((p,i) => i ? (j === 0 ? 'V' + p.y + ' H' + p.x : 'H' + p.x + ' V' + p.y) : 'M' + p.x + ',' + p.y).join(' ')
        return <g key={j} color={color}><path fill="currentColor" opacity=".16" d={path + ' V150 H' + points[0].x + ' Z'} /><path d={path} stroke="currentColor" strokeWidth="2.4" fill="none" />
          {points.map(p => <circle key={p.x} data-readout-anchor={p.index === active || undefined} cx={p.x} cy={p.y} r="2.3" fill="currentColor" />)}</g>
      })}
      {active !== null && <line x1={x(prices[active], width)} x2={x(prices[active], width)} y1="12" y2="150" className="cx-fchart-guide" />}
      <g className="cx-fchart-axis"><text x={left} y="169">{rows[0]?.label}</text>{rows.length > 1 && <text x={right(width)} y="169" textAnchor="end">{rows.at(-1)?.label}</text>}</g>
    </>}
  </FinanceChart>
}

