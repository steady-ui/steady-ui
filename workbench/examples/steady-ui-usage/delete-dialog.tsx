import { DeleteDialog, Button, Theme } from '@steady-ui/studio'
import { useState } from 'react'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [open, setOpen] = useState(false)
  const [deleted, setDeleted] = useState(false)

  return (
    <Theme theme="light" windowType="browser">
      {deleted ? (
        <p>会话已删除</p>
      ) : (
        <Button type="button" onClick={() => setOpen(true)}>
          删除会话
        </Button>
      )}
      <DeleteDialog open={open} onOpenChange={setOpen} onConfirm={() => setDeleted(true)} />
    </Theme>
  )
}
