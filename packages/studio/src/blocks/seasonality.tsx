import { useSteadyText } from '../tokens/locale'
import { useMemo, useState } from 'react'
import { finite, type Value } from '../charts/finance-chart'
import { SeriesChart, seriesDasharray } from '../charts/finance-series'
import './market-studies.css'

export type SteadySeasonalPrice = { day: string; close: Value }
// A leap-year grid keeps March at the same x in every year.
const calendar = Array.from({length:366}, (_, i) => new Date(Date.UTC(2000,0,i+1)).toISOString().slice(5,10))
const monthTicks = calendar.flatMap((md,index) => md.endsWith('-01') ? [{index,label:Number(md.slice(0,2))+'月'}] : [])
const yearColors = ['var(--cx-market-blue)', 'var(--cx-market-teal)', 'var(--cx-market-orange)', 'var(--cx-market-purple)', 'var(--cx-market-red)']
function annualPaths(prices: readonly SteadySeasonalPrice[]) {
  const closes = new Map(prices.map(p => [p.day, p.close]))
  const byYear = new Map<string, Map<string, Value>>()
  for (const day of [...closes.keys()].sort()) {
    const close = closes.get(day), year = day.slice(0,4), md = day.slice(5)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) continue
    const time = Date.parse(day + 'T00:00:00Z')
    if (!finite(time) || new Date(time).toISOString().slice(0,10) !== day) continue
    if (!byYear.has(year)) byYear.set(year,new Map())
    byYear.get(year)!.set(md, finite(close) && close > 0 ? close : null)
  }
  const paths = new Map<string, Map<string, number>>()
  for (const [year,observations] of byYear) {
    const validDays = [...observations.keys()].filter(day => finite(observations.get(day)))
    if (!validDays.length) continue
    const first = validDays[0], last = validDays[validDays.length-1], base = observations.get(first)!
    const path = new Map<string, number>()
    let close: Value = null
    for (const day of calendar) {
      if (day < first || day > last) continue
      if (day === '02-29' && new Date(Date.UTC(Number(year),1,29)).getUTCMonth() !== 1) continue
      if (observations.has(day)) close = observations.get(day) ?? null
      if (finite(close)) path.set(day, (close / base - 1)*100)
    }
    paths.set(year,path)
  }
  return paths
}
export function SteadySeasonality({ prices, symbol }: { prices: readonly SteadySeasonalPrice[]; symbol: string }) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const paths = useMemo(() => annualPaths(prices), [prices])
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set())
  const series = [...paths.keys()].map((year,i) => ({ label: year, color: yearColors[i%yearColors.length], unit: '%', mark:'line' as const, dashed: i%2 === 1, strokeWidth:1.6 }))
  const mean = { label:translate('Mean', '均值'), color:'var(--cx-ink)', unit:'%', mark:'line' as const, dashed:true, strokeWidth:2.4 }
  const visible = [...series, mean].filter(s => !hidden.has(s.label))
  const rows = calendar.map(label => {
    const returns = [...paths.values()].map(path => path.get(label)).filter(finite)
    const average = returns.length ? returns.reduce((a,b) => a+b,0)/returns.length : null
    return { label, values: visible.map(s => s === mean ? average : paths.get(s.label)?.get(label) ?? null) }
  })
  function toggle(key: string) {
    setHidden(current => { const next = new Set(current); if (next.has(key)) next.delete(key); else next.add(key); return next })
  }
  return <div className="cx-study-group cx-seasonal" data-readout-scope>
    <div className="cx-study-switches" data-readout-controls role="group" aria-label={translate('Years and mean', "显示年份与均值")}>{[...series,mean].map(s =>
      <button key={s.label} type="button" aria-pressed={!hidden.has(s.label)} onClick={() => toggle(s.label)}>
        <svg width="10" height="3" aria-hidden="true">
          <path d="M0 1.5h10" stroke={s.color} strokeWidth={s.strokeWidth}
            strokeDasharray={s.dashed ? seriesDasharray : undefined} strokeDashoffset={s.dashed ? 2 : undefined} />
        </svg>{s.label}</button>)}</div>
    <SeriesChart title={translate('Seasonality overlay', "季节性走势叠加")} subtitle={symbol + translate(' · Each year starts at zero. The latest close carries forward within coverage. The mean weights each available year equally.', ' · 年初首个有效收盘归零，覆盖期内沿用最近收盘，均值按有效年份等权')} rows={rows}
      series={visible} showSeriesKey={false} includeZero ticks={isEnglish ? monthTicks.map(t => ({...t, label: String(Number(calendar[t.index].slice(0,2)))})) : monthTicks} />
  </div>
}
