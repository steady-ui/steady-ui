import { numberFormat } from '../tokens/number-formats'
import { useSteadyConfig } from '../tokens/provider'
import { useSteadyText } from '../tokens/locale'
import { useMemo } from 'react'
import { TreemapChart } from '../charts/treemap-chart'
import { signedPercent } from './stock-watchlist'

export type SteadyHeatmapStock = {
  symbol: string; name: string; sector: string; marketCap: number | null; changePercent: number | null
}
export function SteadyMarketHeatmap(inputProps: {
  stocks: readonly SteadyHeatmapStock[]; periodLabel?: string; currency?: string
  selectedSymbol?: string | null; onSelect: (symbol: string) => void
}) {
  const translate = useSteadyText()
  const { locale } = useSteadyConfig()
  const capFormat = numberFormat(locale, 'turnover')
  const { stocks, periodLabel = translate('Today', '当日'), currency = translate(' CNY', '元'), selectedSymbol, onSelect } = inputProps
  const data = useMemo(() => stocks.map(stock => ({
    id: stock.symbol, label: stock.name, group: stock.sector, weight: stock.marketCap, value: stock.changePercent,
  })), [stocks])
  return <TreemapChart data={data} title={translate('Market heatmap', "市场热力图")} subtitle={periodLabel + translate('Change · Area by market cap', '涨跌 · 面积按市值')}
    selectedId={selectedSymbol} onSelect={onSelect} groupLabel={translate('Sector', "行业")} idLabel={translate('Ticker', "代码")} weightLabel={translate('Market value', "市值")}
    valueLabel={periodLabel + translate(' change', '涨跌')} formatWeight={value => capFormat.format(value) + currency} formatValue={signedPercent}
    colorLimit={5} positiveColor="var(--cx-market-red)" negativeColor="var(--cx-market-teal)" emptyLabel={translate('No market cap data', "暂无有效市值数据")} />
}
