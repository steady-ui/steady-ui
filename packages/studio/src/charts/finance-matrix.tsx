import { useSteadyConfig } from '../tokens/provider'
import { useSteadyText } from '../tokens/locale'
import { useLayoutEffect, useRef } from 'react'
import { FinanceChart, blue, changeColor, clamp, finite, gain, loss, numberText, purple, valid } from './finance-chart'
import type { ChartContext, Value } from './finance-chart'

export type MatrixData = { columns: readonly string[]; rows: readonly { label: string; values: readonly Value[] }[] }

// Measure the rendered SVG font so wide desktops and compact previews use the same fit rule.
function MatrixLabels({ rows, cols, margin, header, band, step, suffix }: {
  rows: readonly { values: readonly Value[] }[]; cols: number; margin: number; header: number
  band: number; step: number; suffix: string
}) {
  const { locale } = useSteadyConfig()
  const group = useRef<SVGGElement>(null)
  useLayoutEffect(() => {
    function fit() {
      for (const label of group.current?.querySelectorAll('text') ?? []) {
        label.style.visibility = label.getComputedTextLength() + 5 <= step - 3 ? 'visible' : 'hidden'
      }
    }
    fit()
    document.fonts?.addEventListener('loadingdone', fit)
    return () => document.fonts?.removeEventListener('loadingdone', fit)
  }, [rows, step, suffix, locale])
  return <g ref={group} className="cx-fchart-cell" textAnchor="middle" pointerEvents="none">
    {rows.map((r, i) => <text key={i} className="cx-fchart-cell" x={margin + (i % cols + .5) * step - .5}
      y={header + (Math.floor(i / cols) + .5) * band + 3}>
      {numberText(r.values[0], 2, locale)}{finite(r.values[0]) && suffix}
    </text>)}
  </g>
}

export type MatrixChartProps = ChartContext & {
  data: MatrixData
  metric: string
  unit?: string
  symmetricLimit?: number
  sequential?: boolean
  directional?: boolean
  showValues?: boolean
  zeroNeutral?: boolean
  positiveColor?: string
  negativeColor?: string
}

/** Signed cells keep zero neutral. Empty and invalid observations remain explicitly missing. */
export function MatrixChart(inputProps: MatrixChartProps) {
  const translate = useSteadyText()
  const { data, title = translate('Matrix heatmap', '矩阵热力图'), metric, unit = '', symmetricLimit, sequential, directional,
  showValues = true, zeroNeutral = false,
  positiveColor = directional ? gain : blue, negativeColor = directional ? loss : purple, ...context } = inputProps
  const cols = data.columns.length, count = data.rows.length
  const rows = data.rows.flatMap(r => data.columns.map((c, i) => {
    const v = valid(r.values[i])
    return { label: r.label + ' · ' + c, values: [v !== null && symmetricLimit !== undefined && Math.abs(v) > symmetricLimit ? null : v] }
  }))
  let magnitude = 0, low = Infinity, high = -Infinity
  for (const r of rows) if (finite(r.values[0])) {
    const v = r.values[0]; magnitude = Math.max(magnitude, Math.abs(v)); low = Math.min(low, v); high = Math.max(high, v)
  }
  const limit = symmetricLimit ?? (magnitude || 1)
  const band = 32, margin = 68, header = 22
  const cell = (w: number) => (w-margin)/cols
  const neutralZeroFill = 'light-dark(rgb(0 0 0 / .045), rgb(255 255 255 / .06))'
  const darkRange = showValues ? 36 : 56
  const swatchFill = (weight: number) => {
    if (zeroNeutral && weight === 0) return neutralZeroFill
    const mix = (range: number) => `color-mix(in oklab, ${positiveColor} ${8 + weight * range}%, var(--cx-elevated))`
    return `light-dark(${mix(64)}, ${mix(darkRange)})`
  }
  const legend = sequential ? (
    <div className="cx-fchart-legend">
      <span className="cx-fchart-scale" aria-label={translate('Color scale, low to high', "色阶从低到高")}>
        <span>{translate('Low', '低')}</span>
        {[0, 0.25, 0.5, 0.75, 1].map((w, idx) => (
          <i key={idx} style={{ background: swatchFill(w) }} />
        ))}
        <span>{translate('High', '高')}</span>
      </span>
    </div>
  ) : (
    <div className="cx-fchart-legend">
      {[[negativeColor, translate('Negative', '负值')], [positiveColor, translate('Positive', '正值')]].map(([color, label]) => (
        <span className="cx-fchart-key" key={label}><i style={{ background: color }} />{label}</span>
      ))}
    </div>
  )
  return <FinanceChart {...context} title={title} columns={[{ label: metric, unit }]} rows={rows} initialIndex={0} gridColumns={cols}
    legend={legend} height={header + band * count + 4} locate={(x,y,w) =>
      clamp(Math.floor((y - header) / band), count - 1) * cols + clamp(Math.floor((x-margin) / cell(w)), cols - 1)}>
    {({ width, active, uid }) => {
      const step = cell(width)
      const columnStride = Math.max(1, Math.ceil(Math.min(72, Math.max(23, ...data.columns.map(c => c.length * 11 + 4))) / step))
      return <>
        <defs><pattern id={uid + '-missing'} width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 5L5 0" stroke="var(--cx-border)" /></pattern></defs>
        {data.columns.map((c,i) => i % columnStride === 0 && <text className="cx-fchart-label" key={i} textAnchor="middle" x={margin + (i+.5)*step} y="14">{c}</text>)}
        {data.rows.map((r,i) => <text className="cx-fchart-label" key={i} x="0" y={header + (i+.5)*band+4}>{r.label.length > 5 ? r.label.slice(0,4) + '…' : r.label}</text>)}
        {rows.map((r,i) => {
          const v = r.values[0], x = margin + (i % cols)*step, y = header + Math.floor(i/cols)*band
          const isZeroNeutral = zeroNeutral && finite(v) && v === 0
          const weight = !finite(v) ? 0 : sequential ? (high === low ? .5 : (v-low)/(high-low)) : (limit > 0 ? Math.abs(v)/limit : 0)
          const tone = directional && v === 0 ? changeColor(0) : !sequential && finite(v) && v < 0 ? negativeColor : positiveColor
          // Use a lower tint ceiling when labels sit on dark cells so light numerals stay legible.
          const mix = (range: number) => `color-mix(in oklab, ${tone} ${8 + weight * range}%, var(--cx-elevated))`
          const fill = !finite(v) ? `url(#${uid}-missing)` : isZeroNeutral ? neutralZeroFill : `light-dark(${mix(64)}, ${mix(darkRange)})`
          return <g key={i}>
            <rect data-readout-anchor={active === i || undefined} x={x+1} y={y+1} width={Math.max(1,step-3)} height={band-3} rx="4"
              fill={fill}
              stroke={active === i ? 'var(--cx-ink)' : 'none'} strokeWidth="1.5" />
          </g>
        })}
        {showValues && <MatrixLabels rows={rows} cols={cols} margin={margin} header={header} band={band} step={step} suffix={directional ? unit : ''} />}
      </>
    }}
  </FinanceChart>
}

