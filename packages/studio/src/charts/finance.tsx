import { numberFormat } from '../tokens/number-formats'
import { useSteadyConfig } from '../tokens/provider'
import { useSteadyText } from '../tokens/locale'
import { useId, useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import { Star, TrendingUp, ChartNoAxesColumn } from 'lucide-react'
import { SteadyResourceCard } from '../blocks/resource-card'
import { SteadySegmented } from '../primitives/segmented'
import { SteadyIconButton } from '../primitives/button'
import { SteadyBadge } from '../primitives/feedback'
import { ChartReadout } from './chart-readout'

// Product extensions using Codex primitives, not recovered app components.
export type SteadyPricePoint = { time: number; label: string; value: number | null }
export type SteadyQuotePeriod = { id: string; label: string; points: readonly SteadyPricePoint[] }
export type SteadyStockQuoteProps = {
  name: string; symbol: string; currency?: string; asOf: string; price: number | null; previousClose: number | null
  periods: readonly SteadyQuotePeriod[]; defaultPeriodId?: string; sample?: boolean
  colorConvention?: 'red-up' | 'green-up'; watched?: boolean; onWatchChange?: (watched: boolean) => void
  stats?: readonly { label: string; value: string }[]
}
export type SteadyFinancialMetric = {
  id: string; label: string; value: number | null; previousValue?: number | null
  color?: 'blue' | 'purple' | 'lime'
  quarters: readonly { label: string; value: number | null; previousValue?: number | null }[]
}
export type SteadyFinancialOverviewProps = {
  company: string; period: string; unit: string; metrics: readonly SteadyFinancialMetric[]
  defaultMetricId?: string; sourceLabel: string; sample?: boolean
}

const finite = (value: number | null | undefined): value is number => typeof value === 'number' && Number.isFinite(value)
const growth = (value: number | null, prior: number | null | undefined) => finite(value) && finite(prior) && prior > 0 ? (value - prior) / prior * 100 : null
const direction = (value: number | null) => value == null || value === 0 ? 'flat' : value > 0 ? 'up' : 'down'
function useQuoteFormat() {
  const { locale } = useSteadyConfig()
  const formatter = numberFormat(locale, 'currencyAmount')
  const number = (value: number | null | undefined) => finite(value) ? formatter.format(value) : '—'
  const signed = (value: number) => (value > 0 ? '+' : '') + number(value)
  const percent = (value: number | null) => value == null ? '—' : signed(value) + '%'
  return { number, signed, percent }
}

function Delta({ value, label }: { value: number | null; label: string }) {
  const { percent } = useQuoteFormat()
  return <span className="cx-finance-delta" data-direction={direction(value)}>
    {label} {percent(value)}
  </span>
}

/** Timestamps set X spacing; missing prices break the path. */
function PricePlot({ points, currency }: { points: readonly SteadyPricePoint[]; currency: string }) {
  const translate = useSteadyText()
  const { number, signed, percent } = useQuoteFormat()
  const uid = useId(), [index, setIndex] = useState(Math.max(0, points.length - 1))
  const [inspecting, setInspecting] = useState(false)
  const selected = points[Math.min(index, points.length - 1)]
  const values = points.map(point => point.value).filter(finite)
  if (!values.length) return <div className="cx-finance-empty">{translate('No price data', '暂无价格数据')}</div>
  const low = Math.min(...values), high = Math.max(...values), span = high - low || Math.max(Math.abs(high) * .02, 1)
  const firstTime = points[0].time, timeSpan = points.at(-1)!.time - firstTime || 1
  const x = (point: SteadyPricePoint) => 8 + (point.time - firstTime) / timeSpan * 584
  const y = (value: number) => 28 + (high - value) / span * 120
  const segments: SteadyPricePoint[][] = []
  let segment: SteadyPricePoint[] = []
  for (const point of points) {
    if (!finite(point.value)) { segment = []; continue }
    if (!segment.length) segments.push(segment)
    segment.push(point)
  }
  // BoardUI SeriesPlot's bounded cubic segments pass through every observation.
  const line = (segment: SteadyPricePoint[]) => segment.map((point, i) => {
    const prior = segment[i - 1]
    if (!prior) return `M${x(point)},${y(point.value!)}`
    const mid = (x(prior) + x(point)) / 2
    return `C${mid},${y(prior.value!)} ${mid},${y(point.value!)} ${x(point)},${y(point.value!)}`
  }).join(' ')
  const path = segments.map(line).join(' ')
  const area = segments.map(segment => `${line(segment)} L${x(segment.at(-1)!)},166 L${x(segment[0])},166 Z`).join(' ')
  const rangeChange = growth(points.at(-1)!.value, points[0].value)
  const selectedIndex = Math.min(index, points.length - 1)
  const inspectPointer = (event: PointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect()
    const plotX = (event.clientX - bounds.left) / bounds.width * 600
    const targetTime = firstTime + Math.max(0, Math.min(1, (plotX - 8) / 584)) * timeSpan
    setIndex(points.reduce((best, point, i) => Math.abs(point.time - targetTime) < Math.abs(points[best].time - targetTime) ? i : best, 0))
    setInspecting(true)
  }
  return <figure className="cx-finance-price-figure">
    <div className="cx-finance-plot" role="slider" tabIndex={0} aria-label={translate('Price history', "价格走势")}
      aria-valuemin={0} aria-valuemax={points.length - 1} aria-valuenow={selectedIndex} aria-valuetext={`${selected.label}，${number(selected.value)} ${currency}`}
      aria-describedby={`${uid}-desc`} aria-orientation="horizontal"
      onPointerEnter={inspectPointer} onPointerMove={inspectPointer} onPointerDown={inspectPointer}
      onPointerLeave={event => { if (event.pointerType !== 'touch') setInspecting(false) }} onPointerCancel={() => setInspecting(false)}
      onFocus={() => setInspecting(true)} onBlur={() => setInspecting(false)} onKeyDown={event => {
        if (event.key === 'Escape') { setInspecting(false); return }
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? points.length - 1
          : ['ArrowLeft', 'ArrowDown'].includes(event.key) ? Math.max(0, selectedIndex - 1)
          : ['ArrowRight', 'ArrowUp'].includes(event.key) ? Math.min(points.length - 1, selectedIndex + 1) : undefined
        if (next == null) return
        event.preventDefault(); setIndex(next); setInspecting(true)
      }}>
      <svg viewBox="0 0 600 176" preserveAspectRatio="none" role="img" aria-labelledby={`${uid}-title ${uid}-desc`}>
        <title id={`${uid}-title`}>{translate('Price history', '价格走势')}</title>
        <desc id={`${uid}-desc`}>{translate('Price range', '价格范围')} {number(low)} {translate(' to ', '至')} {number(high)} {currency}{translate(', period change', '，区间涨跌')} {rangeChange == null ? '—' : signed(rangeChange) + '%'}{translate('. Hover or touch to inspect. Use arrows to move, Home and End for the first and last points, and Esc to dismiss. Missing values create gaps.', '。移动鼠标或触摸图表查值；方向键逐点查看，Home/End 到首末，Esc 关闭提示。缺失数据不连线。')}</desc>
        <defs><linearGradient id={`${uid}-area`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity=".30" /><stop offset="1" stopColor="currentColor" stopOpacity=".015" />
        </linearGradient></defs>
        <line x1="8" x2="592" y1="154" y2="154" className="cx-finance-gridline" />
        <path className="cx-finance-area" d={area} fill={`url(#${uid}-area)`} />
        <path className="cx-finance-line" d={path} fill="none" stroke="currentColor" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
        {finite(selected.value) && <>
          {inspecting && <line x1={x(selected)} x2={x(selected)} y1="8" y2="164" className="cx-finance-crosshair" />}
          <circle data-readout-anchor={inspecting || undefined} cx={x(selected)} cy={y(selected.value)} r="9" fill="currentColor" opacity=".16" />
          <circle cx={x(selected)} cy={y(selected.value)} r="4.5" fill="currentColor" stroke="var(--cx-elevated)" strokeWidth="2" />
        </>}
      </svg>
      {inspecting && <ChartReadout className="cx-finance-chart-tooltip" atStart={x(selected) >= 300}
        heading={selected.label} onDismiss={() => setInspecting(false)} fields={[
          { label: translate('Price', '价格'), value: number(selected.value) + ' ' + currency },
          { label: translate('Period change', '区间涨跌'), value: <span data-direction={direction(rangeChange)}>{percent(rangeChange)}</span> },
        ]} />}
      <span className="cx-finance-axis-high">{number(high)}</span><span className="cx-finance-axis-low">{number(low)}</span>
    </div>
    <div className="cx-finance-time-axis"><span>{points[0].label}</span><span>{points.at(-1)!.label}</span></div>
  </figure>
}

function FinancialQuarterPlot({ metric, period, unit }: { metric: SteadyFinancialMetric; period: string; unit: string }) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const { number } = useQuoteFormat()
  const [hovered, setHovered] = useState<number>(), [pinned, setPinned] = useState<number>()
  const active = hovered ?? pinned, selected = active == null ? undefined : metric.quarters[active]
  const values = metric.quarters.flatMap(item => [item.value, item.previousValue]).filter(finite)
  const max = Math.max(0, ...values), min = Math.min(0, ...values), span = max - min || 1
  const baseline = max / span * 100
  const comparing = metric.quarters.some(item => finite(item.previousValue))
  const barStyle = (value: number | null | undefined): CSSProperties => ({
    top: `${finite(value) && value >= 0 ? (max - value) / span * 100 : baseline}%`,
    height: `${finite(value) ? Math.abs(value) / span * 100 : 0}%`,
  })
  return <figure className="cx-finance-quarter-figure" onKeyDown={event => { if (event.key === 'Escape') { setPinned(undefined); setHovered(undefined) } }}>
    <figcaption className="cx-finance-quarter-caption">
      <span className="cx-finance-chart-legend"><span><i />{translate('Current', '本期')}</span>{comparing && <span><i data-previous />{translate('Year ago', '上年同期')}</span>}</span>
    </figcaption>
    <p className="cx-finance-sr">{isEnglish ? `${metric.label} by quarter, ${period}. Bars start at zero and show exact values. Click to pin a quarter, Esc to clear.` : `${period}各季度${metric.label}，柱形图从零基线绘制，具体值列在每根柱上。点击可固定季度读数，Esc 清除。`}</p>
    {values.length ? <div className="cx-finance-bars" style={{ '--cx-finance-baseline': `${baseline}%` } as CSSProperties}>
      {selected && active !== undefined && <ChartReadout className="cx-finance-quarter-reading" atStart={active >= (metric.quarters.length - 1) / 2}
        heading={selected.label} onDismiss={() => { setHovered(undefined); setPinned(undefined) }} fields={[
          { label: translate('Current ', '本期') + metric.label, value: number(selected.value) + ' ' + unit },
          ...(comparing ? [{ label: translate('Year ago', '上年同期'), value: number(selected.previousValue) + ' ' + unit }] : []),
        ]} />}
      {metric.quarters.map((quarter, i) => <button type="button" className="cx-finance-quarter" key={quarter.label} data-comparing={comparing || undefined}
        data-readout-anchor={active === i || undefined} data-muted={active != null && active !== i || undefined} data-active={active === i || undefined} aria-pressed={pinned === i}
        aria-label={`${quarter.label}${isEnglish ? ', ' : '，'}${metric.label} ${number(quarter.value)} ${unit}${comparing ? translate(", year ago {value1} {unit}", "，上年同期 {value1} {unit}", { value1: number(quarter.previousValue), unit }) : ''}`}
        onPointerEnter={event => { if (event.pointerType !== 'touch') setHovered(i) }} onPointerLeave={() => setHovered(undefined)}
        onFocus={() => setHovered(i)} onBlur={() => setHovered(undefined)} onClick={() => setPinned(pinned === i ? undefined : i)}>
        <span className="cx-finance-bar-value">{number(quarter.value)}</span>
        <span className="cx-finance-bar-track">{comparing && <span className="cx-finance-comparison-bar" style={barStyle(quarter.previousValue)} />}<span className="cx-finance-bar" style={barStyle(quarter.value)} /></span>
        <span className="cx-finance-quarter-label">{quarter.label}</span>
      </button>)}
    </div> : <div className="cx-finance-empty">{translate('No quarterly data', '暂无季度数据')}</div>}
  </figure>
}

export function SteadyStockQuote({ name, symbol, currency = 'CNY', asOf, price, previousClose, periods, defaultPeriodId, sample = false,
  colorConvention = 'red-up', watched = false, onWatchChange, stats = [] }: SteadyStockQuoteProps) {
  const translate = useSteadyText()
  const { number, signed } = useQuoteFormat()
  const uid = useId(), [periodId, setPeriodId] = useState(defaultPeriodId ?? periods[0]?.id)
  const period = periods.find(item => item.id === periodId) ?? periods[0]
  const change = finite(price) && finite(previousClose) ? price - previousClose : null
  const style = colorConvention === 'green-up' ? {
    '--cx-finance-up': 'var(--cx-market-teal)', '--cx-finance-down': 'var(--cx-market-red)',
  } as CSSProperties : undefined
  return <article className="cx-finance" style={style} aria-labelledby={`${uid}-title`}>
    <SteadyResourceCard className="cx-finance-card">
      <header className="cx-finance-header" data-readout-controls><span className="cx-finance-leading"><TrendingUp size={18} aria-hidden /></span>
        <div className="cx-finance-identity"><h3 id={`${uid}-title`}>{name}</h3><p>{symbol}</p></div>
        {sample && <SteadyBadge variant="outline">{translate('Sample data', '模拟数据')}</SteadyBadge>}
        {onWatchChange && <SteadyIconButton label={watched ? translate('Remove from watchlist', '移出自选') : translate('Add to watchlist', '加入自选')} aria-pressed={watched} icon={<Star size={16} fill={watched ? 'currentColor' : 'none'} />} onClick={() => onWatchChange(!watched)} />}
      </header>
      <div className="cx-finance-body">
        <div className="cx-finance-quote"><div className="cx-finance-price">{number(price)}<span>{currency}</span></div>
          <div className="cx-finance-change"><span data-direction={change == null || change === 0 ? 'flat' : change > 0 ? 'up' : 'down'}>{change == null ? '—' : signed(change)}</span><Delta value={growth(price, previousClose)} label={translate('vs. previous close', "较昨收")} /></div>
        </div>
        <div className="cx-finance-toolbar" data-readout-controls><SteadySegmented label={translate('Quote period', "行情周期")} options={periods.map(({ id, label }) => ({ value: id, label }))} value={period?.id ?? ''} onChange={setPeriodId} /><span>{asOf}</span></div>
        {period?.points.length ? <PricePlot key={`${symbol}/${period.id}`} points={period.points} currency={currency} /> : <div className="cx-finance-empty">{translate('No price data', '暂无价格数据')}</div>}
      </div>
      {stats.length > 0 && <dl className="cx-finance-stats">{stats.map(stat => <div key={stat.label}><dt>{stat.label}</dt><dd>{stat.value}</dd></div>)}</dl>}
    </SteadyResourceCard>
  </article>
}

export function SteadyFinancialOverview({ company, period, unit, metrics, defaultMetricId, sourceLabel, sample = false }: SteadyFinancialOverviewProps) {
  const translate = useSteadyText()
  const { number } = useQuoteFormat()
  const uid = useId(), [metricId, setMetricId] = useState(defaultMetricId ?? metrics[0]?.id)
  const metric = metrics.find(item => item.id === metricId) ?? metrics[0]
  return <article className="cx-finance" data-chart-color={metric?.color ?? 'blue'} aria-labelledby={`${uid}-title`}>
    <SteadyResourceCard className="cx-finance-card">
      <header className="cx-finance-header" data-readout-controls><span className="cx-finance-leading"><ChartNoAxesColumn size={18} aria-hidden /></span>
        <div className="cx-finance-identity"><h3 id={`${uid}-title`}>{company} {translate(' · Financials', '· 财务概览')}</h3><p>{period}</p></div>
        {sample && <SteadyBadge variant="outline">{translate('Sample data', '模拟数据')}</SteadyBadge>}
      </header>
      {metric ? <div className="cx-finance-body">
        <div className="cx-finance-financial-heading"><div><p className="cx-finance-label">{metric.label}</p><div className="cx-finance-price">{number(metric.value)}<span>{unit}</span></div></div>
          <Delta value={growth(metric.value, metric.previousValue)} label={translate('YoY', "同比")} /></div>
        <div className="cx-finance-toolbar" data-readout-controls><SteadySegmented label={translate('Financial metrics', "财务指标")} options={metrics.map(item => ({ value: item.id, label: item.label }))} value={metric.id} onChange={setMetricId} /><span>{translate('Quarter ·', '单季度 ·')} {unit}</span></div>
        <FinancialQuarterPlot key={metric.id} metric={metric} period={period} unit={unit} />
      </div> : <div className="cx-finance-empty">{translate('No financial data', '暂无财务数据')}</div>}
      {metrics.length > 0 && <div className="cx-finance-metric-tiles" data-readout-controls role="group" aria-label={translate('Key metrics', "指标摘要")}>{metrics.map(item => <button type="button" key={item.id}
        data-chart-color={item.color ?? 'blue'} aria-pressed={metric?.id === item.id} aria-label={translate("Select {label}", "选择{label}", { label: item.label })} onClick={() => setMetricId(item.id)}>
        <span><i aria-hidden />{item.label}</span><strong>{number(item.value)}<small>{unit}</small></strong>
      </button>)}</div>}
      <footer className="cx-finance-footer">{sourceLabel}</footer>
    </SteadyResourceCard>
  </article>
}
