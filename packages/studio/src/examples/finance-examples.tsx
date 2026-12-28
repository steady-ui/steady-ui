import { useState } from 'react'
import { SteadyExampleStage as Stage } from './demo-stage'
import { SteadyStockQuote, SteadyFinancialOverview } from '../charts/finance'
import type { SteadyQuotePeriod, SteadyFinancialMetric } from '../charts/finance'

// Fictional company and fixed illustrative values; no market-data request.
export const financeQuotePeriods: readonly SteadyQuotePeriod[] = [
  { id: 'day', label: '分时', points: [124.8, 125.4, 125.0, 126.2, 126.8, 126.1, 127.5, 127.0, 127.9, 128.2, 127.6, 128.6].map((value, i) => ({ value, time: i, label: `${9 + Math.floor((30 + i * 30) / 60)}:${(30 + i * 30) % 60 === 0 ? '00' : '30'}` })) },
  { id: 'month', label: '1 月', points: [118.4, 120.2, 119.6, 121.8, 120.5, 123.1, 122.4, 125.6, 124.3, 126.7, 125.4, 128.6].map((value, i) => ({ value, time: i, label: `11/${String(3 + i * 2).padStart(2, '0')}` })) },
  { id: 'year', label: '1 年', points: [96.2, 99.8, 103.2, 101.7, 108.6, 112.4, 109.8, 116.3, 119.2, 117.8, 123.4, 128.6].map((value, i) => ({ value, time: i, label: `${i + 1} 月` })) },
]
export const financeMetrics: readonly SteadyFinancialMetric[] = [
  { id: 'revenue', label: '营业收入', color: 'blue', value: 186.42, previousValue: 158.9, quarters: [38.62, 43.15, 48.37, 56.28].map((value, i) => ({ label: `Q${i + 1}`, value, previousValue: [34.3, 37.8, 40.1, 46.7][i] })) },
  { id: 'profit', label: '净利润', color: 'purple', value: 32.86, previousValue: 26.4, quarters: [5.42, 7.16, 9.28, 11].map((value, i) => ({ label: `Q${i + 1}`, value, previousValue: [4.36, 6.01, 7.34, 8.69][i] })) },
  { id: 'cash', label: '经营现金流', color: 'lime', value: 41.28, previousValue: 34.6, quarters: [7.18, 8.62, 10.34, 15.14].map((value, i) => ({ label: `Q${i + 1}`, value, previousValue: [6.1, 7.32, 8.64, 12.54][i] })) },
]
export function StockQuoteExample() {
  const [watched, setWatched] = useState(false)
  return <Stage id="stock-quote"><SteadyStockQuote name="星河科技" symbol="XH.TECH · 虚构标的" currency="CNY" asOf="示例时点 · 15:00" price={128.6} previousClose={125.42}
    periods={financeQuotePeriods} sample watched={watched} onWatchChange={setWatched}
    stats={[{ label: '今开', value: '124.80' }, { label: '最高', value: '128.60' }, { label: '最低', value: '124.80' }, { label: '成交额', value: '8.42 亿' }]} /></Stage>
}
export function FinancialOverviewExample() {
  return <Stage id="financial-overview"><SteadyFinancialOverview company="星河科技" period="2025 财年" unit="亿元" metrics={financeMetrics} sample sourceLabel="示例财报 · 单季度口径 · 全部为模拟数据" /></Stage>
}
