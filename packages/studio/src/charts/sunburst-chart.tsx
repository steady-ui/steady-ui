import { numberFormat } from '../tokens/number-formats'
import { useSteadyConfig } from '../tokens/provider'
import { useSteadyText } from '../tokens/locale'
import { useId, useState } from 'react'
import { partColors, shareText } from './chart-proportions'
import './sunburst-chart.css'

export type SunburstNode = {
  label: string
  color?: string
  /** Branch amounts are derived from their children. Supply value on leaves. */
  value?: number | null
  children?: readonly SunburstNode[]
}
export type SunburstChartProps = {
  data: readonly SunburstNode[]
  title?: string
  valueLabel?: string
  formatValue?: (value: number) => string
}

// Keep each subtree's total in units of its largest leaf so intermediate sums stay finite.
type Amount = { scale: number; units: number; value: number }
type ResolvedNode = {
  label: string
  color: string
  amount: Amount | null
  children: ResolvedNode[]
  share: number | null
}
type Slice = ResolvedNode & { key: string; depth: number; start: number; span: number; parentLabel?: string }

const center = 84
const inner = 27
const outer = 81

function resolveLevel(data: readonly SunburstNode[], parentColor?: string): { nodes: ResolvedNode[]; total: Amount | null } {
  const items = data.map((item, i) => {
    const color = item.color ?? parentColor ?? partColors[i % partColors.length]
    if (item.children?.length) {
      const { nodes, total } = resolveLevel(item.children, color)
      return { label: item.label, color, children: nodes, amount: total }
    }
    const value = item.value
    const amount = typeof value === 'number' && Number.isFinite(value) && value >= 0 ? { scale: value, units: 1, value } : null
    return { label: item.label, color, children: [], amount }
  })
  const scale = items.reduce((max, item) => Math.max(max, item.amount?.scale ?? 0), 0)
  const weights = items.map(({ amount }) => amount && scale > 0 ? amount.scale / scale * amount.units : 0)
  const units = weights.reduce((sum, weight) => sum + weight, 0)
  const value = items.reduce((sum, item) => sum + (item.amount?.value ?? 0), 0)
  return {
    nodes: items.map((item, i) => ({ ...item, share: item.amount && units > 0 ? weights[i] / units : null })),
    total: items.some(item => item.amount !== null) ? { scale, units, value } : null,
  }
}

function layout(nodes: readonly ResolvedNode[], origin = 0, width = 1, depth = 0, parent?: Pick<Slice, 'key' | 'label'>): Slice[] {
  let start = origin
  return nodes.flatMap((node, i) => {
    const span = width * (node.share ?? 0)
    const key = (parent?.key ?? '') + '/' + JSON.stringify([i, node.label])
    const slice = { ...node, key, depth, start, span, parentLabel: parent?.label }
    start += span
    return [slice, ...layout(node.children, slice.start, span, depth + 1, slice)]
  })
}

export function SunburstChart(inputProps: SunburstChartProps) {
  const translate = useSteadyText()
  const { locale } = useSteadyConfig()
  const quantity = numberFormat(locale, 'value')
  const { data, title = translate('Sunburst', '旭日图'), valueLabel = translate('Value', '数值'), formatValue = quantity.format } = inputProps
  const titleId = useId()
  const [selected, setSelected] = useState<string | null>(null)
  const slices = layout(resolveLevel(data).nodes)
  const drawable = slices.filter(slice => slice.span > 0)
  const active = drawable.some(slice => slice.key === selected) ? selected : null
  const levels = drawable.reduce((max, slice) => Math.max(max, slice.depth + 1), 1)
  const band = (outer - inner) / levels
  function select(key: string) {
    setSelected(current => current === key ? null : key)
  }
  return <figure className="cx-sunburst" aria-labelledby={titleId}>
    <figcaption id={titleId}>{title}</figcaption>
    <div className="cx-sunburst-body">
      {drawable.length ? <svg viewBox="0 0 168 168" aria-hidden="true" data-has-selection={active !== null || undefined}>
        <g transform={`translate(${center} ${center}) rotate(-90)`} fill="none" strokeWidth={band - Math.min(2, band * .15)}>
          {drawable.map(({ key, depth, start, span, color }) => {
            const gap = span < 1 ? Math.min(.004, span / 4) : 0
            return <circle key={key} data-sunburst-segment={depth} data-selected={key === active || undefined}
              r={inner + (depth + .5) * band} stroke={color} strokeOpacity={depth === 0 ? 1 : .75} pathLength="1"
              strokeDashoffset={-(start + gap / 2)} strokeDasharray={span < 1 ? `${span - gap} ${1 - span + gap}` : undefined}
              onClick={() => select(key)} />
          })}
        </g>
      </svg> : <p className="cx-sunburst-empty">{translate('No data to plot', '暂无可绘制数据')}</p>}
      {slices.length > 0 && <table aria-label={title + translate('Data table', '数据表')}>
        <thead><tr><th scope="col">{translate('Level', '层级')}</th><th scope="col">{valueLabel}</th><th scope="col">{translate('Share of parent', '占上一级')}</th></tr></thead>
        <tbody>{slices.map(({ key, label, color, depth, span, amount, share, parentLabel }) => {
          const value = amount?.value ?? null
          const swatch = <i aria-hidden="true" style={{ backgroundColor: color, opacity: depth === 0 ? 1 : .75 }} />
          const name = <>{swatch}{label}{parentLabel && <span className="cx-sunburst-sr">{translate(', parent ', '，上一级')} {parentLabel}</span>}</>
          return <tr key={key} data-depth={depth} data-selected={key === active || undefined}>
            <th scope="row"><span className="cx-sunburst-node" style={{ paddingInlineStart: Math.min(depth, 4) * 12 }}>
              {span > 0 ? <button type="button" aria-pressed={key === active} onClick={() => select(key)}>{name}</button> : <span>{name}</span>}
            </span></th>
            <td>{value === null ? '—' : Number.isFinite(value) ? formatValue(value) : translate('Out of range', '超出数值范围')}</td>
            <td>{share === null ? '—' : amount?.scale === 0 ? '0%' : shareText(share, locale)}</td>
          </tr>
        })}</tbody>
      </table>}
    </div>
  </figure>
}
