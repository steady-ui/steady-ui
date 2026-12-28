import { useState } from 'react'
import { Breadcrumbs, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [selected, setSelected] = useState('')
  return <Theme windowType="browser">
    <Breadcrumbs maxItems={3} items={[
      { label: '研究', onClick: () => setSelected('研究') },
      { label: '策略', onClick: () => setSelected('策略') },
      { label: '报告', href: '#reports' },
      { label: '轮动策略报告' },
    ]} />
    {selected && <output>{selected}</output>}
  </Theme>
}
