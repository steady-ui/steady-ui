import { useState } from 'react'
import { RadialBarChart, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const scores = [
  { label: '睡眠时长', value: 30, target: 40 },
  { label: '深度睡眠', value: 20, target: 35 },
  { label: '睡眠质量', value: 15, target: 25 },
]

export default function Example() {
  const [selected, setSelected] = useState<number | null>(null)
  const dark = typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches
  return <Theme theme={dark ? 'dark' : 'light'} windowType="browser"
    style={{ maxWidth: 640, padding: 16, background: 'var(--cx-card-surface)' }}>
    <RadialBarChart title="睡眠评分" variant="segmented" data={scores}
      selectedIndex={selected} onSelectionChange={setSelected} />
  </Theme>
}
