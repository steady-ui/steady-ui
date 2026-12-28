import { SteadyExampleStage } from './demo-stage'
import { RadialBarChart } from '../charts/radial-bar-chart'
import { featureUsage, strategyAttainment } from './radial-bar-examples-data'

export function RadialBarChartExample() {
  return <SteadyExampleStage id="radial-bar-chart">
    <RadialBarChart {...strategyAttainment} />
    <RadialBarChart {...featureUsage} />
    <RadialBarChart title="目标达成" variant="semi" roundCaps centerLabel="本月"
      data={[{ label: '复核', value: 12, target: 16, unit: '项' }, { label: '完成', value: 6, max: 12, target: 8, unit: '项' }]} />
    <RadialBarChart title="睡眠评分" variant="segmented" data={[
      { label: '睡眠时长', value: 30, target: 40 },
      { label: '深度睡眠', value: 20, target: 35 },
      { label: '睡眠质量', value: 15, target: 25 },
    ]} />
  </SteadyExampleStage>
}
