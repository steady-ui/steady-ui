import { ComposerAddMenu, Theme } from '@steady-ui/studio'
import { useState } from 'react'
import '@steady-ui/studio/styles.css'

const groups = [
  {
    id: 'project',
    title: '项目文件',
    items: [{ id: 'README.md', label: 'README.md' }],
  },
]

export default function Example() {
  const [attachment, setAttachment] = useState('')

  return (
    <Theme theme="light" windowType="browser">
      <ComposerAddMenu groups={groups} onAction={setAttachment} />
      {attachment && <p>已添加：{attachment}</p>}
    </Theme>
  )
}
