import { SteadyExampleStage } from './demo-stage'
import { FunnelChart } from '../charts/funnel-chart'
import { stockScreen, userConversion } from './funnel-examples-data'

export function FunnelChartExample() {
  return <SteadyExampleStage id="funnel-chart">
    <FunnelChart {...stockScreen} />
    <FunnelChart {...userConversion} conversionMode="both" orientation="horizontal" />
  </SteadyExampleStage>
}
