import { numberFormat } from '../tokens/number-formats'
import { useSteadyConfig } from '../tokens/provider'
import { useSteadyText } from '../tokens/locale'
import { useChartHighlight } from './chart-highlight'
import './funnel-chart.css'

export type FunnelStage = { label: string; value: number | null; color?: string }
export type FunnelChartProps = {
  /** Stages in process order. Each conversion uses the immediately preceding count. */
  data: readonly FunnelStage[]
  label?: string
  valueLabel?: string
  color?: string
  formatValue?: (value: number) => string
  conversionMode?: 'step' | 'baseline' | 'both'
  orientation?: 'vertical' | 'horizontal'
}

const validCount = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0

function conversion(locale: string, value: number | null, previous?: number | null) {
  if (!validCount(value) || !validCount(previous) || previous === 0) return '—'
  const ratio = value / previous
  if (!Number.isFinite(ratio)) return '—'
  if (value > 0 && ratio < 0.001) return '<' + numberFormat(locale, 'percent').format(0.001)
  return numberFormat(locale, 'percent').format(ratio)
}

export function FunnelChart(inputProps: FunnelChartProps) {
  const translate = useSteadyText()
  const { locale } = useSteadyConfig()
  const quantities = numberFormat(locale, 'value')
  const { data, label = translate('Funnel', '漏斗图'), valueLabel = translate('Quantity', '数量'), color, formatValue = quantities.format,
  conversionMode = 'step', orientation = 'vertical' } = inputProps
  const highlight = useChartHighlight()
  const peak = data.reduce((max, step) => validCount(step.value) ? Math.max(max, step.value) : max, 0)
  const showStep = conversionMode !== 'baseline'
  const showBaseline = conversionMode !== 'step'
  const horizontal = orientation === 'horizontal'
  const stages = data.map(({ value, color: stageColor }, index) => {
    const next = data[index + 1]?.value
    const top = validCount(value) && peak > 0 ? value / peak * 50 : 0
    const bottom = validCount(next) && peak > 0 ? next / peak * 50 : top
    return { top, bottom, color: stageColor ?? color ?? 'currentColor' }
  })
  const table = <table className="cx-funnel-chart" onKeyDown={highlight.onEscape}>
    <caption>{label}</caption>
    <thead><tr><th scope="col">{translate('Stage', '阶段')}</th><th scope="col">{valueLabel}</th>{showStep && <th scope="col">{translate('Step conversion', '上步转化率')}</th>}{showBaseline && <th scope="col">{translate('Overall conversion', '总转化率')}</th>}</tr></thead>
    <tbody>{data.map(({ label: stage, value }, index) => {
      const { top, bottom, color } = stages[index]
      return <tr key={index} data-active={highlight.active === index || undefined} {...highlight.preview(index)} onClick={() => highlight.select(index)}>
        <th scope="row"><div className="cx-funnel-stage">
          <button type="button" className="cx-funnel-action" aria-pressed={highlight.locked === index}>{stage}</button>
          {!horizontal && <svg viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            {top > 0 && <polygon fill={color}
              points={`${50 - top},0 ${50 + top},0 ${50 + bottom},32 ${50 - bottom},32`} />}
          </svg>}
        </div></th>
        <td>{validCount(value) ? formatValue(value) : '—'}</td>
        {showStep && <td>{conversion(locale, value, data[index - 1]?.value)}</td>}
        {showBaseline && <td>{conversion(locale, value, data[0]?.value)}</td>}
      </tr>
    })}</tbody>
    {!data.length && <tfoot><tr><td colSpan={conversionMode === 'both' ? 4 : 3}>{translate('No stages', '暂无阶段数据')}</td></tr></tfoot>}
  </table>
  if (!horizontal || !stages.length) return table
  return <div className="cx-funnel-horizontal">
    <div className="cx-funnel-strip" onKeyDown={highlight.onEscape}>
      {stages.map(({ top, bottom, color }, i) => <button key={i} type="button" className="cx-funnel-action"
        aria-label={data[i].label} aria-pressed={highlight.locked === i} data-active={highlight.active === i || undefined}
        {...highlight.preview(i)} onClick={() => highlight.select(i)}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {top > 0 && <polygon fill={color} points={`0,${50 - top} 100,${50 - bottom} 100,${50 + bottom} 0,${50 + top}`} />}
        </svg>
      </button>)}
    </div>
    {table}
  </div>
}
