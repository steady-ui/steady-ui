import { GaugeChart } from '../charts/gauge-chart'
import { serviceHealthGauge, strategyRiskGauge } from './gauge-examples-data'
import { SteadyExampleStage } from './demo-stage'

export function GaugeChartExample() {
  return <SteadyExampleStage id="gauge-chart">
    <GaugeChart {...strategyRiskGauge} />
    <GaugeChart {...serviceHealthGauge} />
  </SteadyExampleStage>
}
