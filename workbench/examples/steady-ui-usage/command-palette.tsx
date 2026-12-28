import { CommandPalette, Button, Theme } from '@steady-ui/studio'
import { useState } from 'react'
import '@steady-ui/studio/styles.css'

const commands = [
  { id: 'home', label: '概览', group: '页面' },
  { id: 'files', label: '文件', group: '页面' },
]

export default function Example() {
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState('概览')

  return (
    <Theme theme="light" windowType="browser">
      <Button type="button" onClick={() => setOpen(true)}>
        选择页面
      </Button>
      <CommandPalette
        open={open}
        onOpenChange={setOpen}
        commands={commands}
        onSelect={(item) => {
          setPage(item.label)
          setOpen(false)
        }}
      />
      <p>当前页面：{page}</p>
    </Theme>
  )
}
