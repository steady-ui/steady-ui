import { useState } from 'react'
import { Button, Indicator, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [unread, setUnread] = useState(3)
  return <Theme windowType="browser">
    <Indicator label={unread} disabled={unread === 0} tone="danger" withBorder>
      <Button aria-label={`消息，${unread} 条未读`} onClick={() => setUnread(0)}>消息</Button>
    </Indicator>
  </Theme>
}
