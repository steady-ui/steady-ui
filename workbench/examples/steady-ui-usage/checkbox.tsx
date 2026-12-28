import { Checkbox, Theme } from '@steady-ui/studio'
import { useState } from 'react'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [checked, setChecked] = useState(false)

  return (
    <Theme theme="light" windowType="browser">
      <Checkbox label="包含归档项目" checked={checked} onChange={setChecked} />
    </Theme>
  )
}
