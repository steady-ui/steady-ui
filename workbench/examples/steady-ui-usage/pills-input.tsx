import { useState } from 'react'
import { PillsInput, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [pills, setPills] = useState(['低波动'])
  const [draft, setDraft] = useState('')
  return <Theme windowType="browser">
    <PillsInput label="研究关键词" placeholder="输入后按 Enter 添加" value={draft}
      pills={pills.map(label => ({ id: label, label }))} onChange={event => setDraft(event.target.value)}
      onRemove={id => setPills(pills.filter(label => label !== id))}
      onKeyDown={event => {
        if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.keyCode === 229) return
        event.preventDefault()
        const word = draft.trim()
        if (word && !pills.includes(word)) setPills([...pills, word])
        setDraft('')
      }} />
  </Theme>
}
