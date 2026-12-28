import { investmentLabel } from '../blocks/investment-labels'
import { useSteadyText } from '../tokens/locale'
import { useId, useState, useRef, type ReactNode } from 'react'
import { ArrowLeft, Moon, Sun, Eye, EyeOff, RefreshCw } from 'lucide-react'
import { SteadyTheme, type SteadyThemeMode } from '../tokens/theme'
import { SteadyBadge } from '../primitives/feedback'
import { SteadyIconButton } from '../primitives/forms'
import {
  SteadyPoolRanking,
  SteadyPoolTrend,
  marketPeriods,
  marketRange,
  type SteadyMarketBoardData,
} from '../blocks/investment-market'
import {
  SteadyAccountOverview,
  SteadyPortfolioCalendar,
  SteadyPortfolioLedger,
  type SteadyAccountSeries,
} from '../blocks/investment-portfolio'
import {
  SteadyStrategyList,
  SteadyStrategyConfigEditor,
  SteadyStrategyComparison,
  type SteadyStrategyRecord,
  type SteadyStrategyConfig,
} from '../blocks/investment-strategy'
import { SteadyStrategyReport, type SteadyReportDay } from '../blocks/investment-report'
import { SteadyRebalanceReplay, type SteadyRebalanceRound } from '../blocks/investment-replay'
import { SteadyResearchCanvas, type SteadyResearchRound } from '../blocks/investment-research'
import { investmentSample } from '../blocks/investment-sample'
import { EmbeddedChart, finite } from '../charts/finance-chart'
import { Switcher } from '../blocks/investment-ui'
import { SteadySegmented } from '../primitives/controls'

