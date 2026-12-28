import { useState } from 'react'
import { Rating, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [value, setValue] = useState(3.5)
  return <Theme windowType="browser">
    <Rating label="研究报告评分" fractions={2} value={value} onChange={setValue} />
    <output>{value} / 5</output>
  </Theme>
}
