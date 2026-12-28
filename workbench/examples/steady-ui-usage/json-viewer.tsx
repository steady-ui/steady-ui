import { JsonViewer, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return <Theme windowType="browser">
    <JsonViewer data={{
      strategy: 'momentum',
      limits: { lookbackDays: 60, benchmark: null, fees: { includeSlippage: true } },
      markets: ['沪市', '深市'],
    }} defaultExpandDepth={2} />
  </Theme>
}
