import { useSteadyText } from '../tokens/locale'
import { useMemo, useState, type CSSProperties } from 'react'
import { blue, finite, numberText, purple } from './finance-chart'
import { ChartReadout } from './chart-readout'
import { SteadyResourceCard, SteadyResourceCardHeader } from '../blocks/resource-card'
import '../blocks/market-studies.css'
import './finance.css'

export type TreemapItem = { id: string; label: string; group?: string; weight: number | null; value: number | null }
export type TreemapChartProps = {
  data: readonly TreemapItem[]
  title?: string
  subtitle?: string
  selectedId?: string | null
  onSelect?: (id: string) => void
  groupLabel?: string
  idLabel?: string
  weightLabel?: string
  valueLabel?: string
  formatWeight?: (value: number) => string
  formatValue?: (value: number | null) => string
  colorLimit?: number
  positiveColor?: string
  negativeColor?: string
  emptyLabel?: string
}

type Box = { x: number; y: number; width: number; height: number }
type Weighted<T> = { value: T; weight: number }

// Bisect the longest side near half the weight. Every leaf keeps its share of total area.
function partition<T>(items: Weighted<T>[], box: Box): { value: T; box: Box }[] {
  if (!items.length) return []
  if (items.length === 1) return [{ value: items[0].value, box }]
  const total = items.reduce((sum, item) => sum + item.weight, 0)
  let cut = 1, weight = items[0].weight
  while (cut < items.length - 1 && Math.abs(total / 2 - weight - items[cut].weight) < Math.abs(total / 2 - weight)) {
    weight += items[cut++].weight
  }
  const first = { ...box }, rest = { ...box }, share = weight / total
  if (box.width >= box.height) {
    first.width *= share; rest.x += first.width; rest.width -= first.width
  } else {
    first.height *= share; rest.y += first.height; rest.height -= first.height
  }
  return [...partition(items.slice(0, cut), first), ...partition(items.slice(cut), rest)]
}

function layoutTiles(data: readonly TreemapItem[], translate: ReturnType<typeof useSteadyText>) {
  const membersByGroup = new Map<string, Weighted<TreemapItem>[]>()
  for (const item of data) {
    if (!finite(item.weight) || item.weight <= 0) continue
    const group = item.group || translate('Uncategorized', '未分类')
    if (!membersByGroup.has(group)) membersByGroup.set(group, [])
    membersByGroup.get(group)!.push({ value: item, weight: item.weight })
  }
  const groups = Array.from(membersByGroup, ([name, members]) => ({
    value: { name, members: members.sort((a,b) => b.weight - a.weight) },
    weight: members.reduce((sum, item) => sum + item.weight, 0),
  })).sort((a,b) => b.weight - a.weight)
  const groupBoxes = partition(groups, { x: 0, y: 0, width: 100, height: 62 })
  const tiles = groupBoxes.flatMap(({ value, box }) =>
    partition(value.members, box).map((tile, index) => ({ ...tile, groupLabelText: index === 0 ? value.name : undefined })))
  return { tiles, groupBoxes }
}
function bounds(box: Box): CSSProperties {
  return { left:box.x+'%', top:box.y/62*100+'%', width:box.width+'%', height:box.height/62*100+'%' }
}
export function TreemapChart(inputProps: TreemapChartProps) {
  const translate = useSteadyText()
  const { data, title = translate('Treemap', '矩形树图'), subtitle, selectedId, onSelect,
  groupLabel = translate('Group', '分组'), idLabel = translate('ID', '标识'), weightLabel = translate('Weight', '权重'), valueLabel = translate('Value', '数值'),
  formatWeight = numberText, formatValue = numberText, colorLimit, positiveColor = blue, negativeColor = purple,
  emptyLabel = translate('No data to plot', '暂无可绘制数据'),
} = inputProps
  const [inspected, inspect] = useState<string | null>(null)
  const {tiles,groupBoxes} = useMemo(() => layoutTiles(data, translate),[data, translate])
  const scale = finite(colorLimit) && colorLimit > 0 ? colorLimit
    : tiles.reduce((max, { value }) => finite(value.value) ? Math.max(max, Math.abs(value.value)) : max, 0) || 1
  const tile = tiles.find(t => t.value.id === inspected)
  const current = tile?.value
  return <SteadyResourceCard className="cx-study cx-market-map cx-finance">
    <SteadyResourceCardHeader title={title} subtitle={subtitle} />
    {tiles.length ? <>
      <div className="cx-map-plot" onPointerLeave={() => inspect(null)} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) inspect(null) }}>
        {tiles.map(({ value, box, groupLabelText }) => {
          const change = value.value, sign = finite(change) ? Math.sign(change) : 0
          const hue = sign > 0 ? positiveColor : negativeColor
          const strength = 16 + 50 * Math.min(Math.abs(change ?? 0) / scale, 1)
          return <button type="button" key={value.id} aria-label={[value.group, value.label, value.id, weightLabel + ' ' + formatWeight(value.weight!), valueLabel + ' ' + formatValue(change)].join(' ')}
            data-readout-anchor={value.id === inspected || undefined} aria-pressed={selectedId !== undefined ? value.id === selectedId : undefined} onFocus={() => inspect(value.id)} onPointerEnter={() => inspect(value.id)}
            onClick={() => { inspect(value.id); onSelect?.(value.id) }} style={{ ...bounds(box),
              background: sign ? 'color-mix(in oklab,' + hue + ' ' + strength + '%,var(--cx-elevated))' : 'var(--cx-elevated)' }}>
            {groupLabelText && <small>{groupLabelText}</small>}<strong>{value.label}</strong><span>{formatValue(change)}</span>
          </button>
        })}
        {groupBoxes.map(({value,box}) => <i key={value.name} aria-hidden="true" className="cx-map-sector" style={bounds(box)} />)}
        {current && tile && <ChartReadout className="cx-map-reading" atStart={tile.box.x + tile.box.width / 2 >= 50}
          heading={current.label} onDismiss={() => inspect(null)} fields={[
            { label: groupLabel, value: current.group || translate('Uncategorized', '未分类') },
            { label: idLabel, value: current.id },
            { label: weightLabel, value: formatWeight(current.weight!) },
            { label: valueLabel, value: formatValue(current.value) },
          ]} />}
      </div>
    </> : <p className="cx-finance-empty">{emptyLabel}</p>}
  </SteadyResourceCard>
}
