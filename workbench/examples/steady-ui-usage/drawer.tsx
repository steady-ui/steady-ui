import { useState } from 'react'
import { Button, Drawer, Input, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [query, setQuery] = useState('')
  return <Theme windowType="browser">
    <Drawer title="筛选" trigger={<Button type="button">筛选</Button>}>
      <Input label="标的" placeholder="名称或代码" value={query} onChange={e => setQuery(e.target.value)} />
    </Drawer>
  </Theme>
}
