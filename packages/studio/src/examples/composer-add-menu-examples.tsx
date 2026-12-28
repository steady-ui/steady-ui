import { useRef, useState } from 'react'
import { Puzzle } from 'lucide-react'
import { SteadyComposer } from '../primitives/controls'
import { SteadyComposerAddMenu, SteadyComposerAddMenuPanel } from '../blocks/composer-add-menu'
import type { ComposerAddGroup } from '../blocks/composer-add-menu'
import { AddMenuExampleIcon as Icon } from './composer-add-menu-example-icons'
import { SteadyExampleStage as Stage } from './demo-stage'
import { initialModel, models } from './fixtures'

export const composerAddMenuGroups: readonly ComposerAddGroup[] = [
  { id: 'add', title: '添加', items: [
    { id: 'files', label: '文件和文件夹', icon: <Icon name="paperclipAttach" /> },
    { id: 'chrome', label: '附加 Google Chrome', icon: <Icon name="chrome" /> },
    { id: 'project', label: '在项目中使用 Work', description: '为新聊天选择项目', icon: <Icon name="folder" /> },
    { id: 'goal', label: '目标', description: '设置要持续追求的目标', icon: <Icon name="targetWithArrow" /> },
    { id: 'plan', label: '计划模式', description: '开启计划模式', icon: <Icon name="lightbulb20" /> },
    { id: 'record', label: '录制技能', icon: <Icon name="record" /> },
    { id: 'sketch', label: '绘图', description: '绘制草图', icon: <span className="cx-add-menu-demo-sketch"><Icon name="signature" /></span> },
  ] },
  { id: 'plugins', title: '插件', items: [
    { id: 'github', label: 'GitHub', description: 'Triage PRs, issues, CI, and publish flows', icon: <Icon name="github" /> },
    { id: 'calendar', label: 'Google Calendar', description: 'Manage Google Calendar events', icon: <Icon name="googleCalendar" /> },
    { id: 'unavailable', label: '未连接的插件', description: '连接后可用', disabled: true, icon: <Puzzle /> },
  ] },
]

export function ComposerAddMenuExample() {
  const [value, setValue] = useState('')
  const [model, setModel] = useState(initialModel)
  const [attachments, setAttachments] = useState<string[]>([])
  const [mode, setMode] = useState<'default' | 'plan'>('default')
  const [result, setResult] = useState('选择上方菜单项，或点输入框的加号打开浮层。')
  const picker = useRef<HTMLInputElement>(null)
  const groups = composerAddMenuGroups.map((group) => ({ ...group, items: group.items.map((item) =>
    item.id === 'plan' && mode === 'plan' ? { ...item, description: '已开启，再次选择关闭' } : item) }))
  function attach(files: readonly File[]) {
    setAttachments((items) => [...items, ...files.map((file) => file.name)])
    setResult(`已添加 ${files.length} 个文件`)
  }
  function action(id: string, selectFiles = () => picker.current?.click()) {
    if (id === 'files') { selectFiles(); return }
    if (id === 'plan') {
      setMode(mode === 'plan' ? 'default' : 'plan')
      setResult(mode === 'plan' ? '计划模式已关闭' : '计划模式已开启')
      return
    }
    const label = groups.flatMap((group) => group.items).find((item) => item.id === id)?.label
    setResult(`已选择：${label}。实际动作由调用方接入。`)
  }

  return <Stage id="composer-add-menu">
    <SteadyComposerAddMenuPanel groups={groups} onAction={action} label="添加菜单预览" />
    <input type="file" multiple hidden ref={picker} aria-label="示例附件" onChange={(event) => {
      if (event.currentTarget.files?.length) attach(Array.from(event.currentTarget.files))
      event.currentTarget.value = ''
    }} />
    <SteadyComposer value={value} onChange={setValue} model={model} models={models} onModelChange={setModel}
      placeholder="随心输入" mode={mode} onModeChange={setMode} attachments={attachments} onAttach={attach}
      onRemove={(index) => setAttachments((items) => items.filter((_, i) => i !== index))}
      onSend={() => { setValue(''); setAttachments([]); setResult('本地示例已发送。') }} onStop={() => {}}
      addMenu={({ anchorRef, selectFiles }) => <SteadyComposerAddMenu anchorRef={anchorRef} groups={groups} onAction={(id) => action(id, selectFiles)} />} />
    <p className="cx-demo-note" role="status">{result}</p>
  </Stage>
}
