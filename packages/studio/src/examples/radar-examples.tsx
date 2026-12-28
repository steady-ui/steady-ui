import { RadarChart } from '../charts/radar-chart'
import { productCapabilities, strategyScores } from './radar-examples-data'
import { SteadyExampleStage } from './demo-stage'

export function RadarChartExample() {
  return <SteadyExampleStage id="radar-chart">
    <RadarChart {...strategyScores} />
    <RadarChart {...productCapabilities} />
  </SteadyExampleStage>
}
