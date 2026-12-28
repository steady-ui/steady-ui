import { useSteadyText } from '../tokens/locale'
import { blue, gain, lime, loss, purple } from './finance-chart'
import type { ChartContext, Value } from './finance-chart'
import { RankedChart, type LabeledValue } from './finance-series'
import { SeriesChart } from './series-chart'

import { WaterfallChart, type WaterfallItem } from './waterfall-chart'

export type SteadyBridgeItem = WaterfallItem
export function SteadyProfitBridge(inputProps: ChartContext & { data: readonly SteadyBridgeItem[]; unit?: string }) {
  const translate = useSteadyText()
  const { data, unit = translate(' CNY 100m', '亿元'), title = translate('Profit waterfall', '利润瀑布'), ...context } = inputProps
  return <WaterfallChart {...context} title={title} data={data} unit={unit} valueLabel={translate('Amount', "项目金额")} positiveColor={gain} negativeColor={loss} />
}

export function SteadyCashFlow(inputProps: ChartContext & {
  unit?: string; data: readonly { label: string; operating: Value; investing: Value; financing: Value }[]
}) {
  const translate = useSteadyText()
  const { data, unit = translate(' CNY 100m', '亿元'), title = translate('Cash flow', '现金流量'), ...context } = inputProps
  return <SeriesChart {...context} title={title} data={data} xKey="label"
    series={[{ key: 'operating', label: translate('Operating', '经营'), unit, color: blue, mark: 'bar' }, { key: 'investing', label: translate('Investing', '投资'), unit, color: purple, mark: 'bar' }, { key: 'financing', label: translate('Financing', '筹资'), unit, color: lime, mark: 'bar' }]} />
}

export function SteadyBalanceSheet(inputProps: ChartContext & {
  unit?: string; data: readonly { label: string; assets: Value; liabilities: Value; equity: Value }[]
}) {
  const translate = useSteadyText()
  const { data, unit = translate(' CNY 100m', '亿元'), title = translate('Balance sheet', '资产负债结构'), ...context } = inputProps
  return <SeriesChart {...context} title={title} data={data} xKey="label"
    series={[{ key: 'assets', label: translate('Assets', '资产'), unit, color: blue, mark: 'bar' }, { key: 'liabilities', label: translate('Liabilities', '负债'), unit, color: purple, mark: 'bar' }, { key: 'equity', label: translate('Equity', '权益'), unit, color: lime, mark: 'bar' }]} />
}

export function SteadyRevenueMix(inputProps: ChartContext & { data: readonly LabeledValue[] }) {
  const translate = useSteadyText()
  const { data, title = translate('Revenue mix', '营收构成'), ...context } = inputProps
  return <RankedChart {...context} title={title} data={data} metric={translate('Revenue share', "营收占比")} unit="%" color={purple} composition />
}

export function SteadyProfitMargins(inputProps: ChartContext & {
  data: readonly { label: string; gross: Value; operating: Value; net: Value }[]
}) {
  const translate = useSteadyText()
  const { data, title = translate('Profitability', '盈利能力'), ...context } = inputProps
  return <SeriesChart {...context} title={title} data={data} xKey="label"
    series={[{ key: 'gross', label: translate('Gross margin', '毛利率'), unit: '%', color: blue }, { key: 'operating', label: translate('Operating margin', '营业利润率'), unit: '%', color: purple }, { key: 'net', label: translate('Net margin', '净利率'), unit: '%', color: lime, dashed: true }]} />
}

