import { useState } from 'react'
import { RangeSlider, Theme, type RangeSliderValue } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [range, setRange] = useState<RangeSliderValue>([15, 30])
  return <Theme windowType="browser">
    <RangeSlider label="市盈率" min={0} max={50} unit=" 倍" value={range} onChange={setRange} />
  </Theme>
}
