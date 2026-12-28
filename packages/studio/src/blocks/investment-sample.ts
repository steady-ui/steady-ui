import type { SteadyMarketBoardData, SteadyMarketPool } from './investment-market'
import type {
  SteadyAccountSeries,
  SteadyAccountSnapshot,
  SteadyExecution,
  SteadyPosition,
} from './investment-portfolio'
import type { SteadyStrategyRecord } from './investment-strategy'
import type { SteadyRebalanceRound } from './investment-replay'
import type { SteadyReportDay } from './investment-report'
import type { SteadyResearchRound } from './investment-research'

// Synthetic business-day observations. No exchange feed or personal account data.
function createInvestmentSample(isEnglish: boolean) {
  const sessions: string[] = []
  for (
    const date = new Date('2024-01-02T00:00:00Z');
    sessions.length < 544;
    date.setUTCDate(date.getUTCDate() + 1)
  ) {
    if (date.getUTCDay() !== 0 && date.getUTCDay() !== 6) sessions.push(date.toISOString().slice(0, 10))
  }
  const round2 = (n: number) => Math.round(n * 100) / 100
  function makePool(id: string, name: string, index: number, kind: SteadyMarketPool['kind']): SteadyMarketPool {
    const closes = Object.fromEntries(
      sessions.map((d, i) => [
        d,
        round2(
          100 *
            Math.exp(
              i * (0.0005 + index * 0.00008) +
                0.04 * Math.sin(i / (9 + index)) +
                0.016 * Math.cos(i / (4 + index) + index),
            ),
        ),
      ]),
    )
    return {
      id,
      name,
      kind,
      source: kind === 'pool' ? (isEnglish ? 'Research portfolio' : '研究组合') : (isEnglish ? 'Index sample' : '指数样本'),
      closes,
      ...(id === 'dividend'
        ? { counts: Object.fromEntries(sessions.map((d, i) => [d, 32 + (Math.floor(i / 21) % 5)])) }
        : {}),
      ...(id === 'quality' ? { publishedOn: sessions[45] } : {}),
    }
  }
  const pools = [
    makePool('csi', (isEnglish ? 'CSI 300' : '沪深300'), 0, 'index'),
    makePool('dividend', (isEnglish ? 'Ten-year dividend pool' : '十年现金分红池'), 1, 'pool'),
    makePool('quality', (isEnglish ? 'Dividend quality' : '红利质量'), 2, 'index'),
    makePool('value', (isEnglish ? 'Value portfolio' : '低估值组合'), 3, 'pool'),
  ]
  const sampleBoard: SteadyMarketBoardData = { sessions, pools, benchmarkId: 'csi' }

  const instruments = [
    { symbol: 'XH', name: (isEnglish ? 'Galaxy Tech' : '星河科技') },
    { symbol: 'SL', name: (isEnglish ? 'Pine Energy' : '松岭能源') },
  ]
  function book(account: string, index: number) {
    let cash = 35000,
      quantity = 800
    const security = instruments[index],
      result: SteadyAccountSnapshot[] = []
    for (const [i, day] of sessions.entries()) {
      const price = round2(pools[index + 1].closes[day]! * (index === 0 ? 0.52 : 0.36))
      const flow = i === 66 ? 5000 : 0
      cash += flow
      const orders: SteadyExecution[] = []
      if (i % 18 === 3) {
        const buy = Math.floor(i / 18) % 2 === 0,
          amount = round2(100 * price),
          fee = round2(amount * 0.0005)
        cash += buy ? -amount - fee : amount - fee
        quantity += buy ? 100 : -100
        orders.push({
          id: account + day,
          time: day + ' 10:05',
          symbol: security.symbol,
          account,
          side: buy ? '买入' : '卖出',
          quantity: 100,
          price,
          amount,
          fee,
          currency: 'CNY',
        })
      }
      const value = round2(quantity * price),
        previous = result.at(-1)?.positions[0].value
      const tradeFlow = orders.reduce((n, t) => n + (t.side === '买入' ? 1 : -1) * t.amount!, 0)
      const gain =
        previous == null ? null : round2(value - previous - tradeFlow - orders.reduce((n, t) => n + t.fee!, 0))
      const position: SteadyPosition = {
        ...security,
        account,
        quantity,
        value,
        currency: 'CNY',
        gain,
        asOf: day,
        openingValue: previous ?? null,
        netFlow: round2(tradeFlow + orders.reduce((n, t) => n + t.fee!, 0)),
        quote: {
          price,
          currency: 'CNY',
          asOf: day,
          changePct: i
            ? (price / round2(pools[index + 1].closes[sessions[i - 1]]! * (index === 0 ? 0.52 : 0.36)) - 1) *
              100
            : null,
        },
      }
      result.push({
        day,
        assets: round2(cash + value),
        netFlow: flow,
        benchmark: pools[0].closes[day],
        positions: [position],
        trades: orders,
      })
    }
    return result
  }
  const first = book((isEnglish ? 'Main account' : '主账户'), 0),
    second = book((isEnglish ? 'Long-term account' : '长期账户'), 1)
  const total = first.map((a, i) => {
    const b = second[i]
    return {
      ...a,
      assets: round2(a.assets! + b.assets!),
      netFlow: a.netFlow! + b.netFlow!,
      positions: [...a.positions, ...b.positions],
      trades: [...a.trades, ...b.trades],
    }
  })
  const stocks = total.map((d) => ({
    ...d,
    assets: round2(d.positions.reduce((n, p) => n + p.value!, 0)),
    netFlow: d.trades.reduce((n, t) => n + (t.side === '买入' ? t.amount! : -t.amount!) + t.fee!, 0),
  }))
  const sampleAccounts: readonly SteadyAccountSeries[] = [
    { id: 'total', kind: '全部', name: (isEnglish ? 'Total assets' : '总资产'), currency: 'CNY', snapshots: total },
    { id: 'main', kind: '账户', name: (isEnglish ? 'Main account' : '主账户'), currency: 'CNY', snapshots: first },
    { id: 'long', kind: '账户', name: (isEnglish ? 'Long-term account' : '长期账户'), currency: 'CNY', snapshots: second },
    { id: 'stocks', kind: '资产类别', name: (isEnglish ? 'Equities' : '股票资产'), currency: 'CNY', snapshots: stocks },
  ]
  function experiment(account: SteadyAccountSeries) {
    let nav = 1
    const report: SteadyReportDay[] = account.snapshots.map((snapshot, i) => {
      if (i) nav *= (snapshot.assets! - snapshot.netFlow!) / account.snapshots[i - 1].assets!
      return {
        day: snapshot.day,
        nav,
        benchmark: snapshot.benchmark! / account.snapshots[0].benchmark!,
        exposure: (100 * snapshot.positions[0].value!) / snapshot.assets!,
        snapshot,
      }
    })
    const rounds: SteadyRebalanceRound[] = account.snapshots.flatMap((s, i) => {
      if (!s.trades.length) return []
      const p = s.positions[0],
        old = report[i - 1],
        now = report[i],
        other = instruments.find((t) => t.symbol !== p.symbol)!
      return [
        {
          day: s.day,
          signalDay: old.day,
          audit: { universe: 2, eligible: 2, excluded: {} },
          close: s,
          currency: account.currency,
          signals: [
            {
              symbol: p.symbol,
              name: p.name,
              rank: 1,
              score: 0.72 + i / 1000,
              factors: { [isEnglish ? 'Momentum' : '动量']: round2(Math.sin(i) * 0.2), [isEnglish ? 'Quality' : '质量']: 0.81 },
              previousWeight: old.exposure,
              targetWeight: now.exposure,
              reason: s.trades[0].side === '买入' ? (isEnglish ? 'Score qualifies for target portfolio' : '评分进入目标组合') : (isEnglish ? 'Reduce target weight' : '降低目标权重'),
            },
            {
              ...other,
              rank: 2,
              score: 0.48,
              factors: { [isEnglish ? 'Momentum' : '动量']: null, [isEnglish ? 'Quality' : '质量']: 0.57 },
              previousWeight: 0,
              targetWeight: 0,
              reason: (isEnglish ? 'Outside target portfolio' : '未进入目标组合'),
            },
          ],
          orders: s.trades.map((t) => ({ ...t, status: '已成交' })),
        },
      ]
    })
    return { report, rounds }
  }
  const sampleExperiments: Readonly<Record<string, ReturnType<typeof experiment>>> = {
    quality: experiment(sampleAccounts[1]),
    rotation: experiment(sampleAccounts[2]),
  }
  // Derive the comparison from the very same simulated NAV, ledger and cost assumptions shown in the report.
  function strategySummary(
    id: string,
    config: SteadyStrategyRecord['config'],
    account: SteadyAccountSeries,
  ): SteadyStrategyRecord {
    const { report } = sampleExperiments[id],
      first = report[0],
      last = report.at(-1)!
    const returns = report.slice(1).map((r, i) => r.nav! / report[i].nav! - 1),
      mean = returns.reduce((a, b) => a + b, 0) / returns.length
    const deviation = Math.sqrt(returns.reduce((a, x) => a + (x - mean) ** 2, 0) / (returns.length - 1))
    const ann = 252 / returns.length,
      years = [...new Set(report.map((p) => p.day.slice(0, 4)))]
    let peak = 1,
      peakIndex = 0,
      worst = 0,
      trough = 0,
      worstPeak = 0,
      longest = 0
    for (const [i, r] of report.entries()) {
      if (r.nav! >= peak) {
        peak = r.nav!
        peakIndex = i
      }
      longest = Math.max(longest, i - peakIndex)
      const draw = r.nav! / peak - 1
      if (draw < worst) {
        worst = draw
        trough = i
        worstPeak = peakIndex
      }
    }
    const recovery = report.findIndex((r, i) => i > trough && r.nav! >= report[worstPeak].nav!)
    const turnover = account.snapshots.reduce(
      (n, s, i) =>
        n +
        s.trades.reduce((sum, t) => sum + (t.amount ?? 0), 0) / account.snapshots[Math.max(0, i - 1)].assets!,
      0,
    )
    return {
      id,
      config,
      status: '已完成',
      dailyReturnStats: { mean, deviation, observations: returns.length },
      totalReturn: (last.nav! / first.nav! - 1) * 100,
      drawdownDates:
        worst < 0
          ? {
              peak: report[worstPeak].day,
              trough: report[trough].day,
              recoveredOn: report[recovery]?.day ?? null,
            }
          : undefined,
      range: first.day + (isEnglish ? ' to ' : ' 至 ') + last.day,
      metrics: {
        annual: (last.nav! ** ann - 1) * 100,
        drawdown: worst * 100,
        sharpe: deviation ? (mean / deviation) * Math.sqrt(252) : null,
        recoveryDays: recovery < 0 ? null : recovery - trough,
        underwaterDays: longest,
        turnover: turnover * ann * 50,
      },
      years: years.map((year) => {
        const start = report.findIndex((r) => r.day.startsWith(year)),
          group = report.filter((r) => r.day.startsWith(year)),
          open = report[Math.max(0, start - 1)].nav!
        let high = open,
          drawdown = 0
        for (const r of group) {
          high = Math.max(high, r.nav!)
          drawdown = Math.min(drawdown, (r.nav! / high - 1) * 100)
        }
        return { year: Number(year), returns: (group.at(-1)!.nav! / open - 1) * 100, drawdown }
      }),
      rolling: Array.from({ length: 60 }, (_, i) => i + 1).map((months) => {
        let anchor = -1
        const excess: number[] = []
        for (let i = 0; i < report.length; i++) {
          const row = report[i],
            target = new Date(row.day + 'T00:00:00Z'),
            day = target.getUTCDate()
          target.setUTCDate(1)
          target.setUTCMonth(target.getUTCMonth() - months)
          target.setUTCDate(
            Math.min(
              day,
              new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate(),
            ),
          )
          const date = target.toISOString().slice(0, 10)
          while (anchor + 1 < i && report[anchor + 1].day <= date) anchor++
          if (anchor >= 0)
            excess.push((row.nav! / report[anchor].nav! - row.benchmark! / report[anchor].benchmark!) * 100)
        }
        excess.sort((a, b) => a - b)
        const mid = Math.floor(excess.length / 2)
        return {
          months,
          observations: excess.length,
          minimum: excess[0] ?? null,
          maximum: excess.at(-1) ?? null,
          winRate: excess.length ? (excess.filter((x) => x > 0).length / excess.length) * 100 : null,
          medianExcess: !excess.length
            ? null
            : excess.length % 2
              ? excess[mid]
              : (excess[mid - 1] + excess[mid]) / 2,
        }
      }),
      costs: [0, 5, 10].map((bps) => {
        let extraFees = 0,
          nav = 1
        for (let i = 1; i < account.snapshots.length; i++) {
          const s = account.snapshots[i],
            open = account.snapshots[i - 1].assets! - extraFees
          for (const t of s.trades) extraFees += round2(((t.amount ?? 0) * bps) / 10000) - (t.fee ?? 0)
          nav *= (s.assets! - extraFees - s.netFlow!) / open
        }
        return { bps, netReturn: (nav - 1) * 100 }
      }),
    }
  }
  const sampleStrategies: readonly SteadyStrategyRecord[] = [
    strategySummary(
      'quality',
      {
        name: (isEnglish ? 'Quality and momentum' : '质量与动量'),
        market: 'A股',
        universe: (isEnglish ? 'Sample universe' : '示例股票池'),
        factors: (isEnglish ? 'Quality and momentum weights' : '质量与动量加权'),
        weights: [
          { factor: (isEnglish ? 'Quality' : '质量'), weight: 60 },
          { factor: (isEnglish ? 'Momentum' : '动量'), weight: 40 },
        ],
        rebalanceDays: 18,
        holdings: 1,
        feeBps: 5,
      },
      sampleAccounts[1],
    ),
    strategySummary(
      'rotation',
      {
        name: (isEnglish ? 'ETF relative strength' : 'ETF 相对强弱'),
        market: 'ETF',
        universe: (isEnglish ? 'Broad-market ETFs' : '宽基 ETF 示例池'),
        factors: (isEnglish ? 'Relative strength' : '相对强弱'),
        rebalanceDays: 18,
        holdings: 1,
        feeBps: 5,
      },
      sampleAccounts[2],
    ),
  ]
  const sampleResearch: readonly SteadyResearchRound[] = [
    {
      id: 'base',
      title: (isEnglish ? 'Equal weight' : '等权基线'),
      date: '2026-03-16',
      status: '保留',
      hypothesis: (isEnglish ? 'Use equal weights as a common benchmark.' : '用等权组合作为统一比较基准。'),
      conclusion: (isEnglish ? 'Use the baseline to compare branches.' : '基线作为后续分支的对照。'),
    },
    {
      id: 'quality',
      parentId: 'base',
      title: (isEnglish ? 'Add quality' : '加入质量因子'),
      date: '2026-03-17',
      status: '保留',
      hypothesis: (isEnglish ? 'Does a quality screen reduce drawdown?' : '质量筛选能否降低组合回撤？'),
      conclusion: (isEnglish ? 'Holdout drawdown fell. Keep this branch.' : '留出期最大回撤收窄，保留该分支。'),
    },
    {
      id: 'cost',
      parentId: 'base',
      title: (isEnglish ? 'Increase turnover' : '提高换手频率'),
      date: '2026-03-18',
      status: '停止',
      hypothesis: (isEnglish ? 'Does more frequent rebalancing improve net returns?' : '提高调仓频率能否改善净收益？'),
      conclusion: (isEnglish ? 'Costs offset the gains.' : '费用抵消新增收益。'),
      stopCondition: (isEnglish ? 'Holdout net excess returns stalled for two rounds.' : '留出期净超额连续两轮未改善。'),
    },
    {
      id: 'verify',
      parentId: 'quality',
      title: (isEnglish ? 'Annual attribution review' : '年度归因复核'),
      date: '2026-03-19',
      status: '待验证',
      hypothesis: (isEnglish ? 'Check whether a few stocks drive excess returns.' : '核对超额是否集中在少数股票。'),
    },
  ].map((node, i) => ({
    ...node,
    status: node.status as SteadyResearchRound['status'],
    parameters: [
      { label: (isEnglish ? 'Data version' : '数据版本'), value: 'demo-v1' },
      { label: (isEnglish ? 'Train / validation / holdout' : '训练 / 验证 / 留出'), value: '2020–2022 / 2023 / 2024–2025' },
      { label: (isEnglish ? 'Rebalance interval' : '调仓间隔'), value: i === 2 ? (isEnglish ? '5 trading days' : '5 个交易日') : (isEnglish ? '20 trading days' : '20 个交易日') },
      { label: (isEnglish ? 'One-way cost' : '单边成本'), value: '5 bp' },
    ],
    events:
      i === 3
        ? [{ time: '09:30', stage: (isEnglish ? 'Set hypothesis' : '建立假设'), detail: (isEnglish ? 'Record the annual attribution question' : '登记待验证的年度归因问题') }]
        : [
            { time: '09:30', stage: (isEnglish ? 'Frozen parameters' : '冻结参数'), detail: (isEnglish ? 'Lock universe and data version' : '锁定股票池和数据版本') },
            { time: '09:35', stage: (isEnglish ? 'Complete backtest' : '完成回测'), detail: (isEnglish ? 'Generate out-of-sample results' : '生成样本外结果') },
            { time: '09:42', stage: (isEnglish ? 'Review' : '复核'), detail: node.conclusion! },
          ],
    verification:
      i === 3
        ? []
        : [2024, 2025].map((year, j) => ({
            year,
            returns: round2(8 + i * 1.2 - j),
            benchmark: 6 - j,
            rebalances: [0.4, 0.6].map((weight, k) => {
              const stocks = [
                { symbol: 'XH', points: round2((3 + i * 0.5) * weight) },
                { symbol: 'SL', points: round2((5 + i * 0.7 - j) * weight) },
              ]
              return {
                day: year + (k ? '-07-02' : '-01-03'),
                signalDay: year + (k ? '-07-01' : '-01-02'),
                points: round2(stocks.reduce((n, s) => n + s.points, 0)),
                stocks,
              }
            }),
            contributions: [
              { symbol: 'XH', points: round2(3 + i * 0.5) },
              { symbol: 'SL', points: round2(5 + i * 0.7 - j) },
            ],
          })),
  }))
  return { sampleBoard, sampleAccounts, sampleResearch, sampleExperiments, sampleStrategies }
}

const defaults = createInvestmentSample(false)
let english: typeof defaults | undefined
export function investmentSample(isEnglish: boolean) {
  return isEnglish ? (english ??= createInvestmentSample(true)) : defaults
}
export const { sampleBoard, sampleAccounts, sampleResearch, sampleExperiments, sampleStrategies } = defaults
