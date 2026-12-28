import { IconButton, Theme } from '@steady-ui/studio'
import { useState } from 'react'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [count, setCount] = useState(0)

  return (
    <Theme theme="light" windowType="browser">
      <IconButton
        label="增加数量"
        icon={<span aria-hidden>＋</span>}
        onClick={() => setCount(count + 1)}
      />
      <output>{count}</output>
    </Theme>
  )
}
