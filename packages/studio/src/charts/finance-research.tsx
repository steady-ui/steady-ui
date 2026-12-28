import { useSteadyText } from '../tokens/locale'
import { HistogramChart } from './histogram-chart'
import { blue, changeColor, finite, gain, purple, valid } from './finance-chart'
import type { ChartContext, Value } from './finance-chart'
import { MatrixChart } from './finance-matrix'
import type { MatrixData } from './finance-matrix'
import { RankedChart, SeriesChart } from './finance-series'
import type { LabeledValue } from './finance-series'

export function SteadyEquityCurve(inputProps: ChartContext & {
  data: readonly { label: string; strategy: Value; benchmark: Value; marketIndex?:Value }[]
  highlightRange?: readonly [string, string]
  comparison?:boolean; marketIndex?:boolean
}) {
  const translate = useSteadyText()
  const { data, comparison=false, marketIndex=false, title = translate('Strategy vs. benchmark NAV', '策略与基准净值'), ...context } = inputProps
  const base=data[0]
  const ratio=(value:Value|undefined,start:Value|undefined)=>finite(value)&&finite(start)&&start>0 ? value/start : null
  const normalized=(v:Value)=>v===null?null:(v-1)*100
  return <SeriesChart {...context} title={title} rows={data.map(d => {
    const own=ratio(d.strategy,base?.strategy),benchmark=ratio(d.benchmark,base?.benchmark)
    const values=comparison ? [normalized(own),normalized(benchmark),normalized(ratio(own,benchmark))] : [d.strategy,d.benchmark]
    if(marketIndex)values.push(comparison ? normalized(ratio(d.marketIndex,base?.marketIndex)) : d.marketIndex ?? null)
    return {day:d.label,label:d.label,values}
  })} series={[
    { label: comparison?translate('Strategy return', '策略收益'):translate('Strategy NAV', '策略净值'), unit:comparison?'%':'', color: blue, mark: 'area', digits:comparison?2:4 },
    { label: comparison?translate('Benchmark return', '基准收益'):translate('Benchmark NAV', '基准净值'), unit:comparison?'%':'', color: purple, dashed: true, digits:comparison?2:4 },
    ...(comparison?[{label:translate('Relative return', '相对基准收益'),color:'var(--cx-market-teal)',unit:'%'}]:[]),
    ...(marketIndex?[{label:translate('Market index', '市场指数'),color:'var(--cx-secondary)',unit:comparison?'%':''}]:[])
  ]} />
}

export function SteadyDrawdown(inputProps: ChartContext & { data: readonly (LabeledValue & {benchmark?:Value})[]; highlightRange?: readonly [string, string] }) {
  const translate = useSteadyText()
  const { data, title = translate('Strategy drawdown', '策略回撤'), ...context } = inputProps
  const compare=data.some(r=>finite(r.benchmark))
  const peaks=[0,0]
  const rows=data.map(d=>({day:d.label,label:d.label,values:(compare?[d.value,d.benchmark]:[d.value]).map((v,i)=>{
    if(!finite(v)||v<0)return null
    peaks[i]=Math.max(peaks[i],v)
    return peaks[i]>0?(v/peaks[i]-1)*100:null
  })}))
  return <SeriesChart {...context} title={title} rows={rows} includeZero series={[{ label:translate('Below peak', '距历史峰值'), color:purple,unit:'%',mark:'area' },
    ...(compare?[{label:translate('Benchmark drawdown', '基准回撤'),color:'var(--cx-secondary)',unit:'%',dashed:true}]:[])]}/>
}

export function SteadyMonthlyReturns(inputProps: ChartContext & {
  data: readonly { year: number; months: readonly Value[] }[]
}) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const { data, title = translate('Monthly returns', '月度收益日历'), ...context } = inputProps
  return <MatrixChart {...context} title={title} directional metric={translate('Monthly return', "月收益")} unit="%" data={{
    columns: Array.from({ length: 12 }, (_,i) => isEnglish ? String(i+1) : (i+1) + '月'),
    rows: data.map(d => ({ label: String(d.year), values: d.months })),
  }} />
}

