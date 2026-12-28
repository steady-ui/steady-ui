import { useSteadyText } from '../tokens/locale'
import { blue, finite } from './finance-chart'
import { ScatterChart } from './scatter-chart'
import type { ChartContext, Value } from './finance-chart'
import { MatrixChart } from './finance-matrix'
import { RankedChart } from './finance-series'
import type { LabeledValue } from './finance-series'

export function SteadyAllocation(inputProps: ChartContext & { data: readonly LabeledValue[] }) {
  const translate = useSteadyText()
  const { data, title = translate('Allocation', '持仓配置'), ...context } = inputProps
  return <RankedChart {...context} title={title} data={data} metric={translate('Portfolio weight', "组合权重")} unit="%" color={blue} composition />
}
export function SteadyReturnAttribution(inputProps: ChartContext & { data: readonly LabeledValue[] }) {
  const translate = useSteadyText()
  const { data, title = translate('Return contribution', '收益贡献'), ...context } = inputProps
  return <RankedChart {...context} title={title} data={data} directional metric={translate('Return contribution', "收益贡献")} unit="pp" color={blue} />
}
export function SteadyCorrelation(inputProps: ChartContext & {
  labels: readonly string[]; values: readonly (readonly Value[])[]
}) {
  const translate = useSteadyText()
  const { labels, values, title = translate('Correlation matrix', '相关性矩阵'), ...context } = inputProps
  return <MatrixChart {...context} title={title} metric={translate('Correlation', "相关系数")} symmetricLimit={1}
    data={{ columns: labels, rows: labels.map((label, i) => ({ label, values: values[i] ?? [] })) }} />
}
export function SteadyRiskReturn(inputProps: ChartContext & {
  data: readonly { label: string; volatility: Value; annualReturn: Value }[]
}) {
  const translate = useSteadyText()
  const { data, title = translate('Risk and return', '风险收益散点'), ...context } = inputProps
  return <ScatterChart {...context} title={title}
    xAxis={{ label: translate('Annual volatility', '年化波动率'), unit: '%' }} yAxis={{ label: translate('Annual return', '年化收益率'), unit: '%' }}
    data={data.map(d => ({ label: d.label, x: finite(d.volatility) && d.volatility >= 0 ? d.volatility : null, y: d.annualReturn }))} />
}
