import { useState } from 'react'
import { PinInput, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [code, setCode] = useState('')
  return <Theme windowType="browser">
    <PinInput label="验证码" type="number" length={6} oneTimeCode value={code} onChange={setCode}
      description={code.length === 6 ? '已填满 6 位。' : '输入或粘贴 6 位数字。'} />
  </Theme>
}
