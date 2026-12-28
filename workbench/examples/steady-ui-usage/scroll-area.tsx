import { useState } from 'react'
import { Button, ScrollArea, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const records = ['读取行情', '校验交易日', '更新标的池', '计算因子', '执行回测', '保存研究证据']

export default function Example() {
  const [expanded, setExpanded] = useState(false)
  return <Theme windowType="browser">
    <Button onClick={() => setExpanded(!expanded)}>{expanded ? '查看摘要' : '展开日志'}</Button>
    <ScrollArea label="研究运行日志" axis="y" style={{ height: 144, overscrollBehavior: 'contain' }}>
      <ol>
        {(expanded ? records : records.slice(0, 2)).map(record =>
          <li key={record} style={{ paddingBlock: 10 }}>{record}</li>)}
      </ol>
    </ScrollArea>
  </Theme>
}
