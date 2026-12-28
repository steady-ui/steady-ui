import { SteadyExampleStage } from './demo-stage'
import { SunburstChart } from '../charts/sunburst-chart'
import { featureBreakdown, portfolioBreakdown } from './sunburst-examples-data'

export function SunburstChartExample() {
  return <SteadyExampleStage id="sunburst-chart">
    <SunburstChart {...portfolioBreakdown} />
    <SunburstChart {...featureBreakdown} />
  </SteadyExampleStage>
}
