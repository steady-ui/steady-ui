import { useState } from 'react'
import { TagsInput, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [keywords, setKeywords] = useState<string[]>(['流动性'])
  return <Theme windowType="browser">
    <TagsInput label="研究关键词" placeholder="输入或粘贴关键词"
      value={keywords} onChange={setKeywords} suggestions={['资金流', '成交量', '交易成本']} />
    <output aria-label="已保存关键词">{keywords.join('、')}</output>
  </Theme>
}
