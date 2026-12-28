import { SteadyExampleStage as Stage } from './demo-stage'
import { genericChartExamples as examples } from './chart-examples-data'
import { SeriesChart } from '../charts/series-chart'
import { RankedChart } from '../charts/finance-series'
import { MatrixChart } from '../charts/finance-matrix'
import { HistogramChart } from '../charts/histogram-chart'
import { WaterfallChart } from '../charts/waterfall-chart'
import { TreemapChart } from '../charts/treemap-chart'

export function SeriesChartExample() {
  return <Stage id={examples.SeriesChart.slug}>
    <SeriesChart {...examples.SeriesChart.props} />
    <SeriesChart title="分渠道净增" xKey="week" stacked curve="smooth" showDots
      data={[{ week: '一', direct: 6, referral: 4 }, { week: '二', direct: 8, referral: 3 },
        { week: '三', direct: -2, referral: null }, { week: '四', direct: -5, referral: -2 },
        { week: '五', direct: -1, referral: -3 }]}
      series={[{ key: 'direct', label: '直达', mark: 'area' }, { key: 'referral', label: '推荐', mark: 'area' }]} />
  </Stage>
}
export function RankedChartExample() {
  return <Stage id={examples.RankedChart.slug}><RankedChart {...examples.RankedChart.props} /></Stage>
}
export function MatrixChartExample() {
  return <Stage id={examples.MatrixChart.slug}><MatrixChart {...examples.MatrixChart.props} /></Stage>
}
export function HistogramChartExample() {
  return <Stage id={examples.HistogramChart.slug}><HistogramChart {...examples.HistogramChart.props} /></Stage>
}
export function WaterfallChartExample() {
  return <Stage id={examples.WaterfallChart.slug}><WaterfallChart {...examples.WaterfallChart.props} /></Stage>
}
export function TreemapChartExample() {
  return <Stage id={examples.TreemapChart.slug}><TreemapChart {...examples.TreemapChart.props} /></Stage>
}
