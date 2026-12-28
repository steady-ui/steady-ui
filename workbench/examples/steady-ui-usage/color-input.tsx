import { useState } from 'react'
import { ColorInput, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [color, setColor] = useState('#55769A')
  return <Theme windowType="browser">
    <ColorInput label="策略标记颜色" value={color} onChange={setColor} />
  </Theme>
}
