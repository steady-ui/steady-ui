import { RadioGroup, Theme } from '@steady-ui/studio'
import { useState } from 'react'
import '@steady-ui/studio/styles.css'

const options = [
  { value: 'week', label: '本周' },
  { value: 'month', label: '本月' },
]

export default function Example() {
  const [period, setPeriod] = useState('week')

  return (
    <Theme theme="light" windowType="browser">
      <RadioGroup label="统计周期" options={options} value={period} onChange={setPeriod} />
    </Theme>
  )
}
