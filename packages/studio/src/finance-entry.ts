// Public exports for financial components and their chart primitives.
export * from './charts-entry'
export * from './charts/finance'
export * from './charts/finance-market'
export * from './charts/finance-statements'
export * from './charts/finance-portfolio'
export * from './charts/finance-research'
export * from './blocks/earnings-events'
export * from './blocks/market-heatmap'
export * from './blocks/backtest-trades'
export * from './blocks/seasonality'
export type { ChartContext as SteadyFinanceChartContext } from './charts/finance-chart'
export type { LabeledValue as SteadyFinanceObservation } from './charts/finance-series'
export type { MatrixData as SteadyFinanceMatrix } from './charts/finance-matrix'
export { SteadyStockChart } from './blocks/stock-chart'
export type { SteadyStockChartProps } from './blocks/stock-chart'
export type { SteadyStockHistory } from './templates/stock-workspace-model'
export { SteadyStockWatchlist } from './blocks/stock-watchlist'
export type { SteadyWatchlistQuote } from './blocks/stock-watchlist'

export { SteadyPoolRanking, SteadyPoolTrend } from './blocks/investment-market'
export type { SteadyMarketPool, SteadyMarketBoardData, SteadyMarketRange } from './blocks/investment-market'
export { SteadyAccountOverview, SteadyPortfolioCalendar, SteadyPortfolioLedger } from './blocks/investment-portfolio'
export type { SteadyAccountSnapshot, SteadyAccountSeries, SteadyPosition, SteadyExecution } from './blocks/investment-portfolio'
export * from './blocks/investment-strategy'
export * from './blocks/investment-replay'
export * from './blocks/investment-report'
export * from './blocks/investment-research'

export {
  type SteadyPricePoint as PricePoint,
  type SteadyQuotePeriod as QuotePeriod,
  type SteadyStockQuoteProps as StockQuoteProps,
  type SteadyFinancialMetric as FinancialMetric,
  type SteadyFinancialOverviewProps as FinancialOverviewProps,
  SteadyStockQuote as StockQuote,
  SteadyFinancialOverview as FinancialOverview,
} from './charts/finance'
export {
  type SteadyCandle as Candle,
  SteadyCandlestick as Candlestick,
  SteadySectorPerformance as SectorPerformance,
  SteadyValuationBand as ValuationBand,
  SteadyCapitalFlow as CapitalFlow,
  SteadyMacd as Macd,
  SteadyRsi as Rsi,
  SteadyOrderDepth as OrderDepth,
} from './charts/finance-market'
export {
  type SteadyBridgeItem as BridgeItem,
  SteadyProfitBridge as ProfitBridge,
  SteadyCashFlow as CashFlow,
  SteadyBalanceSheet as BalanceSheet,
  SteadyRevenueMix as RevenueMix,
  SteadyProfitMargins as ProfitMargins,
} from './charts/finance-statements'
export {
  SteadyAllocation as Allocation,
  SteadyReturnAttribution as ReturnAttribution,
  SteadyCorrelation as Correlation,
  SteadyRiskReturn as RiskReturn,
} from './charts/finance-portfolio'
export {
  SteadyEquityCurve as EquityCurve,
  SteadyDrawdown as Drawdown,
  SteadyMonthlyReturns as MonthlyReturns,
  SteadyReturnDistribution as ReturnDistribution,
  SteadyFactorIC as FactorIC,
  SteadyQuantileReturns as QuantileReturns,
  SteadyFactorExposure as FactorExposure,
  SteadyRollingVolatility as RollingVolatility,
  SteadyParameterHeatmap as ParameterHeatmap,
} from './charts/finance-research'
export { type SteadyEarningsEvent as EarningsEvent, SteadyEarningsEvents as EarningsEvents } from './blocks/earnings-events'
export { type SteadyHeatmapStock as HeatmapStock, SteadyMarketHeatmap as MarketHeatmap } from './blocks/market-heatmap'
export {
  type SteadyBacktestTrade as BacktestTrade,
  type SteadyBacktestEquity as BacktestEquity,
  SteadyBacktestTrades as BacktestTrades,
} from './blocks/backtest-trades'
export { type SteadySeasonalPrice as SeasonalPrice, SteadySeasonality as Seasonality } from './blocks/seasonality'
export { type ChartContext as FinanceChartContext } from './charts/finance-chart'
export { type LabeledValue as FinanceObservation } from './charts/finance-series'
export { type MatrixData as FinanceMatrix } from './charts/finance-matrix'
export { SteadyStockChart as StockChart, type SteadyStockChartProps as StockChartProps } from './blocks/stock-chart'
export { type SteadyStockHistory as StockHistory } from './templates/stock-workspace-model'
export { SteadyStockWatchlist as StockWatchlist, type SteadyWatchlistQuote as WatchlistQuote } from './blocks/stock-watchlist'
export {
  SteadyPoolRanking as PoolRanking,
  SteadyPoolTrend as PoolTrend,
  type SteadyMarketPool as MarketPool,
  type SteadyMarketBoardData as MarketBoardData,
  type SteadyMarketRange as MarketRange,
} from './blocks/investment-market'
export {
  SteadyAccountOverview as AccountOverview,
  SteadyPortfolioCalendar as PortfolioCalendar,
  SteadyPortfolioLedger as PortfolioLedger,
  type SteadyAccountSnapshot as AccountSnapshot,
  type SteadyAccountSeries as AccountSeries,
  type SteadyPosition as Position,
  type SteadyExecution as Execution,
} from './blocks/investment-portfolio'
export {
  type SteadyStrategyConfig as StrategyConfig,
  type SteadyStrategyRecord as StrategyRecord,
  SteadyStrategyList as StrategyList,
  SteadyStrategyConfigEditor as StrategyConfigEditor,
  SteadyStrategyComparison as StrategyComparison,
} from './blocks/investment-strategy'
export {
  type SteadyStockSignal as StockSignal,
  type SteadyRebalanceRound as RebalanceRound,
  SteadySelectionEvidence as SelectionEvidence,
  SteadyRebalanceReplay as RebalanceReplay,
} from './blocks/investment-replay'
export { type SteadyReportDay as ReportDay, SteadyStrategyReport as StrategyReport } from './blocks/investment-report'
export { type SteadyResearchRound as ResearchRound, SteadyResearchCanvas as ResearchCanvas } from './blocks/investment-research'
