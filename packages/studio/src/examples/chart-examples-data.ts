export const genericChartExamples = {
  SeriesChart: {
    slug: 'series-chart', title: '多序列图', english: 'Series chart', file: 'series-chart.tsx',
    description: '以字段名指定横轴和数值序列，可混合折线、柱形和面积。',
    presets: ['equity-curve', 'drawdown', 'capital-flow', 'cash-flow', 'balance-sheet', 'profit-margins', 'macd', 'rsi', 'valuation-band', 'factor-ic', 'quantile-returns', 'rolling-volatility', 'seasonality'],
    props: { title: '订单与发货', xKey: 'week', series: [
      { key: 'orders', label: '下单', unit: '单', mark: 'bar' }, { key: 'shipped', label: '发货', unit: '单', mark: 'line' },
    ], data: [{ week: '第 1 周', orders: 54, shipped: 48 }, { week: '第 2 周', orders: 81, shipped: 72 },
      { week: '第 3 周', orders: 67, shipped: 70 }, { week: '第 4 周', orders: 94, shipped: 88 }] },
  },
  RankedChart: {
    slug: 'ranked-chart', title: '横向条形图', english: 'Ranked bar chart', file: 'finance-series.tsx',
    description: '按传入顺序比较类别，可显示正负值或百分比构成。',
    presets: ['allocation', 'return-attribution', 'sector-performance', 'revenue-mix', 'factor-exposure'],
    props: { title: '各渠道新增客户', metric: '新客户', unit: '人', data: [
      { label: '自然搜索', value: 86 }, { label: '活动', value: 64 }, { label: '推荐', value: 42 }, { label: '直接访问', value: 28 }] },
  },
  MatrixChart: {
    slug: 'matrix-chart', title: '矩阵热力图', english: 'Matrix heatmap', file: 'finance-matrix.tsx',
    description: '用行、列和值定义矩阵；可比较大小或区分正负。',
    presets: ['correlation', 'monthly-returns', 'parameter-heatmap'],
    props: { title: '各班次服务量', metric: '已处理', unit: '单', sequential: true, data: {
      columns: ['上午', '下午', '晚间'], rows: [{ label: '周一', values: [48, 71, 32] }, { label: '周二', values: [62, 80, null] },
        { label: '周三', values: [52, 64, 28] }, { label: '周四', values: [56, 74, 36] }] } },
  },
  HistogramChart: {
    slug: 'histogram-chart', title: '直方图', english: 'Histogram', file: 'histogram-chart.tsx',
    description: '将原始数值按指定的箱数统计频数，自动跳过缺失值。',
    presets: ['return-distribution'],
    props: { title: '订单处理用时', unit: '分钟', countLabel: '订单量', countUnit: '单', bins: 5,
      data: [4, 6, 7, 7, 8, 8, 9, 9, 9, 10, 12, 14, 16, 18] },
  },
  WaterfallChart: {
    slug: 'waterfall-chart', title: '瀑布图', english: 'Waterfall chart', file: 'waterfall-chart.tsx',
    description: '按顺序累计增减项，支持中间小计和重新指定总量。',
    presets: ['profit-bridge'],
    props: { title: '迭代需求变化', unit: '项', valueLabel: '需求数', totalLabel: '当前范围', data: [
      { label: '初始', kind: 'total', value: 32 }, { label: '新增', kind: 'change', value: 9 },
      { label: '延期', kind: 'change', value: -5 }, { label: '拆分', kind: 'change', value: 3 },
      { label: '期末', kind: 'total', value: 39 }] },
  },
  TreemapChart: {
    slug: 'treemap-chart', title: '矩形树图', english: 'Treemap', file: 'treemap-chart.tsx',
    description: '按组和权重分配面积，用另一个数值着色，支持选择和查值。',
    presets: ['market-heatmap'],
    props: { title: '产品线工时', subtitle: '面积按工时，颜色表示环比变化', weightLabel: '工时', valueLabel: '工时变化',
      data: [{ id: 'web', label: '网站', group: '产品', weight: 56, value: 8 },
        { id: 'app', label: '移动端', group: '产品', weight: 35, value: -4 },
        { id: 'data', label: '数据服务', group: '平台', weight: 48, value: 5 }, { id: 'infra', label: '基础设施', group: '平台', weight: 22, value: -2 }] },
  },
} as const
