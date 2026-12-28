import { FileWorkspace, Theme } from '@steady-ui/studio'
import { useState } from 'react'
import '@steady-ui/studio/styles.css'

const files = [
  { path: 'title.txt', before: '草稿', after: '定稿' },
  { path: 'status.txt', before: '待审核', after: '已通过' },
]

export default function Example() {
  const [path, setPath] = useState(files[0].path)

  return (
    <Theme theme="light" windowType="browser">
      <FileWorkspace files={files} active={path} onSelect={setPath} output="2 tests passed" />
    </Theme>
  )
}
