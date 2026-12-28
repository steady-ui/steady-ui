import { useSteadyConfig } from '../tokens/provider'
import { useSteadyText } from '../tokens/locale'
import { Axis, FinanceChart, bottom, extent, finite, left, numberText, palette, project, purple, right, top, valid } from './finance-chart'
import type { ChartContext, Column, FieldName, Value } from './finance-chart'
import type { ReactElement } from 'react'

export type ScatterPoint = { label: string; x: Value; y: Value; group?: string; size?: Value }
export type ScatterAxis = { label: string; unit?: string }
type PointProps = ChartContext & {
  data: readonly ScatterPoint[]
  xAxis: ScatterAxis
  yAxis: ScatterAxis
  sizeLabel?: string
  sizeUnit?: string
}

type NumericField<T> = ScatterAxis & { key: FieldName<T, Value | undefined> }
type RecordProps<T> = ChartContext & {
  data: readonly T[]
  labelKey: FieldName<T, string>
  groupKey?: FieldName<T, string | null | undefined>
  xAxis: NumericField<T>
  yAxis: NumericField<T>
  size?: NumericField<T>
}

export type ScatterChartProps<T = never> = [T] extends [never] ? PointProps : RecordProps<T>

function axisTitle(axis: ScatterAxis) {
  return axis.unit ? axis.label + ' (' + axis.unit + ')' : axis.label
}

export function ScatterChart<T>(props: RecordProps<T>): ReactElement
export function ScatterChart(props: PointProps): ReactElement
export function ScatterChart<T>(props: RecordProps<T> | PointProps) {
  if (!('labelKey' in props)) return <ScatterPlot {...props} />
  const { data, labelKey, groupKey, xAxis, yAxis, size, ...context } = props
  const points = data.map((row): ScatterPoint => {
    const group = groupKey === undefined ? undefined : row[groupKey]
    return {
      label: String(row[labelKey]),
      x: valid(row[xAxis.key]),
      y: valid(row[yAxis.key]),
      group: typeof group === 'string' ? group : undefined,
      size: size ? valid(row[size.key]) : undefined,
    }
  })
  return <ScatterPlot {...context} data={points} xAxis={xAxis} yAxis={yAxis}
    sizeLabel={size?.label} sizeUnit={size?.unit} />
}

function ScatterPlot(inputProps: PointProps) {
  const { locale } = useSteadyConfig()
  const translate = useSteadyText()
  const { data, xAxis, yAxis, sizeLabel = translate('Size', '大小'), sizeUnit, title = translate('Scatter plot', '散点图'), ...context } = inputProps
  const hasSizes = data.some(point => point.size !== undefined)
  const columns: Column[] = [xAxis, yAxis]
  if (hasSizes) columns.push({ label: sizeLabel, unit: sizeUnit })

  const groups = new Map<string, string>()
  let hasUngrouped = false
  let maxSize = 0
  const rows = data.map(point => {
    const valid = finite(point.x) && finite(point.y)
    const size = finite(point.size) && point.size >= 0 ? point.size : null
    if (valid && size !== null) maxSize = Math.max(maxSize, size)
    if (valid && !point.group) hasUngrouped = true
    if (valid && point.group && !groups.has(point.group)) {
      const i = groups.size
      groups.set(point.group, palette[i] ?? `hsl(${Math.round(i * 137.5) % 360} 55% 51%)`)
    }
    const values = valid ? [point.x, point.y] : [null, null]
    if (hasSizes) values.push(size)
    return { label: point.group ? point.label + ' · ' + point.group : point.label, values }
  })
  const xDomain = extent(rows.map(row => row.values[0]), true)
  const yDomain = extent(rows.map(row => row.values[1]), true)
  const insetX = hasSizes ? 16 : 6
  const yTop = hasSizes ? 18 : top
  const ungroupedColor = groups.size ? 'var(--cx-secondary)' : purple
  function points(width: number) {
    return rows.flatMap(({ values: [x, y, size] }, index) => {
      if (!finite(x) || !finite(y)) return []
      // Scale area to size, with a minimum visible mark for zero and tiny values.
      const radius = finite(size) ? Math.max(2, maxSize > 0 ? 12 * Math.sqrt(size / maxSize) : 0) : 4
      return [{ index, x: project(x, xDomain, left + insetX, right(width) - insetX),
        y: project(y, yDomain, bottom, yTop), radius, color: groups.get(data[index].group ?? '') ?? ungroupedColor }]
    })
  }
  const legend = (groups.size > 0 || hasSizes) && <div className="cx-fchart-legend" aria-label={translate('Legend', "图例")}>
    {Array.from(groups, ([name, color]) => <span key={name} className="cx-fchart-key"><i style={{ background: color }} />{name}</span>)}
    {groups.size > 0 && hasUngrouped && <span className="cx-fchart-key"><i style={{ background: ungroupedColor }} />{translate('Ungrouped', '未分组')}</span>}
    {hasSizes && <span className="cx-fchart-key">{translate('Bubble size ·', '气泡大小 ·')} {sizeLabel}{sizeUnit && ' (' + sizeUnit + ')'}</span>}
  </div>
  return <FinanceChart {...context} title={title} rows={rows} columns={columns} plottedColumns={2}
    initialIndex={rows.findIndex(row => finite(row.values[0]))} height={192} legend={legend}
    locate={(x, y, width) => {
      let best = 0, distance = Infinity
      for (const point of points(width)) {
        const d = (point.x - x) ** 2 + (point.y - y) ** 2
        if (d < distance) { distance = d; best = point.index }
      }
      return best
    }}>
    {({ width, active }) => <><Axis width={width} domain={yDomain} yTop={yTop} />
      {points(width).map(point => <g key={point.index} data-readout-anchor={active === point.index || undefined}>
        <circle cx={point.x} cy={point.y} r={point.radius + (active === point.index ? 6 : 3)} fill={point.color} opacity=".19" />
        <circle cx={point.x} cy={point.y} r={point.radius} fill={point.color} />
      </g>)}
      <g className="cx-fchart-axis"><text x={left} y="172">{numberText(xDomain[0], 2, locale)}{xAxis.unit}</text>
        <text x={right(width)} y="172" textAnchor="end">{numberText(xDomain[1], 2, locale)}{xAxis.unit}</text>
        <text x={left} y="186">{translate('Y axis', '纵轴')} {axisTitle(yAxis)}</text>
        <text x={right(width)} y="186" textAnchor="end">{translate('X axis', '横轴')} {axisTitle(xAxis)}</text></g></>}
  </FinanceChart>
}

export { ScatterChart as SteadyScatterChart }
