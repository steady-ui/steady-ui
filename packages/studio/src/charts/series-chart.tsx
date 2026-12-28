import { useSteadyText } from '../tokens/locale'
import { finite, palette, type ChartContext, type Column, type FieldName } from './finance-chart'
import { SeriesChart as SeriesPlot, type SeriesAnnotations, type SeriesCurve } from './finance-series'

export type { SeriesCurve } from './finance-series'

export type ChartSeries<T> = Pick<Column, 'label' | 'unit' | 'digits' | 'mark' | 'color' | 'dashed'> & {
  key: FieldName<T, number | null | undefined>
  curve?: SeriesCurve
}
export type SeriesChartProps<T> = ChartContext & SeriesAnnotations & {
  data: readonly T[]
  xKey: FieldName<T, string | number>
  series: readonly ChartSeries<T>[]
  includeZero?: boolean
  stacked?: boolean
  middle?: boolean
  curve?: SeriesCurve
  domain?: [number, number]
  height?: number
  showDots?: boolean
  onPointClick?: (row: T, index: number) => void
}

export function seriesPlotData<T, S extends ChartSeries<T>>(data: readonly T[], xKey: SeriesChartProps<T>['xKey'], series: readonly S[]) {
  const rows = data.map(row => {
    const label = String(row[xKey])
    return { label, day: label, source: row, values: series.map(({ key }) => {
      const value = row[key]
      return finite(value) ? value : null
    }) }
  })
  const columns = series.map((column, i) => ({ ...column, color: column.color ?? palette[i % palette.length] }))
  return { rows, series: columns }
}

/** Each row occupies one equally spaced category on the horizontal axis. */
export function SeriesChart<T>(inputProps: SeriesChartProps<T>) {
  const translate = useSteadyText()
  const { data, xKey, series, title = translate('Time series', '序列图'), yUnit, ...context } = inputProps
  const sharedUnit = series[0]?.unit
  const unit = yUnit ?? (series.every(column => column.unit === sharedUnit) ? sharedUnit : undefined)
  return <SeriesPlot {...context} title={title} yUnit={unit} {...seriesPlotData(data, xKey, series)} />
}
