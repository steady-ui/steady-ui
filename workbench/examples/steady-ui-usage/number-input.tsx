import { useState } from 'react'
import { NumberInput, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [fee, setFee] = useState<number | null>(null)
  return <Theme windowType="browser">
    <NumberInput label="单边费用（bp）" min={0} step={0.1} value={fee} onChange={setFee} />
    <output>{fee === null ? '未填写' : fee + ' bp'}</output>
  </Theme>
}
