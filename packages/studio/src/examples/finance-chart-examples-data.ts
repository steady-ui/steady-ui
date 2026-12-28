// Deterministic, fictional observations shared by gallery previews and their copyable package examples.
const labels = ['01月','02月','03月','04月','05月','06月','07月','08月','09月','10月','11月','12月']
const sessions = ['11/02','11/03','11/04','11/05','11/06','11/09','11/10','11/11','11/12','11/13','11/16','11/17','11/18','11/19','11/20','11/23','11/24','11/25','11/26','11/27']
const closes = [117.8,119.4,118.1,120.6,121.3,120.7,119.2,121.6,124.8,124,122.4,123.9,125.2,124.6,126.8,125.1,124.7,126.4,127.8,128.6]
const round = (x: number) => Number(x.toFixed(3))
const named = (labels: readonly string[], values: readonly number[]) => labels.map((label,i) => ({ label, value: values[i] }))
export const holdingWeights = [
  { label: '股票', value: 48, color: '#547ac5' },
  { label: '国债', value: 23, color: '#399b9a' },
  { label: '信用债', value: 14, color: '#947ac5' },
  { label: '黄金', value: 9, color: '#ce9653' },
  { label: '现金', value: 6, color: '#83909f' },
]
const quarters = ['24Q1','24Q2','24Q3','24Q4','25Q1','25Q2','25Q3','25Q4']
const equity = [1,1.028,1.014,1.057,1.092,1.063,1.035,1.081,1.12,1.103,1.148,1.186]
const benchmark = [1,1.013,1.008,1.034,1.046,1.028,1.011,1.033,1.064,1.051,1.076,1.092]
const daily = [.28,-.43,.81,.14,-.27,.64,-1.12,.95,.37,-.56,.44,.12,-.21,.72,-.08,.9,-.34,.21,.56,-.19]
const market = '星河科技 · 2026 年 11 月', report = '星河科技 · 单季度 · 2024–2025'
const portfolio = '示例组合 · 2025 年末', strategy = '多因子策略 · 2025 年'
const sectors = ['信息技术','先进制造','消费服务','医疗健康','公用事业','基础材料']
const instruments = ['股票','国债','信用债','黄金','商品']
const dif = [-.4,-.24,.02,.18,.39,.27,.08,-.12,.12,.37,.46,.34,.52,.64,.58,.72,.59,.68,.83,.92]
const dea = [-.33,-.31,-.24,-.16,-.05,.02,.03,0,.02,.09,.16,.20,.26,.34,.39,.46,.49,.52,.59,.65]

export const valuationGrowth = {
  title: '估值与营收增长', subtitle: '按行业分组 · 2025 年末',
  labelKey: 'name', groupKey: 'sector',
  xAxis: { key: 'pe', label: '市盈率', unit: '倍' }, yAxis: { key: 'growth', label: '营收增长率', unit: '%' },
  size: { key: 'marketCap', label: '市值', unit: '亿元' },
  data: [
    { name: '星河软件', sector: '软件', pe: 38, growth: 26, marketCap: 420 },
    { name: '远山数据', sector: '软件', pe: 28, growth: 19, marketCap: 130 },
    { name: '东港精工', sector: '制造', pe: 17, growth: 9, marketCap: 280 },
    { name: '北辰装备', sector: '制造', pe: 12, growth: -5, marketCap: 85 },
    { name: '青禾零售', sector: '消费', pe: 23, growth: 5, marketCap: 360 },
    { name: '松林食品', sector: '消费', pe: 15, growth: 14, marketCap: 160 },
  ],
} as const

