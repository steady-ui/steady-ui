import { useState } from 'react'
import { OverflowList, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const industries = ['软件服务', '先进制造', '公用事业', '高端装备', '居民消费', '医疗服务', '可再生能源']
  const [industry, setIndustry] = useState(industries[0])
  return <Theme windowType="browser">
    <div style={{ maxWidth: 360 }}>
      <OverflowList label="行业筛选" items={industries.map(label => ({ id: label, label }))} onSelect={setIndustry} />
    </div>
    <output aria-label="当前行业">{industry}</output>
  </Theme>
}
