import { investmentLabel } from './investment-labels'
import { useSteadyText } from '../tokens/locale'
import { Accordion, AccordionItem } from '../primitives/accordion'
import { Autocomplete, TagsInput } from '../primitives/combobox'
import { NumberInput } from '../primitives/number-input'
import { readEtfDraft } from './investment-config'
import { LoadingOverlay } from '../primitives/loading-overlay'
import { useState } from 'react'
import { finite } from '../charts/finance-chart'
import { Change, DataTable, InvestmentCard, Switcher, valueText } from './investment-ui'

export type SteadyStrategyConfig = {
  name: string
  tags?: readonly string[]
  market: 'A股' | 'ETF'
  universe: string
  factors: string
  rebalanceDays: number
  holdings: number
  feeBps: number
  start?: string
  end?: string
  capital?: number
  exposurePct?: number
  slippageBps?: number
  lookback?: number
  schedule?: string
  poolMode?: 'historical' | 'custom'
  codes?: string[]
  pullback?: 'strength' | 'pullback' | 'confirmation'
  selection?: string
  filter?: string
  maxWeightPct?: number
  minCommission?: number
  minAverageAmount?: number
  executionDelay?: number
  maxParticipationPct?: number
  weights?: readonly { factor: string; weight: number }[]
}
export type SteadyStrategyRecord = {
  id: string
  config: SteadyStrategyConfig
  status: '草稿' | '已完成' | '已归档'
  range?: string
  metrics?: {
    annual: number | null
    drawdown: number | null
    sharpe: number | null
    recoveryDays: number | null
    underwaterDays: number | null
    turnover: number | null
  }
  drawdownDates?: { peak: string; trough: string; recoveredOn: string | null }
  dailyReturnStats?: { mean: number; deviation: number; observations: number }
  totalReturn?: number
  years?: readonly { year: number; returns: number | null; drawdown: number | null }[]
  rolling?: readonly {
    months: number
    winRate: number | null
    medianExcess: number | null
    minimum?: number | null
    maximum?: number | null
    observations?: number
  }[]
  costs?: readonly { bps: number; netReturn: number | null }[]
}
type Strategies = { strategies: readonly SteadyStrategyRecord[] }
export function SteadyStrategyList({
  strategies,
  selectedId,
  onSelect,
}: Strategies & { selectedId?: string; onSelect?: (id: string) => void }) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const [search, setSearch] = useState(''),
    [status, setStatus] = useState('全部'),
    [metric, setMetric] = useState<'original' | 'annual' | 'drawdown' | 'sharpe'>('original')
  const [descending, setDescending] = useState(true),
    [local, setLocal] = useState('')
  const ranks = strategies
    .filter(
      (s) =>
        (status === '全部' || status === s.status) &&
        [investmentLabel(s.config.market, isEnglish), s.config.name, s.config.universe, s.config.factors, s.range, ...(s.config.tags ?? [])]
          .join(' ')
          .toLowerCase()
          .includes(search.trim().toLowerCase()),
    )
    .sort((a, b) => {
      if (metric === 'original') return 0
      const l = a.metrics?.[metric],
        r = b.metrics?.[metric]
      return !finite(l) ? Number(finite(r)) : !finite(r) ? -1 : descending ? r - l : l - r
    })
  return (
    <InvestmentCard title={translate('Strategies', "策略列表")}>
      <div className="cx-invest-tools">
        <Autocomplete label={translate('Search strategies', "搜索策略")} hideLabel placeholder={translate('Name, market or tag', "策略名称、市场或标签")} value={search} onChange={setSearch}
          options={strategies.filter(strategy => status === '全部' || strategy.status === status)
            .flatMap(({ config }) => [config.name, investmentLabel(config.market, isEnglish), ...(config.tags ?? [])])} />
        <select aria-label={translate('Strategy status', "策略状态")} value={status} onChange={(e) => setStatus(e.target.value)}>
          {['全部','草稿','已完成','已归档'].map((s) => (
            <option key={s} value={s}>{investmentLabel(s, isEnglish)}</option>
          ))}
        </select>
        <select
          aria-label={translate('Sort strategies by', "策略排序指标")}
          value={metric}
          onChange={(e) => setMetric(e.target.value as typeof metric)}
        >
          <option value="original">{translate('Original order', '原始顺序')}</option>
          <option value="annual">{translate('Annual return', '年化收益')}</option>
          <option value="drawdown">{translate('Max drawdown', '最大回撤')}</option>
          <option value="sharpe">{translate('Sharpe', '夏普')}</option>
        </select>
      </div>
      <DataTable
        label={translate('Strategy performance', "策略表现")}
        headers={[translate('Strategy', '策略'), translate('Market', '市场'), translate('Status', '状态'), translate('Annual return', '年化收益'), translate('Max drawdown', '最大回撤'), translate('Sharpe', '夏普'), translate('Details', '详情')]}
        sort={
          metric === 'original'
            ? undefined
            : {
                column: { annual: 3, drawdown: 4, sharpe: 5 }[metric],
                descending,
                toggle: () => setDescending(!descending),
              }
        }
        rows={ranks.map((s) => ({
          key: s.id,
          cells: [
            <button
              aria-current={(selectedId ?? local) === s.id}
              onClick={() => {
                setLocal(s.id)
                onSelect?.(s.id)
              }}
            >
              {s.config.name}
            </button>,
            investmentLabel(s.config.market, isEnglish),
            investmentLabel(s.status, isEnglish),
            <Change n={s.metrics?.annual} />,
            valueText(s.metrics?.drawdown, '%'),
            valueText(s.metrics?.sharpe),
            <details>
              <summary aria-label={s.config.name + translate(' · More metrics', '的更多指标')}>{translate('More metrics', '更多指标')}</summary>
              <p>
                {s.config.universe} · {s.config.factors}
              </p>
              {s.range && <p>{s.range}</p>}
              {finite(s.totalReturn) && <p>{translate('Net cumulative return', '累计净收益')} {valueText(s.totalReturn, '%')}</p>}
            </details>,
          ],
        }))}
      />
    </InvestmentCard>
  )
}
type EditorProps = {
  config: SteadyStrategyConfig
  onSave: (value: SteadyStrategyConfig) => void
  onRun?: (value: SteadyStrategyConfig) => void | Promise<void>
  onCompare?: (value: SteadyStrategyConfig) => void | Promise<void>
}
export function SteadyStrategyConfigEditor(props: EditorProps) {
  return <StrategyConfigForm key={JSON.stringify(props.config)} {...props} />
}
function StrategyConfigForm({ config, onSave, onRun, onCompare }: EditorProps) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const [json, setJson] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [draft, setDraft] = useState(config)
  const [error, setError] = useState('')
  const weights = draft.weights ?? []
  const update = <K extends keyof SteadyStrategyConfig>(key: K, value: SteadyStrategyConfig[K]) =>
    setDraft({ ...draft, [key]: value })
  return (
    <InvestmentCard title={translate('Strategy parameters', "策略参数")}>
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          if (busy || json !== null) return
          if (
            draft.market === 'A股' &&
            draft.poolMode === 'custom' &&
            (!draft.codes || draft.codes.length < 2 || draft.codes.length > 30)
          ) {
            setError(translate('Select 2–30 distinct tickers', '自选股票池需要 2–30 个不同代码'))
            return
          }
          if (draft.start && draft.end && draft.start > draft.end) {
            setError(translate('End date cannot precede start date', '结束日期须晚于或等于开始日期'))
            return
          }
          if (
            draft.market === 'A股' &&
            weights.length &&
            (weights.some(
              (w) => !w.factor.trim() || !Number.isFinite(w.weight) || w.weight < 0 || w.weight > 100,
            ) ||
              new Set(weights.map((w) => w.factor.trim())).size !== weights.length ||
              !weights.some((w) => w.weight > 0))
          ) {
            setError(translate('Use unique factor names and weights from 0 to 100. Enable at least one factor.', '因子名称须唯一，权重范围为 0–100，至少启用一个因子'))
            return
          }
          setError('')
          const next = {
            ...draft,
            weights: draft.market === 'A股' ? weights : undefined,
            name: draft.name.trim(),
            universe: draft.universe.trim(),
            factors: draft.factors.trim(),
          }
          const action = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value
          const run = action === 'compare' ? onCompare : action === 'run' ? onRun : undefined
          if (!run) {
            onSave(next)
            return
          }
          setBusy(true)
          try {
            await run(next)
          } catch (cause) {
            setError(cause instanceof Error ? cause.message : String(cause))
          } finally {
            setBusy(false)
          }
        }}
      >
        <LoadingOverlay visible={busy} label={translate('Running backtest…', "正在回测…")}>
        <fieldset disabled={busy} className="cx-invest-fields">
          <div className="cx-invest-form">
            <label>
              {translate('Strategy name', '策略名称')}
              <input
                required
                pattern=".*\S.*"
                value={draft.name}
                onChange={(e) => update('name', e.target.value)}
              />
            </label>
            <label>
              {translate('Market', '市场')}
              <select
                value={draft.market}
                onChange={(e) => {
                  setJson(null)
                  setError('')
                  update('market', e.target.value as typeof draft.market)
                }}
              >
                <option value="A股">{translate('A-shares', 'A股')}</option>
                <option>ETF</option>
              </select>
            </label>
            <label>
              {draft.market === 'ETF' ? translate('ETF universe', 'ETF 标的池') : translate('Stock universe', '选股范围')}
              <input
                required
                pattern=".*\S.*"
                value={draft.universe}
                onChange={(e) => update('universe', e.target.value)}
              />
            </label>
            <label>
              {draft.market === 'ETF' ? translate('Allocation rules', '配置规则') : translate('Factors and weights', '选股因子与权重')}
              <input
                required
                pattern=".*\S.*"
                value={draft.factors}
                onChange={(e) => update('factors', e.target.value)}
              />
            </label>
            {(
              [
                ['rebalanceDays', translate('Rebalance interval (days)', '调仓间隔（交易日）')],
                ['holdings', translate('Holdings', '持仓数量')],
                ['feeBps', translate('One-way fees (bp)', '单边费用（bp）')],
              ] as const
            ).map(([key, label]) => (
              <label key={key}>
                {label}
                <NumberInput
                  min={key === 'feeBps' ? 0 : 1}
                  step={key === 'feeBps' ? 'any' : 1}
                  required
                  value={finite(draft[key]) ? draft[key] : null}
                  onChange={value => update(key, value ?? NaN)}
                />
              </label>
            ))}
          </div>
          <TagsInput label={translate('Tags', "策略标签")} placeholder={translate('Press Enter to add', "输入后按 Enter 添加")} value={draft.tags ?? []}
            disabled={busy} onChange={tags => update('tags', tags)} />
          <Accordion label={translate('Strategy parameter groups', "策略参数分组")} headingLevel={4} multiple defaultValue={weights.length ? ['weights'] : []}>
            <AccordionItem value="backtest" title={translate('Dates, exposure and costs', "回测区间、仓位与成本")}>
              <div className="cx-invest-form">
                {(
                  [
                    ['start', translate('Start date', '开始日期')],
                    ['end', translate('End date', '结束日期')],
                  ] as const
                ).map(([field, label]) => (
                  <label key={field}>
                    {label}
                    <input
                      type="date"
                      value={draft[field] ?? ''}
                      onChange={(e) => update(field, e.target.value || undefined)}
                    />
                  </label>
                ))}
                {(
                  [
                    ['capital', translate('Initial capital', '初始资金'), 1],
                    ['exposurePct', translate('Target exposure (%)', '目标仓位（%）'), 0],
                    ['slippageBps', translate('Slippage (bp)', '滑点（bp）'), 0],
                    ['lookback', translate('Lookback (days)', '观察期（交易日）'), 1],
                  ] as const
                ).map(([field, label, min]) => (
                  <label key={field}>
                    {label}
                    <NumberInput
                      min={min}
                      step={field === 'lookback' ? 1 : 'any'}
                      max={field === 'exposurePct' ? 100 : undefined}
                      value={draft[field] ?? null}
                      onChange={value => update(field, value ?? undefined)}
                    />
                  </label>
                ))}
              </div>
            </AccordionItem>
            <AccordionItem value="rules" title={draft.market === 'A股' ? translate('Screening and trading rules', '筛选与交易规则') : translate('Allocation and trading rules', '选仓与交易规则')}>
              <div className="cx-invest-form">
                {draft.market === 'A股' ? (
                  <>
                    <label>
                      {translate('Universe type', '股票池类型')}
                      <select
                        value={draft.poolMode ?? ''}
                        onChange={(e) =>
                          update('poolMode', (e.target.value as typeof draft.poolMode) || undefined)
                        }
                      >
                        <option value="">{translate('Strategy universe', '沿用策略范围')}</option>
                        <option value="historical">{translate('Historical market', '历史全市场')}</option>
                        <option value="custom">{translate('Custom universe', '自选股票池')}</option>
                      </select>
                    </label>
                    {draft.poolMode === 'custom' && (
                      <label>
                        {translate('Tickers', '股票池代码')}
                        <input
                          required
                          defaultValue={draft.codes?.join(' ')}
                          onChange={(e) =>
                            update('codes', [
                              ...new Set(
                                e.target.value
                                  .trim()
                                  .split(/[，,\s]+/)
                                  .filter(Boolean),
                              ),
                            ])
                          }
                        />
                      </label>
                    )}
                    <label>
                      {translate('Screening criteria', '筛选条件')}
                      <select
                        value={draft.pullback ?? ''}
                        onChange={(e) =>
                          update('pullback', (e.target.value as typeof draft.pullback) || undefined)
                        }
                      >
                        <option value="">{translate('Factor weights', '因子加权')}</option>
                        <option value="strength">{translate('Momentum only', '仅强势')}</option>
                        <option value="pullback">{translate('Momentum + pullback', '强势＋回踩')}</option>
                        <option value="confirmation">{translate('Pullback + reversal', '回踩＋止跌确认')}</option>
                      </select>
                    </label>
                  </>
                ) : (
                  <>
                    {(
                      [
                        ['selection', translate('Selection method', '选仓方式'), [translate('Top ranked', '排名选取'), translate('Five groups', '五类分组'), translate('Five groups, no timing', '五类不择时'), translate('Buy and hold', '买入持有'), translate('Dual momentum', '双动量')]],
                        ['filter', translate('Signal threshold', '信号门槛'), [translate('No threshold', '不设门槛'), translate('Positive score', '正分数'), translate('Above money market', '超过货基')]],
                      ] as const
                    ).map(([k, label, values]) => (
                      <label key={k}>
                        {label}
                        <select value={draft[k] ?? ''} onChange={(e) => update(k, e.target.value || undefined)}>
                          <option value="">{translate('Strategy default', '沿用策略配置')}</option>
                          {[...new Set([...values, ...(draft[k] ? [draft[k]!] : [])])].map((v) => (
                            <option key={v}>{v}</option>
                          ))}
                        </select>
                      </label>
                    ))}
                  </>
                )}
                <label>
                  {translate('Rebalance frequency', '调仓频率')}
                  <select
                    value={draft.schedule ?? ''}
                    onChange={(e) => update('schedule', e.target.value || undefined)}
                  >
                    <option value="">{translate('Trading day interval', '按交易日间隔')}</option>
                    {(draft.market === 'A股'
                      ? [translate('Weekly', '每周'), translate('Monthly', '每月')]
                      : [translate('Daily', '每日'), translate('Weekly', '每周'), translate('Every two weeks', '每两周'), translate('Staggered biweekly', '双周错开'), translate('Monthly', '每月'), translate('Every two months', '每两月'), translate('Staggered bimonthly', '双月错开'), translate('Quarterly', '每季'), translate('Initial allocation', '初始建仓')]
                    ).map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
                {(
                  [
                    ['maxWeightPct', translate('Position limit (%)', '单标的仓位上限（%）')],
                    ['minCommission', translate('Minimum commission', '单笔最低佣金')],
                    ...(draft.market === 'A股'
                      ? ([['minAverageAmount', translate('Min. daily turnover', '最低日均成交额')]] as const)
                      : ([
                          ['executionDelay', translate('Execution delay (days)', '成交延迟（交易日）')],
                          ['maxParticipationPct', translate('Participation limit (%)', '成交参与率上限（%）')],
                        ] as const)),
                  ] as const
                ).map(([k, label]) => (
                  <label key={k}>
                    {label}
                    <NumberInput
                      min={0}
                      max={k.endsWith('Pct') ? 100 : undefined}
                      step={k === 'executionDelay' ? 1 : 'any'}
                      value={draft[k] ?? null}
                      onChange={value => update(k, value ?? undefined)}
                    />
                  </label>
                ))}
              </div>
            </AccordionItem>
            {draft.market === 'ETF' && (
              <AccordionItem value="config" title={translate('Full configuration', "完整配置")}>
                <textarea
                  aria-label={translate('ETF configuration', "ETF 完整配置")}
                  rows={8}
                  value={json ?? JSON.stringify(draft, null, 2)}
                  onChange={(e) => setJson(e.target.value)}
                />
                <button
                  type="button"
                  disabled={json === null}
                  onClick={() => {
                    try {
                      const next = readEtfDraft(json!, isEnglish)
                      setDraft(next)
                      setJson(null)
                      setError('')
                    } catch (cause) {
                      setError(cause instanceof Error ? cause.message : String(cause))
                    }
                  }}
                >
                  {translate('Apply configuration', '应用完整配置')}
                </button>
                {json !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      setJson(null)
                      setError('')
                    }}
                  >
                    {translate('Revert edits', '撤销编辑')}
                  </button>
                )}
              </AccordionItem>
            )}
            {draft.market === 'A股' && (
              <AccordionItem value="weights" title={translate('Factor weights', "因子权重")}>
                {weights.map((w, i) => (
                  <div className="cx-invest-tools" key={i}>
                    <label>
                      {translate('Factor', '因子')} {i + 1}
                      <input
                        required
                        value={w.factor}
                        onChange={(e) =>
                          update(
                            'weights',
                            weights.map((v, j) => (i === j ? { ...v, factor: e.target.value } : v)),
                          )
                        }
                      />
                    </label>
                    <label>
                      {translate('Weight (%)', '权重（%）')}
                      <NumberInput
                        required
                        min={0}
                        max={100}
                        step="any"
                        value={finite(w.weight) ? w.weight : null}
                        onChange={value =>
                          update(
                            'weights',
                            weights.map((v, j) => (i === j ? { ...v, weight: value ?? NaN } : v)),
                          )
                        }
                      />
                    </label>
                    <button
                      type="button"
                      aria-label={translate('Remove factor ', '移除因子 ') + (i + 1)}
                      onClick={() =>
                        update(
                          'weights',
                          weights.filter((_, j) => i !== j),
                        )
                      }
                    >
                      {translate('Remove', '移除')}
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    update('weights', [
                      ...weights,
                      {
                        factor: '',
                        weight: Math.max(0, 100 - weights.reduce((n, w) => n + (w.weight || 0), 0)),
                      },
                    ])
                  }
                >
                  {translate('Add factor', '添加因子')}
                </button>
              </AccordionItem>
            )}
          </Accordion>
          {error && <p role="alert">{error}</p>}
          <button type="submit" disabled={json !== null} className="cx-inv-action">
            {translate('Save draft', '保存策略草稿')}
          </button>
          {onRun && (
            <button type="submit" value="run" disabled={json !== null}>
              {busy ? translate('Running backtest…', '正在回测…') : translate('Run backtest', '运行回测')}
            </button>
          )}
          {onCompare && draft.market === 'A股' && draft.pullback && (
            <button type="submit" value="compare">
              {translate('Compare three scenarios', '对比三组条件')}
            </button>
          )}
        </fieldset>
        </LoadingOverlay>
      </form>
    </InvestmentCard>
  )
}
function adjustedSharpe(record: SteadyStrategyRecord, rate: number) {
  const stats = record.dailyReturnStats
  if (!stats || stats.observations < 2 || !(stats.deviation > 1e-10)) return null
  const dailyRate = (1 + rate / 100) ** (1 / 252) - 1
  return ((stats.mean - dailyRate) / stats.deviation) * Math.sqrt(252)
}
export function SteadyStrategyComparison({
  strategies,
  onRunCosts,
}: Strategies & { onRunCosts?: (ids: readonly string[]) => void | Promise<void> }) {
  const translate = useSteadyText()
  const [tab, setTab] = useState<'稳定性' | '年度与滚动' | '成本敏感性'>('稳定性'),
    [selection, setSelection] = useState<string[] | null>(null)
  const [query, setQuery] = useState('')
  const [rf, setRf] = useState<number | null>(0)
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('')
  async function runCosts() {
    if (busy || !onRunCosts) return
    setBusy(true)
    setError('')
    try {
      await onRunCosts(active.map((s) => s.id))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause))
    } finally {
      setBusy(false)
    }
  }
  const all = strategies.filter((s) => s.metrics),
    active =
      selection === null || !all.some((s) => selection.includes(s.id))
        ? all.slice(0, 6)
        : all.filter((s) => selection.includes(s.id)).slice(0, 6)
  const [requested, setWindow] = useState(12),
    windows = [...new Set(active.flatMap((s) => s.rolling?.map((r) => r.months) ?? []))].sort((a, b) => a - b)
  const window = windows.includes(requested) ? requested : windows[0]
  const headers = [translate('Metric', '指标'), ...active.map((s) => s.config.name)]
  const matrix = (key: string, get: (s: SteadyStrategyRecord) => React.ReactNode) => ({
    key,
    cells: [key, ...active.map(get)],
  })
  const years = [...new Set(active.flatMap((s) => s.years?.map((y) => y.year) ?? []))].sort((a, b) => b - a)
  const costs = [...new Set(active.flatMap((s) => s.costs?.map((c) => c.bps) ?? []))].sort((a, b) => a - b)
  return (
    <InvestmentCard title={translate('Strategy stability comparison', "多策略稳定性比较")}>
      <div className="cx-invest-checks">
        <input
          type="search"
          aria-label={translate('Find backtest', "查找比较回测")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={translate('Find backtest', "查找比较回测")}
        />
        {all
          .filter((s) => (s.config.name + ' ' + s.range).toLowerCase().includes(query.trim().toLowerCase()))
          .map((s) => (
            <label key={s.id}>
              <input
                type="checkbox"
                checked={active.includes(s)}
                disabled={active.includes(s) ? active.length === 1 : active.length >= 6}
                onChange={() =>
                  setSelection(
                    active.includes(s)
                      ? active.filter((r) => r !== s).map((r) => r.id)
                      : [...active.map((r) => r.id), s.id],
                  )
                }
              />
              {s.config.name}
            </label>
          ))}
      </div>
      <Switcher
        label={translate('Compare', "比较内容")}
        values={['稳定性', '年度与滚动', '成本敏感性']}
        value={tab}
        onChange={setTab}
      />
      {!active.length ? (
        <p className="cx-invest-empty">{translate('Select a strategy with backtest results', '请选择有回测结果的策略')}</p>
      ) : tab === '稳定性' ? (
        <>
          <details>
            <summary>{translate('Methodology', '指标口径')}</summary>
            <p>{translate('The Sharpe ratio uses annualized daily excess returns and sample standard deviation.', '夏普比率根据每日超额收益与样本标准差年化。')}</p>
            <label>
              {translate('Risk-free rate (% p.a.)', '无风险年利率（%）')}
              <NumberInput
                min={0}
                max={20}
                step={0.1}
                value={rf}
                onChange={setRf}
              />
            </label>
          </details>
          <DataTable
            label={translate('Stability metrics', "策略稳定性指标")}
            headers={headers}
            rows={[
              matrix(translate('Backtest period', '回测区间'), (s) => s.range ?? '—'),
              ...(
                [
                  [translate('Annual return', '年化收益'), 'annual', '%'],
                  [translate('Max drawdown', '最大回撤'), 'drawdown', '%'],
                  [translate('Sharpe ratio', '夏普比率'), 'sharpe', ''],
                  [translate('Recovery', '回撤修复'), 'recoveryDays', translate(' days', ' 天')],
                  [translate('Longest underwater period', '最长水下期'), 'underwaterDays', translate(' days', ' 天')],
                  [translate('Annual one-way turnover', '年化单边换手'), 'turnover', '%'],
                ] as const
              ).map(([label, field, unit]) =>
                matrix(label, (s) =>
                  valueText(field === 'sharpe' && rf !== 0 ? (rf !== null && rf >= 0 && rf <= 20 ? adjustedSharpe(s, rf) : null) : s.metrics?.[field], unit),
                ),
              ),
            ]}
          />
          <details>
            <summary>{translate('View drawdown dates', '查看回撤起止日期')}</summary>
            {active.map((s) => (
              <p key={s.id}>
                {s.config.name} ·{' '}
                {s.drawdownDates
                  ? [
                      s.drawdownDates.peak,
                      s.drawdownDates.trough,
                      s.drawdownDates.recoveredOn ?? translate('Unrecovered at period end', '期末尚未修复'),
                    ].join(' → ')
                  : translate('No drawdown dates', '暂无回撤日期记录')}
              </p>
            ))}
          </details>
        </>
      ) : tab === '成本敏感性' ? (
        <>
          {onRunCosts && (
            <button disabled={busy} onClick={runCosts}>
              {busy ? translate('Calculating costs…', '正在计算成本分析…') : error ? translate('Recalculate costs', '重新运行成本分析') : translate('Analyze costs', '运行成本分析')}
            </button>
          )}
          {error && <p role="alert">{error}</p>}
          <DataTable
            label={translate('Net returns at different one-way fees', "不同单边费用下的净收益")}
            headers={[translate('Fees', '费用'), ...headers.slice(1)]}
            rows={costs.map((bp) =>
              matrix(bp + ' bp', (s) => <Change n={s.costs?.find((c) => c.bps === bp)?.netReturn} />),
            )}
          />
        </>
      ) : (
        <>
          <DataTable
            label={translate('Annual return / Max drawdown', "年度收益 / 最大回撤")}
            headers={[translate('Year', '年度'), ...headers.slice(1)]}
            rows={years.map((year) =>
              matrix(String(year), (s) => {
                const row = s.years?.find((y) => y.year === year)
                return valueText(row?.returns, '%') + ' / ' + valueText(row?.drawdown, '%')
              }),
            )}
          />
          {!!windows.length && (
            <label>
              {translate('Rolling window', '滚动窗口')}
              <select value={window} onChange={(e) => setWindow(Number(e.target.value))}>
                {windows.map((n) => (
                  <option key={n} value={n}>
                    {n} {translate(' months', '个月')}
                  </option>
                ))}
              </select>
            </label>
          )}
          <DataTable
            label={translate('Rolling excess return', "滚动超额表现")}
            headers={headers}
            rows={[
              matrix(translate('Outperformance rate', '跑赢基准比例'), (s) =>
                valueText(s.rolling?.find((r) => r.months === window)?.winRate, '%'),
              ),
              matrix(translate('Windows', '窗口数'), (s) => valueText(s.rolling?.find((r) => r.months === window)?.observations)),
              matrix(translate('Worst excess', '最差超额'), (s) =>
                valueText(s.rolling?.find((r) => r.months === window)?.minimum, translate(' pp', ' 个百分点')),
              ),
              matrix(translate('Best excess', '最好超额'), (s) =>
                valueText(s.rolling?.find((r) => r.months === window)?.maximum, translate(' pp', ' 个百分点')),
              ),
              matrix(translate('Median excess', '超额中位数'), (s) =>
                valueText(s.rolling?.find((r) => r.months === window)?.medianExcess, translate(' pp', ' 个百分点')),
              ),
            ]}
          />
        </>
      )}
    </InvestmentCard>
  )
}
