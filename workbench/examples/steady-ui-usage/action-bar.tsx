import { useState } from 'react'
import { ActionBar, Button, Checkbox, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [selected, setSelected] = useState<string[]>([])
  const [unread, setUnread] = useState(['持仓日报', '因子回测'])
  return <Theme windowType="browser">
    {unread.map(report => <Checkbox key={report} label={report} checked={selected.includes(report)}
      onChange={checked => setSelected(prev => checked ? [...prev, report] : prev.filter(item => item !== report))} />)}
    {!unread.length && <p>没有未读报告。</p>}
    <ActionBar open={selected.length > 0} count={selected.length} onClear={() => setSelected([])}
      actions={<Button size="compact" onClick={() => {
        setUnread(prev => prev.filter(report => !selected.includes(report)))
        setSelected([])
      }}>标为已读</Button>} />
  </Theme>
}