export const chartExamples = {
  Candlestick: { slug: 'candlestick', title: 'K 线与成交量', english: 'Candlestick and volume', group: 'market', description: '上方读取开高低收，下方对齐成交量。空心为上涨，实心为下跌，可指定均线窗口和涨跌配色。', props: {
    subtitle: market + ' · 日线', movingAverageWindow: 5, data: closes.map((close,i) => {
      const open = round((closes[i-1] ?? 116.9) + [.3,-.22,.08][i%3])
      return { label: sessions[i], open, close, high: round(Math.max(open,close)+.4+(i%3)*.17), low: round(Math.min(open,close)-.37-(i%4)*.14), volume: [48,66,54,82,94,62,75,97,133,102,77,85,96,80,121,93,84,102,116,109][i] }
    }) } },
  SectorPerformance: { slug: 'sector-performance', title: '板块涨跌幅', english: 'Sector performance', group: 'market', description: '按区间涨跌排序，在同一零点比较板块强弱。', props: {
    subtitle: '行业板块 · 本周涨跌', data: named(sectors,[4.28,3.16,1.42,-.64,.87,-2.14]) } },
  CapitalFlow: { slug: 'capital-flow', title: '资金净流入', english: 'Capital flow', group: 'market', description: '流入、流出以正金额传入。流出向下绘制，折线表示两者之差。', props: {
    subtitle: market + ' · 亿元', data: sessions.slice(0,10).map((label,i) => ({ label, inflow: [3.4,2.7,4.2,5.8,4.9,3.2,2.9,4.8,5.2,3.7][i], outflow: [2.1,3.3,2.9,3.6,5.2,3.8,3.4,3.1,3.7,2.8][i] })) } },
  ValuationBand: { slug: 'valuation-band', title: '估值区间', english: 'Valuation band', group: 'market', description: '比较当期市盈率与调用方提供的历史 25% 和 75% 分位。', props: {
    subtitle: '星河科技 · 滚动市盈率与近五年分位', data: labels.map((label,i) => ({ label, pe: [21,22.6,20.9,24.5,26.2,25.4,23.7,24.8,26.5,25.9,28.7,29.2][i], p25: round(18+i*.17), p75: round(27+i*.25) })) } },
  Macd: { slug: 'macd', title: 'MACD 指标', english: 'MACD', group: 'market', description: '比较 DIF、DEA 双线，柱值按 2 × (DIF − DEA) 绘制。', props: {
    subtitle: market + ' · 12 / 26 / 9', data: sessions.map((label,i) => ({ label, dif: dif[i], dea: dea[i] })) } },
  Rsi: { slug: 'rsi', title: '相对强弱指标', english: 'Relative strength index', group: 'market', description: '在 0–100 的固定尺度上查看 RSI，并标出 30 和 70 两条参考线。', props: {
    subtitle: market + ' · RSI (14)', data: named(sessions,[38,46,41,54,61,56,48,63,72,69,58,64,71,65,76,64,57,63,69,74]) } },
  OrderDepth: { slug: 'order-depth', title: '盘口深度', english: 'Order book depth', group: 'market', description: '聚合同价位挂单，按价格距离绘制两侧累计深度，读出各档累计买卖量。', props: {
    subtitle: '星河科技 · 11/27 14:30 快照', data: Array.from({ length: 12 }, (_,i) => ({ price: round(128.3+i*.05), size: [74,110,62,46,82,56,41,76,52,94,86,102][i], side: i<6 ? 'bid' as const : 'ask' as const })) } },

  ProfitBridge: { slug: 'profit-bridge', title: '利润瀑布', english: 'Profit bridge', group: 'statements', description: '按收入、成本、费用和税项逐步解释净利润。总计从零绘制，变动项从上一累计值起算。', props: {
    subtitle: '星河科技 · 2025 财年 · 亿元', data: [
      { label: '营业收入', kind: 'total', value: 186.42 }, { label: '营业成本', kind: 'change', value: -107.56 }, { label: '经营费用', kind: 'change', value: -33.28 }, { label: '其他净额', kind: 'change', value: -4.86 }, { label: '所得税', kind: 'change', value: -7.86 }, { label: '净利润', kind: 'total', value: 32.86 },
    ] } },
  CashFlow: { slug: 'cash-flow', title: '现金流量', english: 'Cash flow statement', group: 'statements', description: '从同一零基线比较经营、投资及筹资活动净现金流。', props: {
    subtitle: report + ' · 亿元', data: quarters.map((label,i) => ({ label, operating: [6.1,7.32,8.64,12.54,7.18,8.62,10.34,15.14][i], investing: [-4.8,-5.2,-6.1,-8.4,-5.2,-6.3,-7.2,-9.4][i], financing: [1.8,-1.2,2.6,-2.2,1.1,-1.8,2.2,-3.4][i] })) } },
  BalanceSheet: { slug: 'balance-sheet', title: '资产负债结构', english: 'Balance sheet', group: 'statements', description: '并排比较每个报告期末的资产、负债及所有者权益。', props: {
    subtitle: '星河科技 · 2025 年季末 · 亿元', data: quarters.slice(4).map((label,i) => ({ label, assets: [196,208,225,242][i], liabilities: [87,89,96,100][i], equity: [109,119,129,142][i] })) } },
  RevenueMix: { slug: 'revenue-mix', title: '营收构成', english: 'Revenue mix', group: 'statements', description: '按业务拆分营业收入，使用占总营收的百分比。', props: {
    subtitle: '星河科技 · 2025 财年 · 按业务', data: named(['企业软件','数据服务','基础设施','技术支持'],[46.2,28.4,17.8,7.6]) } },
  ProfitMargins: { slug: 'profit-margins', title: '盈利能力', english: 'Profit margins', group: 'statements', description: '在同一尺度比较毛利率、营业利润率与净利率。', props: {
    subtitle: report, data: quarters.map((label,i) => ({ label, gross: [38.6,39.2,39.7,40.4,40.6,41.4,42.1,43.4][i], operating: [17.3,18.6,20.1,21.4,18.5,20.5,22.9,23.6][i], net: [12.7,15.9,18.3,18.6,14,16.6,19.2,19.5][i] })) } },

  Allocation: { slug: 'allocation', title: '持仓配置', english: 'Portfolio allocation', group: 'portfolio', description: '在 0–100% 共同尺度上比较多头组合各资产权重。', props: {
    subtitle: portfolio + ' · 多头资产', data: holdingWeights.map(({ label, value }) => ({ label, value })) } },
  ReturnAttribution: { slug: 'return-attribution', title: '收益贡献', english: 'Return attribution', group: 'portfolio', description: '用百分点比较各板块对组合区间收益的正负贡献。', props: {
    subtitle: '示例组合 · 第四季度 · 百分点', data: named(sectors,[2.84,1.76,.92,-.72,.38,-.54]) } },
  Correlation: { slug: 'correlation', title: '相关性矩阵', english: 'Correlation matrix', group: 'portfolio', description: '在 −1 到 +1 的共同色阶上比较资产两两相关性。缺失值显示斜纹。', props: {
    subtitle: portfolio + ' · 日收益 Pearson 相关', labels: instruments, values: [[1,-.24,.12,.06,.48],[-.24,1,.64,.28,-.19],[.12,.64,1,.17,.08],[.06,.28,.17,1,.31],[.48,-.19,.08,.31,1]] } },
  RiskReturn: { slug: 'risk-return', title: '风险收益散点', english: 'Risk and return', group: 'portfolio', description: '横轴为年化波动率，纵轴为年化收益率。移动到散点附近查看对应资产。', props: {
    subtitle: portfolio + ' · 年化口径', data: named([...instruments,'现金'],[16.4,3.6,4.8,12.2,17.8,.6]).map((d,i) => ({ label: d.label, volatility: d.value, annualReturn: [12.6,3.1,4.7,9.2,-2.4,1.8][i] })) } },

  EquityCurve: { slug: 'equity-curve', title: '策略与基准净值', english: 'Equity curve', group: 'research', description: '以同一基期比较策略和基准净值，保留缺失观测造成的断点。', props: {
    subtitle: strategy + ' · 首期净值 1', data: labels.map((label,i) => ({ label, strategy: equity[i], benchmark: benchmark[i] })) } },
  Drawdown: { slug: 'drawdown', title: '策略回撤', english: 'Drawdown', group: 'research', description: '从净值计算距此前已观测峰值的跌幅，恢复新高时回到零。', props: { subtitle: strategy + ' · 月末观测', data: named(labels,equity) } },
  MonthlyReturns: { slug: 'monthly-returns', title: '月度收益日历', english: 'Monthly returns', group: 'research', description: '按年和月比较百分比收益。未观测月份保持空缺。', props: {
    subtitle: '多因子策略 · 月度收益率 (%)', data: [{ year: 2023, months: [1.8,-.7,2.4,.3,-1.2,1.6,2.1,-.6,1.2,1.4,-.8,2.7] },{ year: 2024, months: [-1.2,3.1,.7,2.4,-.9,1.6,.8,-1.1,2.3,.7,1.9,-.6] },
      { year: 2025, months: equity.map((v,i) => i === 0 ? null : round((v/equity[i-1]-1)*100)) }] } },
  ReturnDistribution: { slug: 'return-distribution', title: '收益分布', english: 'Return distribution', group: 'research', description: '将有效收益率放入等宽区间。左闭右开，最后一档包含最高值。', props: {
    subtitle: '多因子策略 · 60 个交易日 · 日收益率 (%)', bins: 9, returns: [...daily, ...daily.map(v => round(v*.68+.13)), ...daily.map(v => round(v*1.24-.09))] } },
  FactorIC: { slug: 'factor-ic', title: '因子 Rank IC', english: 'Factor rank IC', group: 'research', description: '比较各期秩相关系数与滚动均值。只有窗口内观测完整时才显示均线。', props: {
    subtitle: '质量因子 · 下一期收益 · 月度截面', window: 3, data: named(labels,[.036,.054,.028,-.018,.063,.072,.038,.024,-.012,.046,.061,.052]) } },
  QuantileReturns: { slug: 'quantile-returns', title: '因子分组收益', english: 'Quantile returns', group: 'research', description: '按因子值从低到高排列分组，比较同一持有期的组内平均收益率。', props: {
    subtitle: '质量因子 · 低分组 → 高分组 · 次月收益', data: named(['Q1','Q2','Q3','Q4','Q5'],[-.48,.22,.76,1.06,1.84]) } },
  FactorExposure: { slug: 'factor-exposure', title: '风格因子暴露', english: 'Factor exposure', group: 'research', description: '比较组合相对基准的正负标准化暴露。', props: {
    subtitle: '多因子策略 · 相对基准 · 标准差单位', data: named(['价值','动量','质量','规模','低波动','流动性'],[.48,.76,.62,-.37,.21,-.46]) } },
  RollingVolatility: { slug: 'rolling-volatility', title: '滚动年化波动率', english: 'Rolling volatility', group: 'research', description: '从周期收益率计算样本标准差并年化。窗口和每年观测期数由调用方设置。', props: {
    subtitle: '多因子策略 · 5 日窗口 · 每年 252 期', window: 5, periodsPerYear: 252, data: named(sessions,daily) } },
  ParameterHeatmap: { slug: 'parameter-heatmap', title: '参数敏感性', english: 'Parameter sensitivity', group: 'research', description: '逐格比较两个参数在同一评估指标下的实验结果。', props: {
    subtitle: '质量策略 · 回看窗口 × 持有期', metric: '夏普比率',
    data: { columns: ['5日','10日','15日','20日','30日'], rows: [
      { label: '20日', values: [.62,.78,.86,.74,.58] }, { label: '40日', values: [.74,.96,1.12,.98,.76] }, { label: '60日', values: [.81,1.09,1.26,1.17,.92] },
      { label: '90日', values: [.72,.98,1.14,1.06,.88] }, { label: '120日', values: [.64,.83,.96,.94,null] },
    ] } } },
} as const

