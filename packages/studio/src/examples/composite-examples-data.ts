export const revenueGrowth = {
  title: '营收与同比增速', xKey: 'quarter',
  series: [
    { key: 'revenue', label: '营收', mark: 'bar', unit: '亿元' },
    { key: 'growth', label: '同比增速', mark: 'line', axis: 'right', unit: '%' },
  ],
  data: [
    { quarter: 'Q1', revenue: 62, growth: -4 },
    { quarter: 'Q2', revenue: 78, growth: 8 },
    { quarter: 'Q3', revenue: 74, growth: 5 },
    { quarter: 'Q4', revenue: 100, growth: 16 },
  ],
} as const

export const volumeClose = {
  title: '成交量与收盘价', xKey: 'day',
  series: [
    { key: 'volume', label: '成交量', mark: 'bar', unit: '万手' },
    { key: 'close', label: '收盘价', mark: 'line', axis: 'right', unit: '元' },
  ],
  data: [
    { day: '11/23', volume: 24, close: 31.2 },
    { day: '11/24', volume: 36, close: 32.4 },
    { day: '11/25', volume: 28, close: 31.8 },
    { day: '11/26', volume: 20, close: 33.1 },
    { day: '11/27', volume: 32, close: 33.6 },
  ],
} as const
