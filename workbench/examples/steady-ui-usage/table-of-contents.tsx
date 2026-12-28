import { useId, useRef } from 'react'
import { ScrollArea, TableOfContents, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const prefix = useId()
  const items = [
    { id: prefix + '-summary', label: '策略摘要' },
    { id: prefix + '-results', label: '收益结果' },
    { id: prefix + '-risk', label: '风险检查' },
  ]
  const scrollRoot = useRef<HTMLDivElement>(null)
  return <Theme windowType="browser">
    <TableOfContents items={items} label="策略报告目录" scrollRoot={scrollRoot} />
    <ScrollArea ref={scrollRoot} label="策略报告正文" axis="y" style={{ height: 164 }}>
      {items.map(item => <section key={item.id} style={{ minHeight: 148 }}>
        <h3 id={item.id}>{item.label}</h3>
        <p>研究期间 2021-01-04 至 2025-12-31</p>
      </section>)}
    </ScrollArea>
  </Theme>
}
