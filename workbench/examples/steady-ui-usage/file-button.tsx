import { useState } from 'react'
import { Button, FileButton, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [names, setNames] = useState<string[]>([])
  return <Theme windowType="browser">
    <div style={{ display: 'grid', justifyItems: 'start', gap: 8 }}>
      <FileButton multiple accept=".csv,.pdf,.txt" onChange={files => setNames(current => [...current, ...files.map(file => file.name)])}>
        {trigger => <Button {...trigger} tone="outline">选择研究附件</Button>}
      </FileButton>
      <output aria-label="已选附件" style={{ overflowWrap: 'anywhere' }}>{names.join('、')}</output>
    </div>
  </Theme>
}
