import { Sidebar, Theme } from '@steady-ui/studio'
import { useState } from 'react'
import '@steady-ui/studio/styles.css'

export default function Example() {
  const [sessions, setSessions] = useState([{ id: '1', project: '文档', title: '发布计划' }])
  const [active, setActive] = useState('1')

  function addSession() {
    const id = String(sessions.length + 1)
    setSessions([...sessions, { id, project: '文档', title: '会话 ' + id }])
    setActive(id)
  }

  return (
    <Theme theme="light" windowType="browser">
      <Sidebar sessions={sessions} active={active} onSelect={setActive} onNew={addSession} />
    </Theme>
  )
}
