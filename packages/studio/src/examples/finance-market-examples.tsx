import { SteadyExampleStage as Stage } from './demo-stage'
import { chartExamples } from './finance-chart-examples-data'
import { SteadyCandlestick, SteadySectorPerformance, SteadyCapitalFlow, SteadyValuationBand, SteadyMacd, SteadyRsi, SteadyOrderDepth } from '../charts/finance-market'

export function CandlestickExample() {
  const { slug, props } = chartExamples.Candlestick
  return <Stage id={slug}><SteadyCandlestick {...props} sample /></Stage>
}

export function SectorPerformanceExample() {
  const { slug, props } = chartExamples.SectorPerformance
  return <Stage id={slug}><SteadySectorPerformance {...props} sample /></Stage>
}

export function CapitalFlowExample() {
  const { slug, props } = chartExamples.CapitalFlow
  return <Stage id={slug}><SteadyCapitalFlow {...props} sample /></Stage>
}

export function ValuationBandExample() {
  const { slug, props } = chartExamples.ValuationBand
  return <Stage id={slug}><SteadyValuationBand {...props} sample /></Stage>
}

export function MacdExample() {
  const { slug, props } = chartExamples.Macd
  return <Stage id={slug}><SteadyMacd {...props} sample /></Stage>
}

export function RsiExample() {
  const { slug, props } = chartExamples.Rsi
  return <Stage id={slug}><SteadyRsi {...props} sample /></Stage>
}

export function OrderDepthExample() {
  const { slug, props } = chartExamples.OrderDepth
  return <Stage id={slug}><SteadyOrderDepth {...props} sample /></Stage>
}
