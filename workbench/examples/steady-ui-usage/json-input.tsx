import { useState } from 'react'
import { JsonInput, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [value, setValue] = useState('{"strategy":"momentum","lookbackDays":60}')
  return <Theme windowType="browser">
    <JsonInput label="回测参数" description="失焦时检查语法并整理缩进。" value={value} onChange={setValue}
      validationError="请输入有效的 JSON。" formatOnBlur autosize minRows={3} maxRows={8} />
  </Theme>
}
