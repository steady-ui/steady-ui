import { investmentLabel } from './investment-labels'
import { useSteadyText } from '../tokens/locale'
import { Autocomplete, type AutocompleteOption } from '../primitives/combobox'
import { useState, useSyncExternalStore, type ReactNode } from 'react'
import { Drawer } from '../primitives/drawer'
import { Tabs } from '../primitives/tabs'
import { SteadyButton } from '../primitives/button'
import { SeriesChart } from '../charts/finance-series'
import { finite } from '../charts/finance-chart'
import {
  Change,
  DataTable,
  InvestmentDetails,
  InvestmentCard,
  Switcher,
  isoDay,
  valueText,
} from './investment-ui'

import { accountDays, type SteadyAccountSeries, type SteadyAccountSnapshot } from './investment-account'
export { accountDays } from './investment-account'
export type {
  SteadyPosition,
  SteadyExecution,
  SteadyAccountSeries,
  SteadyAccountSnapshot,
} from './investment-account'
export { SteadyPortfolioCalendar } from './investment-calendar'

const overviewPeriods = ['全部', '上周', '上月', '本年', '去年'] as const
function accountRange(day: string, period: (typeof overviewPeriods)[number]) {
  if (!day || period === '全部') return { start: '', end: day }
  const date = new Date(day + 'T00:00:00Z'),
    year = date.getUTCFullYear(),
    month = date.getUTCMonth()
  if (period === '本年') return { start: year + '-01-01', end: day }
  if (period === '去年') return { start: year - 1 + '-01-01', end: year - 1 + '-12-31' }
  if (period === '上月')
    return {
      start: isoDay(new Date(Date.UTC(year, month - 1, 1))),
      end: isoDay(new Date(Date.UTC(year, month, 0))),
    }
  const monday = date.getTime() - ((date.getUTCDay() + 6) % 7) * 86400000
  return { start: isoDay(new Date(monday - 7 * 86400000)), end: isoDay(new Date(monday - 86400000)) }
}
type AccountProps = {
  account: SteadyAccountSeries
  day?: string
  hideAmounts?: boolean
  onDayChange?: (day: string) => void
}
export function SteadyAccountOverview({ account, day, onDayChange, hideAmounts = false }: AccountProps) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const [historyOpen, setHistoryOpen] = useState(false)
  const [preferredMode, setMode] = useState<'资产变化' | '收益对比'>('收益对比')
  const [period, setPeriod] = useState<(typeof overviewPeriods)[number]>('全部')
  const all = accountDays(account.snapshots),
    end = day ?? all.at(-1)?.day ?? ''
  const range = accountRange(end, period)
  const visible = all.filter((d) => d.day >= range.start && d.day <= range.end)
  const opening = all.filter((d) => d.day < range.start).at(-1)
  const days = opening && visible.length ? [opening, ...visible] : visible
  const selected = all.filter((d) => d.day <= end).at(-1)
  const selectedGain = selected?.day === end ? selected.gain : null
  const mode = days.length >= 2 ? preferredMode : '资产变化'
  const money = (value: number | null | undefined) =>
    hideAmounts && finite(value) ? '••••' : valueText(value)
  const relative = accountDays(days),
    last = relative.at(-1)
  const measured = days.slice(1)
  const profit =
    measured.length && measured.every((d) => finite(d.gain))
      ? measured.reduce((n, d) => n + Math.round(d.gain! * 100), 0) / 100
      : null
  return (
    <InvestmentCard
      className="cx-portfolio-colors"
      title={account.name + translate(' · Overview', ' · 收益总览')}
      actions={<Switcher label={translate('Period', "收益区间")} values={overviewPeriods} value={period} onChange={setPeriod} />}
    >
      <dl className="cx-invest-metrics">
        <div>
          <dt>{translate('Assets ·', '资产 ·')} {account.currency}{selected && selected.day !== end && translate(" · As of {day}", " · 截至 {day}", { day: selected.day })}</dt>
          <dd>{money(selected?.assets)}</dd>
        </div>
        <div>
          <dt>{translate('Daily P&L', '所选日盈亏')}</dt>
          <dd>{hideAmounts ? money(selectedGain) : <Change n={selectedGain} unit="" />}</dd>
        </div>
        <div>
          <dt>{translate('Period P&L', '区间盈亏')}</dt>
          <dd>{hideAmounts ? money(profit) : <Change n={profit} unit="" />}</dd>
        </div>
        <div>
          <dt>{translate('Period return', '区间收益率')}</dt>
          <dd>
            <Change n={last?.returns} />
          </dd>
        </div>
      </dl>
      <SeriesChart
        title={investmentLabel(mode, isEnglish)}
        extraReadings={mode === '收益对比' ? [{ label: translate('Excess', '超额'), unit: translate(' pp', ' 个百分点') }] : undefined}
        headerControl={
          days.length < 2 ? undefined : (
            <Switcher label={translate('Portfolio history', "持仓曲线")} values={['资产变化', '收益对比']} value={mode} onChange={setMode} />
          )
        }
        rows={relative.map((d) => ({
          label: d.day,
          values: mode === '资产变化' ? [d.assets] : [d.returns, d.benchmarkReturn, d.excess],
        }))}
        series={
          mode === '资产变化'
            ? [
                {
                  label: translate('Total assets', '总资产'),
                  unit: account.currency,
                  masked: hideAmounts,
                  color: 'var(--cx-market-blue)',
                  mark: 'area',
                },
              ]
            : [
                { label: translate('My return', '我的收益'), unit: '%', color: 'var(--cx-market-blue)' },
                { label: translate('Benchmark', '基准'), unit: '%', color: 'var(--cx-secondary)', dashed: true },
              ]
        }
      />
      <details onToggle={(e) => setHistoryOpen(e.currentTarget.open)}>
        <summary>{translate('Snapshots', '历史快照')}</summary>
        {historyOpen && (
          <DataTable
            label={translate('Historical assets and cash flows', "历史资产与资金流")}
            headers={[translate('Date', '日期'), translate('Assets', '资产'), translate('Net deposits', '净转入'), translate('Period P&L', '期间盈亏'), translate('Cumulative return', '累计收益率'), translate('Benchmark return', '基准收益率')]}
            rows={[...all].reverse().map((d) => ({
              key: d.day,
              cells: [
                onDayChange ? <button onClick={() => onDayChange(d.day)}>{d.day}</button> : d.day,
                money(d.assets),
                money(d.netFlow),
                hideAmounts ? money(d.gain) : <Change n={d.gain} unit="" />,
                <Change n={d.returns} />,
                <Change n={d.benchmarkReturn} />,
              ],
            }))}
          />
        )}
      </details>
    </InvestmentCard>
  )
}
const ledgerTabs = ['持仓', '个股盈亏', '成交'] as const
type LedgerTab = (typeof ledgerTabs)[number]

