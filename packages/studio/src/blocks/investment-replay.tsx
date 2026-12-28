import { investmentLabel } from './investment-labels'
import { useSteadyText } from '../tokens/locale'
import { useEffect, useRef, useState } from 'react'
import {
  DataTable,
  InvestmentDetails,
  InvestmentGroup,
  InvestmentCard,
  Switcher,
  valueText,
} from './investment-ui'
import { SteadyPortfolioLedger, type SteadyAccountSnapshot, type SteadyExecution } from './investment-portfolio'

export type SteadyStockSignal = {
  symbol: string
  name: string
  rank: number | null
  score: number | null
  factors: Readonly<Record<string, number | null>>
  previousWeight: number | null
  targetWeight: number | null
  financial?: readonly {
    factor: string
    value: number | null
    unit?: string
    reportPeriod: string
    publishedOn: string
    availableOn: string
    source: string
    recordId?: string
  }[]
  reason?: string
}
export type SteadyRebalanceRound = {
  day: string
  signalDay: string
  close?: SteadyAccountSnapshot
  currency?: string
  audit?: { universe: number; eligible: number; excluded: Readonly<Record<string, number>> }
  signals: readonly SteadyStockSignal[]
  orders: readonly (SteadyExecution & { status: string })[]
}
export function SteadySelectionEvidence({
  round: suppliedRound,
  rounds,
  tracked,
  onTrack,
}: {
  rounds?: readonly SteadyRebalanceRound[]
  round?: SteadyRebalanceRound
  tracked?: string
  onTrack?: (id: string) => void
}) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const [filter, setFilter] = useState<'全部' | '已入选' | '有订单'>('全部'),
    [query, setQuery] = useState('')
  const history = [...(rounds ?? [])].sort((a, b) => b.signalDay.localeCompare(a.signalDay))
  const [signalDay, setSignalDay] = useState('')
  const round = history.find((r) => r.signalDay === signalDay) ?? suppliedRound ?? history[0]
  const [pageSize, setPageSize] = useState({ day: '', limit: 30 })
  const limit = pageSize.day === round?.signalDay ? pageSize.limit : 30
  const signals = round?.signals ?? [],
    orders = round?.orders ?? [],
    factors = [...new Set(signals.flatMap((s) => Object.keys(s.factors)))]
  const hasFinancial = signals.some((s) => s.financial?.length)
  const bySymbol = new Map(signals.map((s) => [s.symbol, s]))
  const symbols = [...new Set([...bySymbol.keys(), ...orders.map((o) => o.symbol)])]
    .filter((id) => {
      const s = bySymbol.get(id)
      return (
        (id + (s?.name ?? '')).toLowerCase().includes(query.trim().toLowerCase()) &&
        (filter === '全部' ||
          (filter === '已入选' ? (s?.targetWeight ?? 0) > 0 : orders.some((o) => o.symbol === id)))
      )
    })
    .sort((a, b) => (bySymbol.get(a)?.rank ?? Infinity) - (bySymbol.get(b)?.rank ?? Infinity))
  return (
    <InvestmentCard
      title={translate('Selection evidence', "逐股选股证据")}
      actions={
        history.length ? (
          <label>
            {translate('Selection date', '查看选股日期')}
            <select
              value={round?.signalDay}
              onChange={(e) => {
                setSignalDay(e.target.value)
                setPageSize({ day: e.target.value, limit: 30 })
              }}
            >
              {history.map((r) => (
                <option key={r.day}>{r.signalDay}</option>
              ))}
            </select>
          </label>
        ) : (
          <time>{round?.signalDay}</time>
        )
      }
    >
      <div className="cx-invest-tools">
        <Switcher
          label={translate('Evidence scope', "证据范围")}
          values={['全部', '已入选', '有订单']}
          value={filter}
          onChange={setFilter}
        />
        <input
          type="search"
          aria-label={translate('Filter evidence', "筛选选股证据")}
          placeholder={translate('Name or ticker', "名称或代码")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      {round?.audit && (
        <p>
          {translate('Universe', '股票池')} {round.audit.universe} {translate('· Eligible', '只 · 符合条件')} {round.audit.eligible} {translate('· Selected', '只 · 入选')}{' '}
          {signals.filter((s) => (s.targetWeight ?? 0) > 0).length} {isEnglish ? '' : '只'}{' '}
          {Object.entries(round.audit.excluded).map(([label, n]) => ' · ' + label + ' ' + n)}
        </p>
      )}
      <DataTable
        label={translate('Signal ranks and raw factors', "信号排名与原始因子")}
        headers={[
          translate('Instrument', '标的'),
          translate('Rank', '排名'),
          translate('Model score', '模型分数'),
          ...factors,
          translate('Prior weight', '原仓位'),
          translate('Target weight', '目标仓位'),
          translate('Reason', '依据'),
          ...(hasFinancial ? [translate('Financial data source', '财务来源')] : []),
        ]}
        rows={symbols.slice(0, limit).map((id) => {
          const s = bySymbol.get(id),
            name = (s?.name ? s.name + ' · ' : '') + id
          return {
            key: id,
            cells: [
              onTrack ? (
                <button aria-current={id === tracked} onClick={() => onTrack(id)}>
                  {name}
                </button>
              ) : (
                name
              ),
              valueText(s?.rank),
              valueText(s?.score, '', 4),
              ...factors.map((f) => valueText(s?.factors[f], '', 4)),
              valueText(s?.previousWeight, '%'),
              valueText(s?.targetWeight, '%'),
              s?.reason ?? '—',
              ...(hasFinancial
                ? [
                    s?.financial?.length ? (
                      <InvestmentDetails label={translate('Financial data source', "财务来源")} title={name + translate('Financial data source', '财务来源')}>
                        {s.financial.map((f, i) => (
                          <p key={i}>
                            {f.factor} {valueText(f.value, f.unit)} {translate(' · Period', '· 报告期')} {f.reportPeriod} {translate(' · Announced', '· 公告')}{' '}
                            {f.publishedOn} {translate('· Available', '· 可用')} {f.availableOn} · {f.source} {f.recordId}
                          </p>
                        ))}
                      </InvestmentDetails>
                    ) : (
                      '—'
                    ),
                  ]
                : []),
            ],
          }
        })}
      />
      {symbols.length > limit && (
        <button onClick={() => setPageSize({ day: round!.signalDay, limit: limit + 100 })}>
          {translate('Show more candidates', '显示更多候选')}
        </button>
      )}
    </InvestmentCard>
  )
}
const tradeStages = ['选股信号', '目标持仓', '模拟成交'] as const
const completeStages = [...tradeStages, '收盘持仓'] as const
export function SteadyRebalanceReplay({
  rounds,
  onDayChange,
}: {
  rounds: readonly SteadyRebalanceRound[]
  onDayChange?: (day: string) => void
}) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const stages = rounds.some((round) => round.close) ? completeStages : tradeStages
  const ordered = [...rounds].sort((a, b) => a.day.localeCompare(b.day)),
    last = ordered.length * stages.length - 1
  const [frame, setFrame] = useState(0),
    [playing, play] = useState(false),
    [tracked, track] = useState('')
  const index = Math.max(0, Math.min(frame, last)),
    round = ordered[Math.floor(index / stages.length)],
    stage = index % stages.length
  const day = round?.day
  const notifiedDay = useRef<string>(undefined)
  useEffect(() => {
    if (!day || !onDayChange) {
      notifiedDay.current = undefined
    } else if (day !== notifiedDay.current) {
      notifiedDay.current = day
      onDayChange(day)
    }
  }, [day, onDayChange])
  useEffect(() => {
    if (!playing) return
    if (index >= last) {
      play(false)
      return
    }
    const timer = setTimeout(() => setFrame(index + 1), 1800)
    return () => clearTimeout(timer)
  }, [playing, index, last])
  useEffect(() => {
    const pauseWhenHidden = () => {
      if (document.hidden) play(false)
    }
    document.addEventListener('visibilitychange', pauseWhenHidden)
    return () => document.removeEventListener('visibilitychange', pauseWhenHidden)
  }, [])
  function jump(n: number) {
    play(false)
    setFrame(n)
  }
  const selected = round?.signals.find((s) => s.symbol === tracked)
  const spotlight = tracked
    ? selected
    : round?.signals.reduce<SteadyStockSignal | undefined>(
        (best, s) => (!best || (s.rank ?? Infinity) < (best.rank ?? Infinity) ? s : best),
        undefined,
      )
  const close = round?.close?.day === round?.day ? round?.close : undefined
  const ledger =
    tracked && close
      ? {
          ...close,
          positions: close.positions.filter((p) => p.symbol === tracked),
          trades: close.trades.filter((t) => t.symbol === tracked),
        }
      : close
  return (
    <InvestmentGroup>
      <InvestmentCard title={translate('Rebalance replay', "调仓回放")} actions={<time>{round?.day ?? '—'}</time>}>
        {round ? (
          <>
            <div className="cx-invest-tools">
              <label>
                {translate('Rebalance date', '调仓日')}
                <select
                  aria-label={translate('Rebalance date', "调仓日")}
                  value={round.day}
                  onChange={(e) => jump(ordered.findIndex((r) => r.day === e.target.value) * stages.length)}
                >
                  {ordered.map((r) => (
                    <option key={r.day}>{r.day}</option>
                  ))}
                </select>
              </label>
              <button
                aria-label={translate('Previous rebalance', "上一次调仓")}
                disabled={index < stages.length}
                onClick={() => jump(index - stage - stages.length)}
              >
                ‹
              </button>
              <button
                aria-label={translate('Next rebalance', "下一次调仓")}
                disabled={index - stage + stages.length > last}
                onClick={() => jump(index - stage + stages.length)}
              >
                ›
              </button>
              <label>
                {translate('Track stock', '跟踪股票')}
                <select
                  value={tracked}
                  onChange={(e) => {
                    play(false)
                    track(e.target.value)
                  }}
                >
                  <option value="">{translate('Candidates', '本轮候选')}</option>
                  {[
                    ...new Set([
                      ...round.signals.map((s) => s.symbol),
                      ...round.orders.map((o) => o.symbol),
                      ...(tracked ? [tracked] : []),
                    ]),
                  ].map((id) => (
                    <option key={id} value={id}>
                      {round.signals.find((s) => s.symbol === id)?.name} {id}
                    </option>
                  ))}
                </select>
              </label>
              <button disabled={index === 0} onClick={() => jump(index - 1)}>
                {translate('Previous', '上一步')}
              </button>
              <button
                onClick={() => {
                  if (index === last) setFrame(0)
                  play(!playing)
                }}
              >
                {playing ? translate('Pause', '暂停') : translate('Play', '播放')}
              </button>
              <button disabled={index >= last} onClick={() => jump(index + 1)}>
                {translate('Next', '下一步')}
              </button>
              <input
                type="range"
                aria-label={translate('Replay progress', "回放进度")}
                aria-valuetext={round.day + ' · ' + investmentLabel(stages[stage], isEnglish)}
                min={0}
                max={last}
                value={index}
                onChange={(e) => jump(Number(e.target.value))}
              />
            </div>
            <Switcher
              label={translate('Rebalance steps', "调仓步骤")}
              values={stages}
              value={stages[stage]}
              onChange={(s) => jump(index - stage + completeStages.indexOf(s))}
            />
            {tracked && (
              <div className="cx-invest-tools">
                <span>
                  {translate('Tracking', '跟踪')} {tracked} · {selected ? translate('Rank ', '排名 ') + valueText(selected.rank) : translate('No signal this round', '本轮无信号')}
                </span>
                <button onClick={() => track('')}>{translate('Stop tracking', '取消跟踪')}</button>
              </div>
            )}
            {stage === 0 ? (
              <>
                <div className="cx-invest-spotlight">
                  <strong>{spotlight ? spotlight.name + ' · ' + spotlight.symbol : translate('Signals', '本轮信号')}</strong>
                  <small>
                    {translate('Signal date', '信号日')} {round.signalDay} · {round.signals.length} {isEnglish ? (round.signals.length === 1 ? 'candidate' : 'candidates') : '个候选'}
                  </small>
                </div>
                {spotlight && (
                  <dl className="cx-invest-metrics">
                    <div>
                      <dt>{translate('Predicted rank', '预测排名')}</dt>
                      <dd>{valueText(spotlight.rank)}</dd>
                    </div>
                    <div>
                      <dt>{translate('Model score', '模型分数')}</dt>
                      <dd>{valueText(spotlight.score, '', 4)}</dd>
                    </div>
                    {Object.entries(spotlight.factors).map(([label, val]) => (
                      <div key={label}>
                        <dt>{label}</dt>
                        <dd>{valueText(val, '', 4)}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </>
            ) : stage === 1 ? (
              <DataTable
                label={translate('Position changes', "本轮仓位调整")}
                headers={[translate('Instrument', '标的'), translate('Before', '调整前'), translate('Target', '目标'), translate('Reason', '原因')]}
                rows={round.signals
                  .filter((s) => (!tracked || s.symbol === tracked) && (s.previousWeight || s.targetWeight))
                  .map((s) => ({
                    key: s.symbol,
                    cells: [
                      s.name,
                      valueText(s.previousWeight, '%'),
                      valueText(s.targetWeight, '%'),
                      s.reason ?? '—',
                    ],
                  }))}
              />
            ) : stage === 3 ? (
              close ? (
                <div className="cx-invest-spotlight">
                  <strong>
                    {translate('Closing assets ·', '收盘总资产 ·')} {valueText(close.assets)} {round.currency ?? 'CNY'}
                  </strong>
                  <small>{close.positions.filter((p) => !p.closed).length} {translate('held', '笔持仓')}</small>
                </div>
              ) : (
                <p className="cx-invest-empty">{translate('No closing snapshot for this date', '该调仓日缺少收盘快照')}</p>
              )
            ) : (
              <DataTable
                label={translate('Simulated fills', "模拟撮合结果")}
                headers={[translate('Instrument', '标的'), translate('Side', '方向'), translate('Quantity', '数量'), translate('Price', '价格'), translate('Fees', '费用'), translate('Currency', '币种'), translate('Execution status', '执行状态')]}
                rows={round.orders
                  .filter((o) => !tracked || o.symbol === tracked)
                  .map((o) => ({
                    key: o.id,
                    cells: [
                      o.symbol,
                      investmentLabel(o.side, isEnglish),
                      o.quantity,
                      valueText(o.price),
                      valueText(o.fee),
                      o.currency,
                      investmentLabel(o.status, isEnglish),
                    ],
                  }))}
              />
            )}
          </>
        ) : (
          <p className="cx-invest-empty">{translate('No rebalances', '暂无调仓记录')}</p>
        )}
      </InvestmentCard>
      {stage === 3 && ledger && <SteadyPortfolioLedger snapshot={ledger} currency={round.currency} />}
      {round && (
        <SteadySelectionEvidence
          round={round}
          tracked={tracked}
          onTrack={(id) => {
            play(false)
            track(id)
          }}
        />
      )}
    </InvestmentGroup>
  )
}
