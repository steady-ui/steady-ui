import { ContextMenu, Button, Theme } from '@steady-ui/studio'
import { useState } from 'react'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [pinned, setPinned] = useState(false)

  return (
    <Theme theme="light" windowType="browser">
      <ContextMenu
        items={[
          { id: 'pin', label: pinned ? '取消置顶' : '置顶', onSelect: () => setPinned(!pinned) },
        ]}
      >
        <Button type="button">{pinned ? '已置顶' : '项目文件'}（右键打开菜单）</Button>
      </ContextMenu>
    </Theme>
  )
}
