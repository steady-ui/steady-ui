import { numberFormat } from '../tokens/number-formats'
import { useSteadyConfig } from '../tokens/provider'
import { useSteadyText } from '../tokens/locale'
import { useId } from 'react'
import { partColors, sharesOf, shareText, type PartDatum } from './chart-proportions'
import './waffle-chart.css'

export type WaffleDatum = PartDatum
export type WaffleChartProps = {
  data: readonly WaffleDatum[]
  title?: string
  valueLabel?: string
  /** Dimensions are whole numbers from 1 to 40. */
  rows?: number
  columns?: number
}

const cellsPerSide = (count: number) => Number.isFinite(count) ? Math.max(1, Math.min(40, Math.trunc(count))) : 10

function allocateCells(shares: readonly number[], total: number) {
  const quotas = shares.map(share => share * total)
  const counts = quotas.map(Math.floor)
  const remaining = total - counts.reduce((sum, count) => sum + count, 0)
  const byRemainder = quotas.map((quota, i) => ({ i, remainder: quota - counts[i] }))
    .sort((a, b) => b.remainder - a.remainder || a.i - b.i)
  for (const { i } of byRemainder.slice(0, remaining)) counts[i]++
  return counts.flatMap((count, i) => Array<number>(count).fill(i))
}

export function WaffleChart(inputProps: WaffleChartProps) {
  const translate = useSteadyText()
  const { locale } = useSteadyConfig()
  const quantities = numberFormat(locale, 'value')
  const { data, title = translate('Waffle chart', '华夫图'), valueLabel = translate('Quantity', '数量'), rows = 10, columns = 10 } = inputProps
  const titleId = useId()
  const rowCount = cellsPerSide(rows), columnCount = cellsPerSide(columns)
  const items = data.map(({ label, value, color }, i) => ({
    label, value: value !== null && Number.isFinite(value) && value >= 0 ? value : null,
    color: color ?? partColors[i % partColors.length],
  }))
  const hasTotal = items.some(({ value }) => value !== null && value > 0)
  const shares = sharesOf(items.map(({ value }) => value ?? 0))
  const cellCount = rowCount * columnCount
  const cells = hasTotal ? allocateCells(shares, cellCount) : Array<number>(cellCount).fill(-1)

  return <figure className="cx-waffle" aria-labelledby={titleId}>
    <figcaption id={titleId}>{title}</figcaption>
    <div className="cx-waffle-body">
      <div className="cx-waffle-plot">
        <div className="cx-waffle-grid" aria-hidden="true"
          style={{ gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))`,
            width: Math.min(164, 164 * columnCount / rowCount), gap: Math.min(3, 20 / Math.max(rowCount, columnCount)) }}>
          {cells.map((category, i) => <span key={i} data-waffle-cell={category < 0 ? undefined : category}
            style={{ backgroundColor: items[category]?.color }} />)}
        </div>
        {!hasTotal && <span className="cx-waffle-empty">{translate('No proportions', '暂无占比数据')}</span>}
      </div>
      {items.length > 0 && <table aria-label={title + translate('Data table', '数据表')}>
        <thead><tr><th scope="col">{translate('Category', '类别')}</th><th scope="col">{valueLabel}</th><th scope="col">{translate('Weight', '占比')}</th></tr></thead>
        <tbody>{items.map(({ label, value, color }, i) => <tr key={i}>
          <th scope="row"><span className="cx-waffle-label"><i aria-hidden="true" style={{ backgroundColor: color }} />{label}</span></th>
          <td>{value === null ? '—' : quantities.format(value)}</td>
          <td>{value === null || !hasTotal ? '—' : value === 0 ? '0%' : shareText(shares[i], locale)}</td>
        </tr>)}</tbody>
      </table>}
    </div>
  </figure>
}
