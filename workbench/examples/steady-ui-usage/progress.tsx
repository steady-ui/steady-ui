import { useState } from 'react'
import { Button, Progress, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [count, setCount] = useState(0)
  return <Theme windowType="browser">
    <Progress label="成交记录导入" value={count} max={80} formatValue={(value, max) => `${value} / ${max} 条`} />
    <Button disabled={count === 80} onClick={() => setCount(Math.min(count + 16, 80))}>导入下一批</Button>
    <Button onClick={() => setCount(0)}>重置</Button>
  </Theme>
}
