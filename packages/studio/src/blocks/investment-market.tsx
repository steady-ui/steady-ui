import { useSteadyText } from '../tokens/locale'
import { useState } from 'react'
import { SeriesChart } from '../charts/finance-series'
import { LinkedCharts, finite, valid } from '../charts/finance-chart'
import { Change, DataTable, InvestmentCard, isoDay, periodReturn } from './investment-ui'

/** Observations use exchange-local ISO trading dates. A missing close stays unavailable. */
export type SteadyMarketPool = {
  id: string
  name: string
  kind: 'index' | 'pool'
  source?: string
  publishedOn?: string
  closes: Readonly<Record<string, number | null>>
  counts?: Readonly<Record<string, number | null>>
}
export type SteadyMarketBoardData = {
  sessions: readonly string[]
  pools: readonly SteadyMarketPool[]
  initialPoolIds?: readonly string[]
  benchmarkId: string
}
export type SteadyMarketRange = { start: string; end: string }
type PoolView = { data: SteadyMarketBoardData; range?: SteadyMarketRange; scope?: 'all' | 'index' | 'pool' }
export const marketPeriods = [
  '日涨跌',
  '近5日',
  '近1月',
  '近3月',
  '近半年',
  '今年以来',
  '近1年',
  '近3年',
  '近5年',
  '全部',
] as const
export function marketRange(sessions: readonly string[], period: string): SteadyMarketRange {
  const days = [...new Set(sessions)].sort(),
    end = days.at(-1) ?? ''
  if (!end) return { start: '', end }
  if (period === '日涨跌' || period === '近5日')
    return { start: days[days.length - (period === '近5日' ? 6 : 2)] ?? '', end }
  if (period === '全部') return { start: days[0], end }
  const months: Record<string, number> = { 近1月: 1, 近3月: 3, 近半年: 6, 近1年: 12, 近3年: 36, 近5年: 60 }
  const date = new Date(end + 'T00:00:00Z'),
    day = date.getUTCDate()
  if (period === '今年以来') date.setUTCMonth(0, 0)
  else {
    date.setUTCDate(1)
    date.setUTCMonth(date.getUTCMonth() - (months[period] ?? 1))
    const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate()
    date.setUTCDate(Math.min(day, last))
  }
  const target = isoDay(date)
  return { start: days.filter((d) => d <= target).at(-1) ?? '', end }
}
function poolInterval({ data, range, scope }: PoolView) {
  const days = [...new Set(data.sessions)]
    .sort()
    .filter((d) => !range || (d >= range.start && d <= range.end))
  const benchmark = data.pools.find((p) => p.id === data.benchmarkId)
  const pools = data.pools.filter(
    (p) => !scope || scope === 'all' || p.kind === scope || p.id === data.benchmarkId,
  )
  return { days, pools, benchmark }
}
export function SteadyPoolRanking(props: PoolView & { onSelect?: (id: string) => void; selectedId?: string }) {
  const translate = useSteadyText()
  const [descending, setDescending] = useState(true)
  const { days, pools, benchmark } = poolInterval(props)
  const first = days[0],
    last = days.at(-1)
  const change = (p?: SteadyMarketPool) =>
    p && last && first !== last ? periodReturn(p.closes[first], p.closes[last]) : null
  const base = change(benchmark)
  const maximum = pools.reduce((max, pool) => Math.max(max, Math.abs(change(pool) ?? 0)), 0.01)
  const rows = pools
    .map((pool) => ({ pool, value: change(pool) }))
    .sort((a, b) =>
      a.value === null
        ? Number(b.value !== null)
        : b.value === null
          ? -1
          : descending
            ? b.value - a.value
            : a.value - b.value,
    )
  return (
    <InvestmentCard title={translate('Stock pool performance', "股票池区间涨跌榜")} className="cx-portfolio-colors">
      <div className="cx-invest-tools">
        <time>
          {first ?? '—'} {translate(' to ', '至')} {last ?? '—'}
        </time>
        {benchmark && (
          <span>
            {benchmark.name} <Change n={base} />
          </span>
        )}
        <span>
          {rows.filter((r) => (r.value ?? 0) > 0).length} {translate('up ·', '上涨 ·')}{' '}
          {rows.filter((r) => (r.value ?? 0) < 0).length} {translate('down', '下跌')}
        </span>
      </div>
      <DataTable
        label={translate('Indices and stock pools', "指数与股票池")}
        headers={[translate('Index / Pool', '指数 / 股票池'), translate('Change', '涨跌幅'), translate('vs. benchmark (pp)', '较基准（百分点）'), translate('Source', '来源')]}
        sort={{ column: 1, descending, toggle: () => setDescending(!descending) }}
        rows={rows.map(({ pool, value }) => ({
          key: pool.id,
          cells: [
            props.onSelect ? (
              <button
                type="button"
                aria-current={props.selectedId === pool.id}
                onClick={() => props.onSelect?.(pool.id)}
              >
                {pool.name}
              </button>
            ) : (
              pool.name
            ),
            <span className="cx-invest-pool-move">
              {value !== null && (
                <span className="cx-invest-pool-meter" aria-hidden="true">
                  <i data-move={Math.sign(value)} style={{ width: (Math.abs(value) / maximum) * 50 + '%' }} />
                </span>
              )}
              <Change n={value} />
            </span>,
            <Change n={pool !== benchmark && finite(value) && finite(base) ? value - base : null} unit="" />,
            [
              pool.id === benchmark?.id ? translate('Benchmark', '基准') : '',
              pool.source,
              value === null && last && !finite(pool.closes[last])
                ? translate('Missing closing quote', '末日缺行情')
                : value === null && first && !finite(pool.closes[first])
                  ? translate('Missing opening quote', '起点缺行情')
                  : '',
              pool.publishedOn && first < pool.publishedOn ? translate('Includes pre-launch history', '含发布前回溯') : '',
            ]
              .filter(Boolean)
              .join(' · ') || '—',
          ],
        }))}
      />
    </InvestmentCard>
  )
}
const hues = [
  'var(--cx-market-blue)',
  'var(--cx-market-teal)',
  'var(--cx-market-orange)',
  'var(--cx-market-purple)',
  'var(--cx-secondary)',
]
export function SteadyPoolTrend(props: PoolView & { focusId?: string }) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const { days, pools, benchmark } = poolInterval(props)
  const [overrides, setOverrides] = useState<Record<string, boolean>>({})
  const defaults = props.data.initialPoolIds
  const shown = (p: SteadyMarketPool) =>
    p === benchmark ||
    (overrides[p.id] ?? (defaults ? defaults.includes(p.id) || p.id === props.focusId : true))
  const [day, select] = useState<string | null>(null)
  const [returnsTable, setReturnsTable] = useState(false)
  const [countTable, setCountTable] = useState(false)
  const last = days.at(-1)
  const available = (p: SteadyMarketPool) =>
    !!last && days.length >= 2 && periodReturn(p.closes[days[0]], p.closes[last]) !== null
  const visible = pools.filter((p) => available(p) && shown(p))
  const hasBenchmark = !!benchmark && available(benchmark)
  const countPool = props.focusId ? pools.find((p) => p.id === props.focusId) : visible.find((p) => p.counts)
  const counts = countPool?.counts
  const seriesColor = (pool: SteadyMarketPool) => hues[props.data.pools.indexOf(pool) % hues.length]
  const countColumn = { label: translate('Constituents', '入池股数'), unit: (isEnglish ? '' : '只'), color: hues[0], mark: 'line' as const, strokeWidth: 1.5 }
  return (
    <InvestmentCard title={translate('Pool performance', "股票池走势对比")}>
      <div className="cx-invest-checks" role="group" aria-label={translate('Compare series', "对比序列")}>
        {pools.map((p) => (
          <label key={p.id} data-checked={visible.includes(p) || undefined} style={{ '--cx-series-color': seriesColor(p) } as React.CSSProperties}>
            <input
              type="checkbox"
              checked={visible.includes(p)}
              style={{ accentColor: seriesColor(p) }}
              disabled={p === benchmark || !available(p)}
              onChange={() => setOverrides({ ...overrides, [p.id]: !shown(p) })}
            />
            {p.name}
          </label>
        ))}
      </div>
      {pools.some((p) => !available(p)) && <small>{translate('Select pools with quotes at both ends of the period.', '区间两端均有行情的股票池可以勾选。')}</small>}
      {hasBenchmark ? (
        <LinkedCharts value={{ day, select, clearOnLeave: true }}>
          <SeriesChart
            title={translate('Cumulative return', "区间累计收益")}
            showSeriesKey={false}
            height={238}
            showTimeAxis={!counts || countTable}
            tableOpen={returnsTable}
            onTableChange={setReturnsTable}
            extraReadings={counts ? [countColumn] : undefined}
            rows={days.map((d) => ({
              day: d,
              label: d,
              values: [...visible.map((p) => periodReturn(p.closes[days[0]], p.closes[d])), ...(counts ? [valid(counts[d])] : [])],
            }))}
            series={visible.map((p) => ({
              label: p.name,
              color: seriesColor(p),
              unit: '%',
              dashed: p === benchmark,
            }))}
          />
          {countPool && counts && (
            <SeriesChart
              title={countPool.name + translate(' · Constituents', ' · 入池股数')}
              height={72}
              showReadout={returnsTable}
              tableOpen={countTable}
              onTableChange={setCountTable}
              includeZero
              rows={days.map((d) => ({ day: d, label: d, values: [valid(counts[d])] }))}
              series={[countColumn]}
            />
          )}
        </LinkedCharts>
      ) : (
        <p role="status">{translate('The benchmark is missing opening or closing quotes for this period.', '所选区间缺少基准的起止日行情。')}</p>
      )}
    </InvestmentCard>
  )
}
