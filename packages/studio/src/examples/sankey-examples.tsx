import { SteadyExampleStage } from './demo-stage'
import { SankeyChart } from '../charts/sankey-chart'
import { conversionFlow, portfolioFlow } from './sankey-examples-data'

export function SankeyChartExample() {
  return <SteadyExampleStage id="sankey-chart">
    <SankeyChart {...portfolioFlow} />
    <SankeyChart {...conversionFlow} />
  </SteadyExampleStage>
}
