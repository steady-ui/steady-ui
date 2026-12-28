import { numberFormat } from '../tokens/number-formats'
import { useSteadyConfig } from '../tokens/provider'
import { useSteadyText } from '../tokens/locale'
import { useEffect, useId, useRef, useState } from 'react'
import { shareText } from './chart-proportions'
import { buildSankey, nodeWidth, plotHeight, type SankeyChartData } from './sankey-layout'
import './sankey-chart.css'

export type { SankeyChartData, SankeyLink, SankeyNode } from './sankey-layout'
export type SankeyChartProps = {
  data: SankeyChartData
  title?: string
  valueLabel?: string
  formatValue?: (value: number) => string
}

function fitLabel(label: string, width: number) {
  const chars = Array.from(label)
  let used = 0
  for (const [i, char] of chars.entries()) {
    used += char.charCodeAt(0) > 255 ? 11 : 7
    if (used > width) return i ? chars.slice(0, i - 1).join('') + '…' : ''
  }
  return label
}

export function SankeyChart(inputProps: SankeyChartProps) {
  const translate = useSteadyText()
  const { locale } = useSteadyConfig()
  const quantities = numberFormat(locale, 'value')
  const { data, title = translate('Sankey chart', '桑基图'), valueLabel = translate('Flow', '流量'), formatValue = quantities.format } = inputProps
  const titleId = useId()
  const plot = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(460)
  const [selected, setSelected] = useState<string | null>(null)
  useEffect(() => {
    if (!plot.current) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setWidth(Math.max(120, Math.round(entry.contentRect.width)))
    })
    observer.observe(plot.current)
    return () => observer.disconnect()
  }, [])

  const { flows, points, ribbons, cyclic, labelWidth, canvasWidth } = buildSankey(data, width)
  const rendered = new Set(ribbons.map(flow => flow.key))
  const active = selected && rendered.has(selected) ? selected : null
  const scrollable = canvasWidth > width
  const select = (key: string) => setSelected(current => current === key ? null : key)

  return <figure className="cx-sankey" aria-labelledby={titleId}>
    <figcaption id={titleId}>{title}</figcaption>
    <div className="cx-sankey-body">
      <div className="cx-sankey-plot" ref={plot} tabIndex={scrollable ? 0 : undefined}
        role={scrollable ? 'region' : undefined} aria-label={scrollable ? title + translate('Diagram', '图形') : undefined}>
        {ribbons.length ? <svg viewBox={`0 0 ${canvasWidth} ${plotHeight}`} style={{ minWidth: scrollable ? canvasWidth : undefined }} aria-hidden="true" data-has-selection={active !== null || undefined}>
          {ribbons.map(({ path, color, key, thickness }) => <path key={key} d={path} fill={color}
            data-sankey-band={thickness} data-selected={key === active || undefined} onClick={() => select(key)} />)}
          {points.map(node => <g key={node.id} className="cx-sankey-point">
            <rect x={node.x} y={node.y} width={nodeWidth} height={node.height} rx="1.5" fill={node.color} />
            <text x={node.x + nodeWidth / 2} y={node.y - 4} textAnchor="middle">{fitLabel(node.label, labelWidth)}</text>
          </g>)}
        </svg> : <p className="cx-sankey-empty">{cyclic ? translate('Cycle detected. Details are still available.', '流向包含循环，明细仍可查看') : translate('No data to plot', '暂无可绘制数据')}</p>}
      </div>
      {flows.length > 0 && <table aria-label={title + translate('Data table', '数据表')}>
        <thead><tr><th scope="col">{translate('Flows', '流向')}</th><th scope="col">{valueLabel}</th><th scope="col" title={translate('Share of total outflow from the source node', "占来源节点全部流出的比例")}>{translate('Outflow share', '流出占比')}</th></tr></thead>
        <tbody>{flows.map(({ key, source, target, color, value, share }) => {
          const route = <><i aria-hidden="true" style={{ background: color }} /><span>{source.label} → {target.label}</span></>
          return <tr key={key} data-selected={key === active || undefined}>
            <th scope="row">{rendered.has(key)
              ? <button className="cx-sankey-route" type="button" aria-pressed={key === active} onClick={() => select(key)}>{route}</button>
              : <span className="cx-sankey-route">{route}</span>}</th>
            <td>{value === null ? '—' : formatValue(value)}</td>
            <td>{share === null ? '—' : value === 0 ? '0%' : shareText(share, locale)}</td>
          </tr>
        })}</tbody>
      </table>}
    </div>
  </figure>
}
