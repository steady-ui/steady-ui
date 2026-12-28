import { Collapsible, Button, Theme } from '@steady-ui/studio'
import { useState } from 'react'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [expanded, setExpanded] = useState(false)

  return (
    <Theme theme="light" windowType="browser">
      <Collapsible
        expanded={expanded}
        header={
          <Button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
            变更摘要
          </Button>
        }
      >
        修改了两个文件。
      </Collapsible>
    </Theme>
  )
}
