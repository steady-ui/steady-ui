import { useSteadyText } from '../tokens/locale'
import { memo, useMemo, useState, useRef } from 'react'
import { DatePickerInput, type DateRange } from '../primitives/date-picker-input'
import { LinkedCharts, finite } from '../charts/finance-chart'
import { SteadyEquityCurve, SteadyDrawdown } from '../charts/finance-research'
import { SeriesChart } from '../charts/finance-series'
import { SteadyPortfolioLedger, type SteadyAccountSnapshot } from './investment-portfolio'
import { Change, DataTable, InvestmentGroup, InvestmentCard, Switcher, periodReturn } from './investment-ui'

export type SteadyReportDay = {
  day: string
  nav: number | null
  benchmark: number | null
  marketIndex?: number | null
  exposure: number | null
  snapshot?: SteadyAccountSnapshot
}
const ReportPanes = memo(function ReportPanes({ rows }: { rows: readonly SteadyReportDay[] }) {
  const translate = useSteadyText()
  const [relative, setRelative] = useState(false)
  return (
    <>
      <details>
        <summary>{translate('Comparison and benchmark', '比较口径与基准')}</summary>
        <label>
          <input type="checkbox" checked={relative} onChange={(e) => setRelative(e.target.checked)} />
          {translate('Show relative return', '显示相对基准收益')}
        </label>
      </details>
      <SteadyEquityCurve
        comparison={relative}
        marketIndex={rows.some((r) => finite(r.marketIndex))}
        data={rows.map((r) => ({
          label: r.day,
          strategy: r.nav,
          benchmark: r.benchmark,
          marketIndex: r.marketIndex,
        }))}
      />
      <SteadyDrawdown data={rows.map((r) => ({ label: r.day, value: r.nav, benchmark: r.benchmark }))} />
      <SeriesChart
        title={translate('Actual exposure', "实际仓位")}
        rows={rows.map((r) => ({ day: r.day, label: r.day, values: [r.exposure] }))}
        series={[{ label: translate('Exposure', '仓位'), unit: '%', color: 'var(--cx-market-blue)', mark: 'area' }]}
      />
    </>
  )
})
export function SteadyStrategyReport({
  days,
  currency = 'CNY',
}: {
  days: readonly SteadyReportDay[]
  currency?: string
}) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const rows = useMemo(() => [...days].sort((a, b) => a.day.localeCompare(b.day)), [days])
  const [activeDay, selectDay] = useState<string | null>(null),
    [period, setPeriod] = useState<'日' | '周' | '月' | '季' | '年'>('月')
  const [range, setRange] = useState<DateRange | null>(null)
  const plotted = useMemo(
    () => (range ? rows.filter((r) => r.day >= range[0] && r.day <= range[1]) : rows),
    [rows, range],
  )
  function changeRange(next: DateRange | null) {
    setRange(next)
    selectDay(null)
  }
  const ledgerRef = useRef<HTMLDivElement>(null)
  const [tab, setTab] = useState<'持仓' | '个股盈亏' | '成交'>('持仓')
  function openLedger(day: string) {
    const date = rows[0]?.day === day && !rows[0].snapshot && plotted.length > 1 ? plotted[1].day : day
    selectDay(date)
    setTab('持仓')
    ledgerRef.current?.scrollIntoView({ block: 'nearest' })
    ledgerRef.current?.focus({ preventScroll: true })
  }
  const selected = plotted.find((r) => r.day === activeDay) ?? plotted.at(-1)
  const [perPage, setPerPage] = useState(2)
  const eligible = plotted.filter((r) => (r !== rows[0] || r.snapshot) && (tab !== '成交' || r.snapshot?.trades.length)).reverse()
  const requested = selected?.day ?? ''
  const first = eligible.findIndex((r) => r.day <= requested)
  const page = first < 0 ? [] : eligible.slice(first, first + perPage)
  const periods = useMemo(() => {
    const groups = new Map<string, typeof rows>()
    for (const row of plotted) {
      if (row === rows[0]) continue
      const monday = new Date(row.day + 'T00:00:00Z')
      monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7))
      const key =
        period === '日'
          ? row.day
          : period === '周'
            ? monday.toISOString().slice(0, 10)
            : period === '月'
              ? row.day.slice(0, 7)
              : period === '年'
                ? row.day.slice(0, 4)
                : row.day.slice(0, 4) + ' Q' + Math.ceil(Number(row.day.slice(5, 7)) / 3)
      const group = groups.get(key) ?? []
      group.push(row)
      groups.set(key, group)
    }
    // The first included period earns its first day's return from the preceding close.
    const firstIndex = rows.indexOf(plotted[0])
    let previous = rows[Math.max(0, firstIndex - 1)]
    return [...groups].map(([key, group]) => {
      const start = previous ?? group[0],
        end = group.at(-1)!
      previous = end
      return {
        key,
        day: end.day,
        strategy: group.some((r) => !finite(r.nav)) ? null : periodReturn(start.nav, end.nav),
        benchmark: group.some((r) => !finite(r.benchmark))
          ? null
          : periodReturn(start.benchmark, end.benchmark),
      }
    })
  }, [rows, plotted, period])
  return (
    <InvestmentGroup>
      <InvestmentCard
        title={translate('Returns, drawdown and exposure', "收益、回撤与实际仓位")}
        actions={<DatePickerInput value={range} onChange={changeRange}
          min={rows[0]?.day} max={rows.at(-1)?.day} disabled={!rows.length} />}
      >
        <LinkedCharts
          value={{
            day: selected?.day ?? null,
            select: selectDay,
            open: openLedger,
            range: (from, to) => changeRange([from, to]),
            resetRange: () => changeRange(null),
          }}
        >
          <ReportPanes rows={plotted} />
        </LinkedCharts>
      </InvestmentCard>
      <InvestmentCard
        title={translate('Period return', "区间收益")}
        actions={
          <Switcher
            label={translate('Reporting interval', "报告周期")}
            values={['日', '周', '月', '季', '年']}
            value={period}
            onChange={setPeriod}
          />
        }
      >
        <SeriesChart
          title={isEnglish ? ({ 日:'Daily', 周:'Weekly', 月:'Monthly', 季:'Quarterly', 年:'Annual' }[period] + ' returns') : period + '度收益'}
          rows={periods.map((p) => ({ label: p.key, values: [p.strategy, p.benchmark] }))}
          series={[
            { label: translate('Strategy', '策略'), unit: '%', mark: 'bar', color: 'var(--cx-market-blue)' },
            { label: translate('Benchmark', '基准'), unit: '%', mark: 'bar', color: 'var(--cx-secondary)' },
          ]}
        />
        <DataTable
          label={translate('Period returns', "区间收益报表")}
          headers={[translate('Period', '期间'), translate('Strategy', '策略'), translate('Benchmark', '基准'), translate('Excess (pp)', '超额（百分点）')]}
          rows={periods.map((p) => ({
            key: p.key,
            cells: [
              <button onClick={() => selectDay(p.day)}>{p.key}</button>,
              <Change n={p.strategy} />,
              <Change n={p.benchmark} />,
              <Change
                n={finite(p.strategy) && finite(p.benchmark) ? p.strategy - p.benchmark : null}
                unit=""
              />,
            ],
          }))}
        />
      </InvestmentCard>
      <div ref={ledgerRef} tabIndex={-1} aria-label={translate('Report ledger', "报告账本")}>
        <SteadyPortfolioLedger
          tab={tab}
          onTabChange={setTab}
          snapshot={page[0]?.snapshot}
          pageSnapshots={page.flatMap((r) => (r.snapshot ? [r.snapshot] : []))}
          currency={currency}
          dateControl={
            <div className="cx-invest-tools">
              {translate('Ledger date', '账本日期')}{' '}
              <button
                type="button"
                aria-label={translate('Previous trading day', "上一交易日")}
                disabled={!selected || selected === plotted[0]}
                onClick={() => selectDay(plotted[plotted.indexOf(selected!) - 1].day)}
              >
                ‹
              </button>
              <select
                aria-label={translate('Ledger date', "账本日期")}
                disabled={!plotted.length}
                value={selected?.day ?? ''}
                onChange={(e) => selectDay(e.target.value)}
              >
                {plotted.map((r) => (
                  <option key={r.day}>{r.day}</option>
                ))}
              </select>
              <button
                type="button"
                aria-label={translate('Next trading day', "下一交易日")}
                disabled={!selected || selected === plotted.at(-1)}
                onClick={() => selectDay(plotted[plotted.indexOf(selected!) + 1].day)}
              >
                ›
              </button>
            </div>
          }
        />
        <div className="cx-invest cx-invest-toolbar">
          <div className="cx-invest-tools">
            <label>
              {translate('Dates per page', '每页日期数')}
              <select value={perPage} onChange={(e) => setPerPage(Number(e.target.value))}>
                {[1, 2, 5].map((n) => (
                  <option key={n} value={n}>
                    {n} {translate('Day', '日')}
                  </option>
                ))}
              </select>
            </label>
            <span>
              {page[0]?.day ?? '—'} {translate(' to ', '至')} {page.at(-1)?.day ?? '—'}
            </span>
            <button
              disabled={first <= 0}
              onClick={() => selectDay(eligible[Math.max(0, first - perPage)].day)}
            >
              {translate('Previous group', '上一组')}
            </button>
            <button
              disabled={first < 0 || first + perPage >= eligible.length}
              onClick={() => selectDay(eligible[first + perPage].day)}
            >
              {translate('Next group', '下一组')}
            </button>
          </div>
        </div>
      </div>
    </InvestmentGroup>
  )
}
