import { Button, Theme } from '@steady-ui/studio'
import { useState } from 'react'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle')

  async function save() {
    setStatus('saving')
    await new Promise((resolve) => setTimeout(resolve, 500))
    setStatus('saved')
  }

  return (
    <Theme theme="light" windowType="browser">
      <Button onClick={save} loading={status === 'saving'} disabled={status === 'saved'}>
        {status === 'saved' ? '已保存' : '保存'}
      </Button>
    </Theme>
  )
}
