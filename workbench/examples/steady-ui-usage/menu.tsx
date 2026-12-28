import { Menu, Theme } from '@steady-ui/studio'
import { useState } from 'react'
import '@steady-ui/studio/styles.css'

const items = [
  { id: 'name', label: '名称' },
  { id: 'date', label: '更新日期' },
]

export default function Example() {
  const [sort, setSort] = useState('name')

  return (
    <Theme theme="light" windowType="browser">
      <Menu label="排序方式" groups={[{ items }]} onAction={setSort} />
      <p>当前排序：{items.find((item) => item.id === sort)?.label}</p>
    </Theme>
  )
}