export function SteadyReturnDistribution(inputProps: ChartContext & {
  returns: readonly Value[]; bins?: number
}) {
  const translate = useSteadyText()
  const { returns, bins = 10, title = translate('Return distribution', '收益分布'), ...context } = inputProps
  return <HistogramChart {...context} title={title} data={returns} bins={bins} unit="%" />
}

export function SteadyFactorIC(inputProps: ChartContext & { data: readonly LabeledValue[]; window?: number }) {
  const translate = useSteadyText()
  const { data, window = 5, title = translate('Factor Rank IC', '因子 Rank IC'), ...context } = inputProps
  const n = Number.isSafeInteger(window) && window >= 1 ? window : 5
  const readings = data.map(d => finite(d.value) && Math.abs(d.value) <= 1 ? d.value : null)
  let sum = 0, present = 0
  const rows = data.map((d,i) => {
    const incoming = readings[i], outgoing = readings[i-n]
    if (finite(incoming)) { sum += incoming; present++ }
    if (finite(outgoing)) { sum -= outgoing; present-- }
    return { label: d.label, values: [incoming, present === n ? sum/n : null] }
  })
  return <SeriesChart {...context} title={title} rows={rows}
    series={[{ label: 'Rank IC', color: blue, digits: 3, mark: 'bar' }, { label: n + translate('-period mean', '期均值'), color: purple, digits: 3 }]} />
}

export function SteadyQuantileReturns(inputProps: ChartContext & { data: readonly LabeledValue[] }) {
  const translate = useSteadyText()
  const { data, title = translate('Factor group returns', '因子分组收益'), ...context } = inputProps
  return <SeriesChart {...context} title={title} rows={data.map(d => ({ label: d.label, values: [d.value] }))}
    series={[{ label: translate('Average group return', '组内平均收益'), color: gain, colorAt: i => changeColor(data[i]?.value), unit: '%', mark: 'bar' }]} />
}
export function SteadyFactorExposure(inputProps: ChartContext & { data: readonly LabeledValue[] }) {
  const translate = useSteadyText()
  const { data, title = translate('Style exposure', '风格因子暴露'), ...context } = inputProps
  return <RankedChart {...context} title={title} data={data} metric={translate('Standardized exposure', "标准化暴露")} unit="" color={blue} />
}
export function SteadyRollingVolatility(inputProps: ChartContext & {
  data: readonly LabeledValue[]; window?: number; periodsPerYear?: number
}) {
  const translate = useSteadyText()
  const { data, window = 20, periodsPerYear = 252, title = translate('Rolling annualized volatility', '滚动年化波动率'), ...context } = inputProps
  const n = Number.isSafeInteger(window) && window >= 2 ? window : 20
  const annual = finite(periodsPerYear) && periodsPerYear > 0 ? periodsPerYear : 252
  // Values are periodic returns in percent. A missing observation invalidates the entire window.
  let sum = 0, sumSquares = 0, present = 0
  const rows = data.map((d,i) => {
    const a = valid(d.value), b = valid(data[i-n]?.value)
    if (a !== null) { sum += a; sumSquares += a*a; present++ }
    if (b !== null) { sum -= b; sumSquares -= b*b; present-- }
    const variance = present === n ? Math.max(0, (sumSquares - sum*sum/n)/(n-1)) : null
    return { label: d.label, values: [variance === null ? null : Math.sqrt(variance * annual)] }
  })
  return <SeriesChart {...context} title={title} rows={rows} includeZero
    series={[{ label: n + translate('-period volatility', '期波动率'), unit: '%', color: purple, mark: 'area' }]} />
}
export function SteadyParameterHeatmap(inputProps: ChartContext & {
  data: MatrixData; metric?: string; unit?: string
}) {
  const translate = useSteadyText()
  const { data, metric = translate('Sharpe ratio', '夏普比率'), unit, title = translate('Parameter sensitivity', '参数敏感性'), ...context } = inputProps
  return <MatrixChart {...context} title={title} data={data} metric={metric} unit={unit} sequential />
}

