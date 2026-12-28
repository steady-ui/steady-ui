import { useState } from 'react'
import { Highlight, Input, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [query, setQuery] = useState('build')
  return <Theme windowType="browser">
    <Input label="查找日志" value={query} onChange={event => setQuery(event.currentTarget.value)} />
    <p><Highlight highlight={query}>Build 默认配置已加载。下一步运行 build:watch。</Highlight></p>
  </Theme>
}
