import { BulletChart } from '../charts/bullet-chart'
import { conversionGoal, strategyReturn } from './bullet-examples-data'
import { SteadyExampleStage } from './demo-stage'

export function BulletChartExample() {
  return <SteadyExampleStage id="bullet-chart">
    <BulletChart {...strategyReturn} />
    <BulletChart {...conversionGoal} />
  </SteadyExampleStage>
}
