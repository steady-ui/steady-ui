import { useState } from 'react'
import { Button, FilterBar, SearchField, Segmented, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  return (
    <Theme theme="light" preset="studio">
      <FilterBar
        framed
        actions={<Button tone="ghost" size="compact" onClick={() => { setQuery(''); setStatus('all') }}>清空筛选</Button>}
      >
        <SearchField value={query} onChange={setQuery} placeholder="搜索任务名或标的代码…" />
        <Segmented
          label="状态筛选"
          value={status}
          onChange={setStatus}
          options={[{ value: 'all', label: '全部' }, { value: 'running', label: '运行中' }, { value: 'done', label: '已完成' }]}
        />
      </FilterBar>
    </Theme>
  )
}
