import { useSteadyText } from '../tokens/locale'
import { finite, numberText } from '../charts/finance-chart'
import { SteadyResourceCard, SteadyResourceCardHeader } from './resource-card'
import './market-studies.css'

/** Exchange-local disclosure date, independent of the fiscal period being reported. */
export type SteadyEarningsEvent = {
  disclosureDay: string; reportPeriod: string; estimateEps: number | null; actualEps: number | null
}
export function SteadyEarningsEvents(inputProps: {
  events: readonly SteadyEarningsEvent[]; asOf: string; currency?: string; company?: string
}) {
  const translate = useSteadyText()
  const { events, asOf, currency = translate(' CNY', '元'), company } = inputProps
  const upcoming = events.filter(e => e.disclosureDay > asOf || (e.disclosureDay === asOf && !finite(e.actualEps)))
    .sort((a,b) => a.disclosureDay.localeCompare(b.disclosureDay))
  const past = events.filter(e => e.disclosureDay < asOf || (e.disclosureDay === asOf && finite(e.actualEps)))
    .sort((a,b) => b.disclosureDay.localeCompare(a.disclosureDay))
  return <SteadyResourceCard className="cx-study cx-earnings">
    <SteadyResourceCardHeader title={translate('Earnings events', "财报事件")} subtitle={[company, translate('EPS (', '每股收益（') + currency + '）',translate('As of ', '截至 ') + asOf].filter(Boolean).join(' · ')} />
    {events.length ? <div className="cx-study-table" tabIndex={0} role="region" aria-label={translate('Earnings disclosures', "财报披露明细")}>
      <table><thead><tr>{[translate('Date / period', '披露日 / 报告期'),translate('Expected EPS', '预期 EPS'),translate('Actual EPS', '实际 EPS'),translate('Difference', '差额')].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
        {([[translate('Upcoming', '即将披露'), upcoming], [translate('Past disclosures', '历史披露日'), past]] as const).map(([label, list]) => list.length > 0 && <tbody key={label}>
          <tr><th scope="rowgroup" colSpan={4}>{label}</th></tr>
          {list.map(e => {
            const actual = list === past ? e.actualEps : null
            const difference = finite(actual) && finite(e.estimateEps) ? actual - e.estimateEps : null
            return <tr key={e.disclosureDay + e.reportPeriod}><th scope="row"><time>{e.disclosureDay}</time><small>{e.reportPeriod}</small></th>
              <td>{numberText(e.estimateEps)}</td><td>{numberText(actual)}</td>
              <td data-sign={Math.sign(difference ?? 0)}>{difference !== null && difference > 0 ? '+' : ''}{numberText(difference)}</td></tr>
          })}
        </tbody>)}</table></div> : <p className="cx-finance-empty">{translate('No earnings events', '暂无财报事件')}</p>}
  </SteadyResourceCard>
}