const narrowLedger = '(max-width: 800px)'
function watchLedgerWidth(update: () => void) {
  const media = window.matchMedia(narrowLedger)
  media.addEventListener('change', update)
  return () => media.removeEventListener('change', update)
}
const isNarrow = () => window.matchMedia(narrowLedger).matches
const serverNarrow = () => false

function LedgerFilters({ accounts, account, onAccountChange, query, onQueryChange, securities }: {
  accounts: readonly string[]
  account: string
  onAccountChange: (value: string) => void
  query: string
  onQueryChange: (value: string) => void
  securities: readonly AutocompleteOption[]
}) {
  const translate = useSteadyText()
  const narrow = useSyncExternalStore(watchLedgerWidth, isNarrow, serverNarrow)
  const fields = <div className="cx-ledger-filters">
    <label><span>{translate('Account', '账户')}</span>
      <select aria-label={translate('Ledger account', "账本账户")} value={account} onChange={e => onAccountChange(e.target.value)}>
        <option value="">{translate('All accounts', '全部账户')}</option>
        {accounts.map(a => <option key={a}>{a}</option>)}
      </select>
    </label>
    <Autocomplete label={translate('Filter instruments', "筛选标的")} hideLabel={!narrow} placeholder={translate('Name or ticker', "名称或代码")}
      options={securities} value={query} onChange={onQueryChange} />
  </div>
  if (!narrow) return fields
  const count = Number(Boolean(account)) + Number(Boolean(query.trim()))
  return <Drawer title={translate('Filter', "筛选")} trigger={<SteadyButton type="button" size="toolbar">{translate('Filter', '筛选')}{count ? ` (${count})` : ''}</SteadyButton>}>
    {fields}
  </Drawer>
}

