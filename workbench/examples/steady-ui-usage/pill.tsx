import { useState } from 'react'
import { Pill, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [items, setItems] = useState(['低波动', '等权基准', '高股息'])
  return <Theme windowType="browser">
    <div role="group" aria-label="研究标签" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', minHeight: 26 }}>
      {items.map(item => <Pill key={item} onRemove={() => setItems(items.filter(value => value !== item))}>{item}</Pill>)}
    </div>
  </Theme>
}
