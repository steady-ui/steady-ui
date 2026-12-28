import { Dialog, Button, Theme } from '@steady-ui/studio'
import { useState } from 'react'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [open, setOpen] = useState(false)

  return (
    <Theme theme="light" windowType="browser">
      <Dialog
        title="项目说明"
        open={open}
        onOpenChange={setOpen}
        triggerContent={<Button type="button">查看说明</Button>}
      >
        <p>项目成员可以在这里共享文件。</p>
      </Dialog>
    </Theme>
  )
}
