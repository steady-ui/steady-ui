import { SteadyExampleStage } from './demo-stage'
import { holdingWeights } from './finance-chart-examples-data'
import { PieChart, DonutChart } from '../charts/sector-chart'

const total = holdingWeights.reduce((sum, asset) => sum + asset.value, 0)
const percent = new Intl.NumberFormat('zh-CN', { style: 'percent', maximumFractionDigits: 1 })

function HoldingsComparison({ id }: { id: string }) {
  return <SteadyExampleStage id={id}>
    <section className="cx-holding-sectors" aria-label="2025 年末示例组合">
      <h3>持仓占比</h3>
      <div className="cx-holding-plots">
        <figure><PieChart data={holdingWeights} label="持仓占比饼图" withLegend={false} /><figcaption>饼图</figcaption></figure>
        <figure><DonutChart data={holdingWeights} label="持仓占比环形图" chartLabel={holdingWeights.length + ' 类资产'} withLegend={false} /><figcaption>环形图</figcaption></figure>
      </div>
      <ul aria-label="两图共用的持仓占比">{holdingWeights.map(item => <li key={item.label}>
        <i aria-hidden="true" style={{ background: item.color }} />{item.label} <strong>{percent.format(item.value / total)}</strong>
      </li>)}</ul>
    </section>
  </SteadyExampleStage>
}

export function PieChartExample() { return <HoldingsComparison id="pie-chart" /> }
export function DonutChartExample() {
  return <SteadyExampleStage id="donut-chart">
    <DonutChart data={holdingWeights} label="持仓占比" variant="semi" roundCaps padAngle={3} chartLabel="持仓"
      formatValue={value => `${value} 万`} />
  </SteadyExampleStage>
}
