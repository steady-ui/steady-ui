import { Slider, Theme } from '@steady-ui/studio'
import { useState } from 'react'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [volume, setVolume] = useState(40)

  return (
    <Theme theme="light" windowType="browser">
      <Slider label="音量" min={0} max={100} unit="%" value={volume} onChange={setVolume} />
    </Theme>
  )
}
