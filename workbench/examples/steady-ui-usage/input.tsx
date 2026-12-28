import { Input, Theme } from '@steady-ui/studio'
import { useState } from 'react'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [name, setName] = useState('新项目')

  return (
    <Theme theme="light" windowType="browser">
      <Input label="项目名称" value={name} onChange={(event) => setName(event.target.value)} />
    </Theme>
  )
}
