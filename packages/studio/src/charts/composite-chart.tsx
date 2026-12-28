import { useSteadyText } from '../tokens/locale'
import { SeriesChart as SeriesPlot } from './finance-series'
import { seriesPlotData, type ChartSeries, type SeriesChartProps } from './series-chart'

export type CompositeSeries<T> = ChartSeries<T> & {
  mark: 'bar' | 'line'
  axis?: 'left' | 'right'
}

export type CompositeChartProps<T> = Omit<SeriesChartProps<T>, 'series' | 'includeZero'> & {
  series: readonly CompositeSeries<T>[]
}

export function CompositeChart<T>(inputProps: CompositeChartProps<T>) {
  const translate = useSteadyText()
  const { data, xKey, series, title = translate('Combo chart', '柱线组合图'), ...context } = inputProps
  return <SeriesPlot {...context} title={title} composite {...seriesPlotData(data, xKey, series)} />
}