type LayoutProps = { initialTheme?: SteadyThemeMode; backHref?: string }
type LoadState = { loading?: boolean; error?: string; onRefresh?: () => void }
function Workspace({
  title,
  sample,
  children,
  initialTheme = 'dark',
  backHref,
}: LayoutProps & { title: string; sample: boolean; children: ReactNode }) {
  const translate = useSteadyText()
  const [theme, setTheme] = useState(initialTheme)
  return (
    <SteadyTheme theme={theme} windowType="browser" className="cx-invest-workspace">
      <main id="main" data-steady-switch-region="">
        <header className="cx-invest-head">
          {backHref && (
            <a href={backHref} aria-label={translate('Back to template details', "返回模板详情")}>
              <ArrowLeft size={16} />
            </a>
          )}
          <h1>{title}</h1>
          {sample && <SteadyBadge variant="outline">{translate('Sample data', '模拟数据')}</SteadyBadge>}
          <SteadyIconButton
            label={theme === 'dark' ? translate('Light', '切换浅色') : translate('Dark', '切换深色')}
            icon={theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          />
        </header>
        <EmbeddedChart.Provider value>{children}</EmbeddedChart.Provider>
      </main>
    </SteadyTheme>
  )
}
export function SteadyMarketBoardTemplate({
  data: provided,
  loading,
  error,
  onRefresh,
  ...layout
}: LayoutProps & LoadState & { data?: SteadyMarketBoardData } = {}) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const data = provided ?? investmentSample(isEnglish).sampleBoard
  const [period, setPeriod] = useState('近1月'),
    [custom, setCustom] = useState(() => marketRange(data.sessions, '近1月'))
  const [scope, setScope] = useState<'all' | 'index' | 'pool'>('all'),
    [focus, setFocus] = useState('')
  const [draftRange, setDraftRange] = useState(custom)
  const [editing, setEditing] = useState(false)
  const [rangeError, setRangeError] = useState('')
  const endInput = useRef<HTMLInputElement>(null)
  const range = period === '自定义' ? custom : marketRange(data.sessions, period)
  const sessions = [...new Set(data.sessions)].sort()
  function applyRange(event: React.FormEvent) {
    event.preventDefault()
    const aligned = sessions.filter((day) => day >= draftRange.start && day <= draftRange.end)
    const base = data.pools.find((pool) => pool.id === data.benchmarkId)
    const error =
      draftRange.start >= draftRange.end
        ? translate('End date must follow start date', '结束日期应晚于开始日期')
        : aligned.length < 2
          ? translate('Select at least two trading days', '请选择包含至少两个交易日的区间')
          : !finite(base?.closes[aligned[0]]) || !finite(base?.closes[aligned.at(-1)!])
            ? translate('Missing benchmark quotes at the start or end of this period', '所选区间缺少基准的起止日行情')
            : ''
    setRangeError(error)
    if (error) {
      endInput.current?.focus()
      return
    }
    setCustom(draftRange)
    setPeriod('自定义')
  }
  const validRange =
    range.start &&
    range.end &&
    range.start < range.end &&
    new Set(data.sessions.filter((day) => day >= range.start && day <= range.end)).size >= 2
  const candidates = data.pools.filter(
    (p) => scope === 'all' || p.kind === scope || p.id === data.benchmarkId,
  )
  const selected = candidates.find((p) => p.id === focus) ?? candidates.find((p) => p.counts) ?? candidates[0]
  return (
    <Workspace title={translate('Market overview', "市场看板")} sample={provided === undefined} {...layout}>
      <div className="cx-invest cx-invest-toolbar">
        <div className="cx-invest-tools">
          <SteadySegmented
            label={translate('Universe', "标的范围")}
            variant="text"
            value={scope}
            onChange={setScope}
            options={[
              { value: 'all', label: translate('All', '全部') },
              { value: 'index', label: translate('Official indices', '官方指数') },
              { value: 'pool', label: translate('Research pools', '研究股票池') },
            ]}
          />
          <div className="cx-invest-periods">
            <SteadySegmented
              label={translate('Period', "时间区间")}
              variant="text"
              value={period}
              onChange={(next) => {
                setPeriod(next)
                setEditing(false)
                setRangeError('')
              }}
              options={marketPeriods.map((value) => ({ value, label: investmentLabel(value, isEnglish) }))}
            />
            <button
              aria-expanded={editing}
              aria-pressed={period === '自定义'}
              onClick={() => {
                setEditing(!editing)
                if (!editing) setDraftRange(range)
                setRangeError('')
              }}
              disabled={sessions.length < 2}
            >
              {translate('Custom', '自定义')}
            </button>
          </div>
          {editing && (
            <form
              className="cx-invest-date-range"
              onSubmit={applyRange}
              onInput={() => setRangeError('')}
              aria-label={translate('Custom performance period', "自定义涨跌幅区间")}
            >
              <label>
                {translate('Start date', '开始日期')}
                <input
                  type="date"
                  required
                  min={sessions[0]}
                  max={sessions.at(-1)}
                  value={draftRange.start}
                  onChange={(e) => setDraftRange({ ...draftRange, start: e.target.value })}
                />
              </label>
              <label>
                {translate('End date', '结束日期')}
                <input
                  type="date"
                  ref={endInput}
                  required
                  aria-invalid={!!rangeError}
                  min={sessions[0]}
                  max={sessions.at(-1)}
                  value={draftRange.end}
                  onChange={(e) => setDraftRange({ ...draftRange, end: e.target.value })}
                />
              </label>
              <button type="submit">{translate('Apply', '应用')}</button>
              {rangeError && <span role="alert">{rangeError}</span>}
            </form>
          )}
        </div>
      </div>
      {error ? (
        <p role="alert">
          {error}{' '}
          {onRefresh && (
            <button disabled={loading} onClick={onRefresh}>
              {translate('Retry', '重试')}
            </button>
          )}
        </p>
      ) : loading && !data.sessions.length ? (
        <p role="status">{translate('Loading quotes…', '正在读取行情…')}</p>
      ) : !validRange ? (
        <p role="status">
          {period === '自定义' ? translate('Select at least two trading days', '请选择包含至少两个交易日的区间') : translate('Insufficient history', '当前历史不足以计算') + ' ' + investmentLabel(period, isEnglish)}
        </p>
      ) : (
        <div className="cx-invest-layout">
          <SteadyPoolRanking
            data={data}
            range={range}
            scope={scope}
            selectedId={selected?.id}
            onSelect={setFocus}
          />
          <SteadyPoolTrend data={data} range={range} scope={scope} focusId={selected?.id} />
        </div>
      )}
    </Workspace>
  )
}
export function SteadyPortfolioTemplate({
  accounts: provided,
  loading,
  error,
  onRefresh,
  ...layout
}: LayoutProps & LoadState & { accounts?: readonly SteadyAccountSeries[] } = {}) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const accounts = provided ?? investmentSample(isEnglish).sampleAccounts
  const [id, setId] = useState(''),
    [date, setDate] = useState('')
  const [hidden, setHidden] = useState(() => {
    try {
      return (localStorage.getItem('steady-ui.portfolio.hide-amounts') ?? localStorage.getItem('codex-ui.portfolio.hide-amounts')) === 'true'
    } catch {
      return false
    }
  })
  const ledger = useRef<HTMLDivElement>(null)
  const [ledgerTab, setLedgerTab] = useState<'持仓' | '个股盈亏' | '成交'>('持仓')
  function inspectDay(day: string) {
    setDate(day)
    setLedgerTab('个股盈亏')
    requestAnimationFrame(() => ledger.current?.scrollIntoView({ block: 'nearest' }))
  }
  const account = accounts.find((a) => a.id === id) ?? accounts[0]
  const days = account ? [...account.snapshots].sort((a, b) => a.day.localeCompare(b.day)) : []
  const current = days.find((d) => d.day === date) ?? days.filter((d) => d.day <= date).at(-1) ?? days.at(-1)
  return (
    <Workspace title={translate('Personal portfolio', "个人投资与持仓")} sample={provided === undefined} {...layout}>
      {error && (
        <p role="alert">
          {error}{' '}
          {onRefresh && (
            <button disabled={loading} onClick={onRefresh}>
              {translate('Reload', '重新载入')}
            </button>
          )}
        </p>
      )}
      {account ? (
        <>
          <div className="cx-invest cx-invest-toolbar">
            <div className="cx-invest-tools">
              <label>
                {translate('Portfolio view', '持仓视图')}
                <select value={account.id} onChange={(e) => setId(e.target.value)}>
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {investmentLabel(a.kind, isEnglish)} · {a.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {translate('Snapshot date', '快照日期')}
                <select value={current?.day ?? ''} onChange={(e) => setDate(e.target.value)}>
                  {[...days].reverse().map((d) => (
                    <option key={d.day}>{d.day}</option>
                  ))}
                </select>
              </label>
              {onRefresh && (
                <SteadyIconButton
                  label={translate('Refresh holdings', "刷新持仓")}
                  icon={<RefreshCw size={16} />}
                  disabled={loading}
                  onClick={onRefresh}
                />
              )}
              {current && current !== days.at(-1) && <button onClick={() => setDate('')}>{translate('Latest', '回到最新')}</button>}
              <SteadyIconButton
                label={hidden ? translate('Show amounts', '显示金额') : translate('Hide amounts', '隐藏金额')}
                aria-pressed={hidden}
                icon={hidden ? <EyeOff size={16} /> : <Eye size={16} />}
                onClick={() => {
                  setHidden(!hidden)
                  try {
                    localStorage.setItem('steady-ui.portfolio.hide-amounts', String(!hidden))
                  } catch {
                    /* Session-only when storage is unavailable. */
                  }
                }}
              />
            </div>
          </div>
          <div className="cx-invest-layout cx-portfolio-layout">
            <SteadyPortfolioCalendar
              key={account.id}
              account={account}
              day={current?.day}
              onDayChange={inspectDay}
              hideAmounts={hidden}
            />
            <div className="cx-invest-stack">
              <SteadyAccountOverview
                hideAmounts={hidden}
                account={account}
                day={current?.day}
                onDayChange={setDate}
              />
              <div ref={ledger}>
                <SteadyPortfolioLedger
                  key={account.id}
                  tab={ledgerTab}
                  onTabChange={setLedgerTab}
                  history={account.snapshots}
                  hideAmounts={hidden}
                  snapshot={current}
                  currency={account.currency}
                />
              </div>
            </div>
          </div>
        </>
      ) : (
        <p role="status">{loading ? translate('Loading positions…', '正在读取持仓…') : translate('No accounts', '暂无账户')}</p>
      )}
    </Workspace>
  )
}
export type SteadyResearchWorkspaceData = {
  strategies: readonly SteadyStrategyRecord[]
  experiments: Readonly<
    Record<string, { report: readonly SteadyReportDay[]; rounds: readonly SteadyRebalanceRound[] }>
  >
  research: readonly SteadyResearchRound[]
}
function sampleResearchWorkspace(isEnglish: boolean): SteadyResearchWorkspaceData {
  const { sampleStrategies, sampleExperiments, sampleResearch } = investmentSample(isEnglish)
  return { strategies: sampleStrategies, experiments: sampleExperiments, research: sampleResearch }
}
export function SteadyQuantResearchTemplate({
  data: provided,
  onDraft,
  onRun,
  onCompare,
  onRunCosts,
  ...layout
}: LayoutProps & {
  data?: SteadyResearchWorkspaceData
  onRun?: (config: SteadyStrategyConfig) => void | Promise<void>
  onCompare?: (config: SteadyStrategyConfig) => void | Promise<void>
  onRunCosts?: (ids: readonly string[]) => void | Promise<void>
  onDraft?: (record: SteadyStrategyRecord) => void
} = {}) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const data = provided ?? sampleResearchWorkspace(isEnglish)
  const [drafts, setDrafts] = useState<SteadyStrategyRecord[]>([]),
    [selected, setSelected] = useState(''),
    uid = useId()
  const list = [...drafts, ...data.strategies.filter((s) => !drafts.some((d) => d.id === s.id))]
  const record = list.find((r) => r.id === selected) ?? list[0],
    exp = record ? data.experiments[record.id] : undefined
  const [tab, setTab] = useState<'报告' | '回放' | '参数' | '策略比较' | '研究轮次'>('回放')
  function save(config: SteadyStrategyConfig) {
    let revision = drafts.length + 1
    while (list.some((item) => item.id === uid + '-draft-' + revision)) revision++
    const id = record?.status === '草稿' ? record.id : uid + '-draft-' + revision
    const next: SteadyStrategyRecord = { id, status: '草稿', config }
    setDrafts((all) => [next, ...all.filter((s) => s.id !== id)])
    setSelected(id)
    onDraft?.(next)
  }
  return (
    <Workspace title={translate('Research workspace', "量化研究工作台")} sample={provided === undefined} {...layout}>
      <div className="cx-invest-layout">
        <SteadyStrategyList
          strategies={list}
          selectedId={record?.id}
          onSelect={(id) => {
            setSelected(id)
            if (list.find((s) => s.id === id)?.status === '草稿') setTab('参数')
          }}
        />
        <div className="cx-invest-stack" data-steady-switch-region="">
          <Switcher
            label={translate('Research view', "研究视图")}
            values={['回放', '报告', '参数', '策略比较', '研究轮次']}
            value={tab}
            onChange={setTab}
          />
          {tab === '研究轮次' ? (
            <SteadyResearchCanvas rounds={data.research} />
          ) : tab === '策略比较' ? (
            <SteadyStrategyComparison strategies={list} onRunCosts={onRunCosts} />
          ) : !record ? (
            <p>{translate('No strategies', '暂无策略')}</p>
          ) : tab === '参数' ? (
            <SteadyStrategyConfigEditor
              key={record.id}
              config={record.config}
              onSave={save}
              onRun={onRun}
              onCompare={onCompare}
            />
          ) : tab === '报告' ? (
            <SteadyStrategyReport key={record.id} days={exp?.report ?? []} />
          ) : (
            <SteadyRebalanceReplay key={record.id} rounds={exp?.rounds ?? []} />
          )}
        </div>
      </div>
    </Workspace>
  )
}
