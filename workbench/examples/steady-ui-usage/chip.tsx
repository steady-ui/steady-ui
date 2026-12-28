import { useState } from 'react'
import { Chip, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [selected, setSelected] = useState(true)
  return <Theme windowType="browser">
    <div role="group" aria-label="标的筛选" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      <Chip checked={selected} onChange={event => setSelected(event.target.checked)}>软件</Chip>
      <Chip defaultChecked>制造</Chip>
      <Chip disabled>已归档</Chip>
    </div>
  </Theme>
}
