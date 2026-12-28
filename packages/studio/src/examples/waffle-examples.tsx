import { SteadyExampleStage } from './demo-stage'
import { WaffleChart } from '../charts/waffle-chart'
import { planMix, strategyOutcomes } from './waffle-examples-data'

export function WaffleChartExample() {
  return <SteadyExampleStage id="waffle-chart">
    <WaffleChart {...strategyOutcomes} />
    <WaffleChart {...planMix} />
  </SteadyExampleStage>
}
