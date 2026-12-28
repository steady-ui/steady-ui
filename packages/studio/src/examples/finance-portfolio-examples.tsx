import { SteadyExampleStage as Stage } from './demo-stage'
import { ValuationRangeDemo } from './numeric-examples'
import { chartExamples } from './finance-chart-examples-data'
import { SteadyAllocation, SteadyReturnAttribution, SteadyCorrelation, SteadyRiskReturn } from '../charts/finance-portfolio'

export function AllocationExample() {
  const { slug, props } = chartExamples.Allocation
  return <Stage id={slug}><SteadyAllocation {...props} sample /></Stage>
}

export function ReturnAttributionExample() {
  const { slug, props } = chartExamples.ReturnAttribution
  return <Stage id={slug}><SteadyReturnAttribution {...props} sample /></Stage>
}

export function CorrelationExample() {
  const { slug, props } = chartExamples.Correlation
  return <Stage id={slug}><SteadyCorrelation {...props} sample /></Stage>
}

export function RiskReturnExample() {
  const { slug, props } = chartExamples.RiskReturn
  return <Stage id={slug}><SteadyRiskReturn {...props} sample /></Stage>
}

export function ScatterChartExample() {
  return <Stage id="scatter-chart">
    <ValuationRangeDemo />
    <SteadyRiskReturn {...chartExamples.RiskReturn.props} sample />
  </Stage>
}
