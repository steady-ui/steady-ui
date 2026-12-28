import type { SteadyCandle } from '../charts/finance-market'
import type { SteadyWatchlistQuote } from '../blocks/stock-watchlist'
import type { SteadyEarningsEvent } from '../blocks/earnings-events'

/** day is the exchange-local trading date, YYYY-MM-DD. The three series may be sparse or unordered. */
export type SteadyStockHistory = {
  symbol: string; name: string; currency?: string; volumeUnit?: string
  sector?: string; marketCap?: number | null; turnover?: number | null
  earnings?: readonly SteadyEarningsEvent[]
  candles: readonly (Omit<SteadyCandle, 'day' | 'label'> & { day: string })[]
  macd: readonly { day: string; dif: number | null; dea: number | null }[]
  rsi: readonly { day: string; value: number | null }[]
}

function indexSessions(stock: SteadyStockHistory) {
  const candles = new Map(stock.candles.map(d => [d.day, d]))
  const days = [...new Set([...candles.keys(), ...stock.macd.map(d => d.day), ...stock.rsi.map(d => d.day)])].sort()
  return { candles, days }
}

export function stockOverview(stock: SteadyStockHistory, { candles, days } = indexSessions(stock), isEnglish = false) {
  const prices = days.map(day => candles.get(day)?.close ?? null)
  const latestIndex = prices.map(Number.isFinite).lastIndexOf(true)
  const quote: SteadyWatchlistQuote = {
    symbol: stock.symbol, name: stock.name, price: prices[latestIndex] ?? null,
    previousClose: prices[latestIndex - 1] ?? null, closes: prices.slice(-24), turnover: stock.turnover,
  }
  return {
    quote, asOf: days[latestIndex], currency: stock.currency ?? (isEnglish ? 'CNY' : '元'), volumeUnit: stock.volumeUnit ?? (isEnglish ? '10k shares' : '万股'),
    sector: stock.sector ?? (isEnglish ? 'Uncategorized' : '未分类'), marketCap: stock.marketCap ?? null, earnings: stock.earnings ?? [],
  }
}

export function alignStock(stock: SteadyStockHistory, isEnglish = false) {
  const sessions = indexSessions(stock)
  const { candles, days } = sessions
  const macd = new Map(stock.macd.map(d => [d.day, d]))
  const rsi = new Map(stock.rsi.map(d => [d.day, d]))
  return {
    ...stockOverview(stock, sessions, isEnglish),
    candles: days.map(day => ({ ...(candles.get(day) ?? { open: null, high: null, low: null, close: null, volume: null }), day, label: day })),
    macd: days.map(day => ({ day, label: day, dif: macd.get(day)?.dif ?? null, dea: macd.get(day)?.dea ?? null })),
    rsi: days.map(day => ({ day, label: day, value: rsi.get(day)?.value ?? null })),
  }
}

