import { SemanticDelta, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return <Theme windowType="browser">
    <div style={{ display: 'flex', gap: 12 }}>
      <SemanticDelta mode="market" format="percent" signed value={0.128} />
      <SemanticDelta mode="score" value={0.26} />
      <SemanticDelta mode="score" value={-0.09} />
    </div>
  </Theme>
}
