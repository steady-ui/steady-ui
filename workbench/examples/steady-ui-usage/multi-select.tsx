import { useState } from 'react'
import { MultiSelect, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const sectors = ['软件', '制造', '消费'].map(label => ({ value: label, label }))

export default function Example() {
  const [selected, setSelected] = useState<string[]>(['软件'])
  return <Theme windowType="browser">
    <MultiSelect label="行业筛选" options={sectors} value={selected} onChange={setSelected} />
  </Theme>
}