export function SteadyPortfolioLedger({
  snapshot,
  currency = 'CNY',
  dateControl,
  history,
  pageSnapshots,
  hideAmounts = false,
  tab: controlledTab,
  onTabChange,
}: {
  pageSnapshots?: readonly SteadyAccountSnapshot[]
  history?: readonly SteadyAccountSnapshot[]
  hideAmounts?: boolean
  tab?: LedgerTab
  onTabChange?: (tab: LedgerTab) => void
  dateControl?: ReactNode
  snapshot?: SteadyAccountSnapshot
  currency?: string
}) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const [localTab, setLocalTab] = useState<LedgerTab>('持仓'),
    [query, setQuery] = useState(''),
    [account, setAccount] = useState('')
  const tab = controlledTab ?? localTab
  function setTab(next: LedgerTab) {
    setLocalTab(next)
    onTabChange?.(next)
  }
  const money = (n: number | null | undefined) => (hideAmounts && finite(n) ? '••••' : valueText(n))
  const page = pageSnapshots ?? (snapshot ? [snapshot] : [])
  const trades = (history ?? page)
    .filter((s) => pageSnapshots || (snapshot && s.day <= snapshot.day))
    .flatMap((s) =>
      s.trades.map((t) => ({
        ...t,
        day: s.day,
        name: t.name ?? s.positions.find((p) => p.symbol === t.symbol && p.account === t.account)?.name,
      })),
    )
    .sort((a, b) => b.day.localeCompare(a.day) || b.time.localeCompare(a.time) || a.id.localeCompare(b.id))
  const accounts = [...new Set([...page.flatMap((row) => row.positions), ...trades].map((p) => p.account))]
  const current = accounts.includes(account) ? account : '',
    match = (a: string, s: string) =>
      (!current || current === a) && (a + ' ' + s).toLowerCase().includes(query.trim().toLowerCase())
  const allPositions = page.flatMap(row => row.positions.map(position => ({ ...position, snapshot: row })))
  const positions = allPositions.filter(p => match(p.account, p.symbol + ' ' + p.name))
  const securities = (tab === '成交' ? trades : allPositions.filter(p => tab !== '持仓' || !p.closed))
    .filter(item => !current || item.account === current)
    .map(({ name, symbol }) => ({ value: symbol, label: name ? name + ' · ' + symbol : symbol }))
  const filteredTrades = trades.filter((t) => match(t.account, t.symbol + ' ' + (t.name ?? '')))
  function renderPanel(panel: LedgerTab) {
    return panel === '成交' ? (
      <>
        <p>
          {translate('As of ', '截至')} {snapshot?.day ?? '—'} · {filteredTrades.length} {translate(' trades', '笔')}
        </p>
        <DataTable
          label={translate('Trade history', "逐笔成交")}
          headers={[translate('Instrument', '标的'), translate('Time', '时间'), translate('Account', '账户'), translate('Side', '方向'), translate('Quantity', '数量'), translate('Price', '成交价'), translate('Amount', '金额'), translate('Fees', '费用'), translate('Currency', '币种')]}
          rows={filteredTrades.map((t) => ({
            key: t.day + t.account + t.id,
            group: pageSnapshots ? t.day : !current && accounts.length > 1 ? t.account : undefined,
            cells: [
              [t.name, t.symbol].filter(Boolean).join(' · '),
              t.time.includes(t.day) ? t.time : t.day + ' ' + t.time,
              t.account,
              investmentLabel(t.side, isEnglish),
              t.quantity,
              money(t.price),
              money(t.amount),
              money(t.fee),
              t.currency,
            ],
          }))}
        />
      </>
    ) : (
      <DataTable
        label={panel === '持仓' ? translate('Snapshot holdings', '快照持仓') : translate('P&L by stock', '逐股盈亏')}
        headers={
          panel === '持仓'
            ? [translate('Instrument', '标的'), translate('Account', '账户'), translate('Quantity', '数量'), translate('Market value', '市值'), translate('Weight', '占比'), translate('Currency', '币种'), translate('Last price', '现价'), translate('Daily change', '日涨跌'), translate('Quote date', '行情日期')]
            : [translate('Instrument', '标的'), translate('Account', '账户'), translate('P&L', '盈亏'), translate('Currency', '币种'), translate('Status', '状态'), translate('Accounting', '核算')]
        }
        rows={positions
          .filter((p) => panel !== '持仓' || !p.closed)
          .sort((a, b) =>
            panel === '个股盈亏'
              ? (finite(b.gain) ? Math.abs(b.gain) : -1) - (finite(a.gain) ? Math.abs(a.gain) : -1)
              : 0,
          )
          .map((p) => ({
            key: p.snapshot.day + p.account + '/' + p.symbol,
            group: pageSnapshots ? p.snapshot.day : !current && accounts.length > 1 ? p.account : undefined,
            cells:
              panel === '持仓'
                ? [
                    p.name + ' · ' + p.symbol,
                    p.account,
                    valueText(p.quantity),
                    money(p.value),
                    valueText(
                      finite(p.value) &&
                        finite(p.snapshot.assets) &&
                        p.snapshot.assets > 0 &&
                        (p.currency ?? currency) === currency
                        ? (100 * p.value) / p.snapshot.assets
                        : null,
                      '%',
                    ),
                    p.currency ?? currency,
                    p.quote?.url && /^https?:\/\//i.test(p.quote.url) ? (
                      <a href={p.quote.url} target="_blank" rel="noreferrer" title={p.quote.asOf}>
                        {money(p.quote.price)} {p.quote.currency}
                      </a>
                    ) : (
                      money(p.quote?.price)
                    ),
                    <Change n={p.quote?.changePct} />,
                    p.quote?.asOf ?? p.asOf ?? '—',
                  ]
                : [
                    p.name + ' · ' + p.symbol,
                    p.account,
                    hideAmounts ? money(p.gain) : <Change n={p.gain} unit="" />,
                    p.currency ?? currency,
                    p.closed
                      ? translate('Closed', '已清仓')
                      : p.asOf && p.asOf < p.snapshot.day
                        ? translate('Pending update', '待更新')
                        : panel === '个股盈亏' && p.gain === null
                          ? translate('Incomplete', '待补充')
                          : translate('Held', '持有'),
                    <InvestmentDetails label={translate('Return details', "收益详情")} title={p.name + translate('Return details', '收益详情')}>
                      <p>
                        {translate('Opening', '期初')} {money(p.openingValue)} {translate(' · Net deposits', '· 净转入')} {money(p.netFlow)} {translate(' · Closing', '· 期末')} {money(p.value)}
                      </p>
                    </InvestmentDetails>,
                  ],
          }))}
      />
    )
  }
  return (
    <InvestmentCard className="cx-portfolio-colors cx-ledger" title={translate('Holdings and trades', "持仓与成交账本")}
      actions={dateControl ?? <time>{snapshot?.day ?? '—'}</time>}>
      <Tabs label={translate('Ledger view', "账本内容")} value={tab} onChange={setTab}
        items={ledgerTabs.map(value => ({ value, label: investmentLabel(value, isEnglish), content: () => renderPanel(value) }))}
        actions={<LedgerFilters accounts={accounts} account={current} onAccountChange={setAccount}
          query={query} onQueryChange={setQuery} securities={securities} />} />
    </InvestmentCard>
  )
}
