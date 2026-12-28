import { SteadyExampleStage as Stage } from './demo-stage'
import { chartExamples } from './finance-chart-examples-data'
import { SteadyEquityCurve, SteadyDrawdown, SteadyMonthlyReturns, SteadyReturnDistribution, SteadyFactorIC, SteadyQuantileReturns, SteadyFactorExposure, SteadyRollingVolatility, SteadyParameterHeatmap } from '../charts/finance-research'

export function EquityCurveExample() {
  const { slug, props } = chartExamples.EquityCurve
  return <Stage id={slug}><SteadyEquityCurve {...props} sample /></Stage>
}

export function DrawdownExample() {
  const { slug, props } = chartExamples.Drawdown
  return <Stage id={slug}><SteadyDrawdown {...props} sample /></Stage>
}

export function MonthlyReturnsExample() {
  const { slug, props } = chartExamples.MonthlyReturns
  return <Stage id={slug}><SteadyMonthlyReturns {...props} sample /></Stage>
}

export function ReturnDistributionExample() {
  const { slug, props } = chartExamples.ReturnDistribution
  return <Stage id={slug}><SteadyReturnDistribution {...props} sample /></Stage>
}

export function FactorICExample() {
  const { slug, props } = chartExamples.FactorIC
  return <Stage id={slug}><SteadyFactorIC {...props} sample /></Stage>
}

export function QuantileReturnsExample() {
  const { slug, props } = chartExamples.QuantileReturns
  return <Stage id={slug}><SteadyQuantileReturns {...props} sample /></Stage>
}

export function FactorExposureExample() {
  const { slug, props } = chartExamples.FactorExposure
  return <Stage id={slug}><SteadyFactorExposure {...props} sample /></Stage>
}

export function RollingVolatilityExample() {
  const { slug, props } = chartExamples.RollingVolatility
  return <Stage id={slug}><SteadyRollingVolatility {...props} sample /></Stage>
}

export function ParameterHeatmapExample() {
  const { slug, props } = chartExamples.ParameterHeatmap
  return <Stage id={slug}><SteadyParameterHeatmap {...props} sample /></Stage>
}
