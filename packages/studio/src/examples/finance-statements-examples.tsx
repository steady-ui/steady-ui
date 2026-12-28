import { SteadyExampleStage as Stage } from './demo-stage'
import { chartExamples } from './finance-chart-examples-data'
import { SteadyProfitBridge, SteadyCashFlow, SteadyBalanceSheet, SteadyRevenueMix, SteadyProfitMargins } from '../charts/finance-statements'

export function ProfitBridgeExample() {
  const { slug, props } = chartExamples.ProfitBridge
  return <Stage id={slug}><SteadyProfitBridge {...props} sample /></Stage>
}

export function CashFlowExample() {
  const { slug, props } = chartExamples.CashFlow
  return <Stage id={slug}><SteadyCashFlow {...props} sample /></Stage>
}

export function BalanceSheetExample() {
  const { slug, props } = chartExamples.BalanceSheet
  return <Stage id={slug}><SteadyBalanceSheet {...props} sample /></Stage>
}

export function RevenueMixExample() {
  const { slug, props } = chartExamples.RevenueMix
  return <Stage id={slug}><SteadyRevenueMix {...props} sample /></Stage>
}

export function ProfitMarginsExample() {
  const { slug, props } = chartExamples.ProfitMargins
  return <Stage id={slug}><SteadyProfitMargins {...props} sample /></Stage>
}
