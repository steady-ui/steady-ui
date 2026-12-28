import { CompositeChart } from '../charts/composite-chart'
import { revenueGrowth, volumeClose } from './composite-examples-data'
import { SteadyExampleStage } from './demo-stage'

export function CompositeChartExample() {
  return <SteadyExampleStage id="composite-chart">
    <CompositeChart {...revenueGrowth} />
    <CompositeChart {...volumeClose} />
  </SteadyExampleStage>
}
