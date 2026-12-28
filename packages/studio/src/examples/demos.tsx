import { useEffect, useRef, useState } from 'react'
import { SteadyApproval, SteadyComposer, SteadyDeleteDialog, SteadySegmented,SteadyCollapsible } from '../primitives/controls'
import { SteadyFileWorkspace, SteadyReview, SteadySidebar, SteadyTranscript,SteadySidebarSection,SteadySidebarSectionFooter,SteadySidebarItem } from '../blocks/workflow'
import type { SessionSummary } from '../blocks/workflow'
import { SteadySettings, SteadySettingsActionRow, SteadySettingsValueRow, SteadySettingsHint, SteadySettingsPlaceholder, SteadySettingsRadio } from '../blocks/settings'
import { SteadyOptionMenu, SteadyButton,SteadyCheckbox } from '../primitives/forms'
import type { ComposerSubmitKey, ComposerMode } from '../tokens/keyboard'
import type { SettingsPage } from '../blocks/settings'
import { composerDemoSubmitState, files, initialEffort, initialModel, messages, models, preferences, sampleCommand, sampleOutput, sessions, settingsOpenTargets } from './fixtures'
import { SteadyExampleStage as Stage } from './demo-stage'

export function ComposerExample() {
  const [value, setValue] = useState('')
  const [running, setRunning] = useState(false)
  const [model, setModel] = useState(initialModel)
  const [effort, setEffort] = useState(initialEffort)
  const [attachments, setAttachments] = useState<string[]>(['theme.css'])
  const [feedback, setFeedback] = useState('')
  const [submitKey, setSubmitKey] = useState<ComposerSubmitKey>('enter')
  const [mode, setMode] = useState<ComposerMode>('default')
  const [followUp, setFollowUp] = useState<'queue' | 'steer'>('queue')
  useEffect(() => {
    if (!running) return
    const timer = setTimeout(() => { setRunning(false); setFeedback('本地示例已处理。') }, 1700)
    return () => clearTimeout(timer)
  }, [running])
  return <Stage id="composer"><div className="cx-demo-actions">
    <SteadyOptionMenu label="提交键策略" value={submitKey} onChange={value => setSubmitKey(value as ComposerSubmitKey)} options={[
      { value: 'enter', label: 'Enter 发送' }, { value: 'cmdIfMultiline', label: '多行时 Cmd/Ctrl+Enter' }, { value: 'cmdAlways', label: '始终 Cmd/Ctrl+Enter' },
    ]} />
    <SteadyOptionMenu label="运行中的后续输入" value={followUp} onChange={value => setFollowUp(value as 'queue' | 'steer')}
      options={[{ value: 'queue', label: '加入队列' }, { value: 'steer', label: '调整当前任务' }]} />
    <SteadyButton aria-pressed={mode === 'plan'} onClick={() => setMode(mode === 'plan' ? 'default' : 'plan')}>计划模式</SteadyButton>
  </div><SteadyComposer value={value} onChange={setValue} running={running} submitKey={submitKey} mode={mode} onModeChange={setMode}
    submitState={composerDemoSubmitState(value, attachments.length > 0, running, followUp)}
    model={model} models={models} onModelChange={setModel} effort={{ value: effort, onChange: setEffort }} attachments={attachments}
    onAttach={(added) => setAttachments((all) => [...all, ...added.map(({ name }) => name)])}
    onRemove={(index) => setAttachments((all) => all.filter((_, i) => i !== index))}
    onSend={() => { setRunning(true); setValue(''); setAttachments([]); setFeedback('任务已发送，示例处理中…') }}
    onQueue={() => { setValue(''); setAttachments([]); setFeedback('后续输入已加入示例队列。') }}
    onSteer={() => { setValue(''); setAttachments([]); setFeedback('已用后续输入调整示例任务。') }}
    onStop={() => { setRunning(false); setFeedback('已停止') }} /><span role="status">{feedback || `当前模式：${mode}；Shift+Enter 换行`}</span></Stage>
}
export function SidebarExample() {
  const [active, setActive] = useState(sessions[0].id)
  const [folded,setFolded]=useState(false)
  const [items, setItems] = useState<SessionSummary[]>(() => [...sessions,
    { id: 'output', title: '检查组件与样式', project: 'ui-reference', status: 'running' },
    { id: 'input', title: '确认实施方案', project: 'ui-reference', status: 'needs-input' },
  ])
  return <Stage id="sidebar"><SteadySidebar sessions={items} active={active} onSelect={setActive} onNew={() => {
    const id = crypto.randomUUID()
    setItems((all) => [{ id, project: 'ui-reference', title: '新会话' }, ...all]); setActive(id)
  }} /><SteadySidebarSection title={<button type="button" aria-expanded={!folded} onClick={()=>setFolded(value=>!value)}>分组预览</button>} collapsed={folded} titleActionsOnHover titleActionsLayout="row" titleActions={<SteadyButton color="ghost" size="toolbar" onClick={()=>setActive('preview')}>添加</SteadyButton>} titleTrailing="2"><SteadySidebarItem label="可折叠会话" active={active==='preview'} onClick={()=>setActive('preview')}/><SteadySidebarSectionFooter><span>分组尾部内容</span></SteadySidebarSectionFooter></SteadySidebarSection></Stage>
}
export function TranscriptExample() {
  return <Stage id="transcript"><SteadyTranscript messages={messages} /></Stage>
}
export function SegmentedExample() {
  const [value, setValue] = useState('auto')
  return <Stage id="segmented"><SteadySegmented label="布局模式" value={value} onChange={setValue} options={[
    { value: 'auto', label: '自动' }, { value: 'split', label: '双栏' }, { value: 'single', label: '单栏' },
  ]} /></Stage>
}
function CollapsibleContent({rows}:{rows:number}){
  const [count,setCount]=useState(0)
  return <div><SteadyButton onClick={()=>setCount(value=>value+1)}>内容计数：{count}</SteadyButton>{Array.from({length:rows},(_,index)=><p key={index}>内容行 {index+1}</p>)}</div>
}
export function CollapsibleExample(){
  const [expanded,setExpanded]=useState(true),[resize,setResize]=useState(true),[keepMounted,setKeepMounted]=useState(false),[animate,setAnimate]=useState(true),[spacing,setSpacing]=useState('default'),[rows,setRows]=useState(2),[contentKey,setContentKey]=useState(0)
  return <Stage id="collapsible"><div className="cx-demo-actions"><SteadyCheckbox label="跟随内容高度" checked={resize} onChange={setResize}/><SteadyCheckbox label="保留挂载" checked={keepMounted} onChange={setKeepMounted}/><SteadyCheckbox label="动态效果" checked={animate} onChange={setAnimate}/><SteadyOptionMenu label="内容间距" value={spacing} onChange={setSpacing} options={[{value:'default',label:'默认'},{value:'compact',label:'紧凑'},{value:'none',label:'无间距'}]}/><SteadyButton onClick={()=>setRows(value=>value+1)}>增加内容</SteadyButton><SteadyButton onClick={()=>setContentKey(value=>value+1)}>重置内容</SteadyButton></div><SteadyCollapsible expanded={expanded} header={<SteadyButton aria-expanded={expanded} onClick={()=>setExpanded(value=>!value)}>{expanded?'收起内容':'展开内容'}</SteadyButton>} animateContentResize={resize} keepMounted={keepMounted} shouldAnimate={animate} contentSpacing={spacing as 'default'|'compact'|'none'} contentKey={String(contentKey)}><CollapsibleContent rows={rows}/></SteadyCollapsible></Stage>
}
export function ApprovalExample() {
  const [status, setStatus] = useState<'pending' | 'allowed' | 'denied'>('pending')
  return <Stage id="approval"><SteadyApproval title="允许执行检查？" description="在示例工作区验证类型检查。" command={sampleCommand}
    status={status} onDecision={setStatus} onReset={() => setStatus('pending')} /></Stage>
}
export function DeleteExample() {
  const [open, setOpen] = useState(false)
  const [removed, setRemoved] = useState(false)
  const [selection,setSelection]=useState('single'),[failOnce,setFailOnce]=useState(false),[notice,setNotice]=useState('')
  const failed=useRef(false)
  const threads=Array.from({length:selection==='single'?1:3},(_,index)=>({threadId:'example-'+index,hostId:'local'}))
  return <Stage id="delete"><div className="cx-delete-trigger"><p>{removed ? '示例聊天已删除' : '核对亮暗主题'}</p>
    <SteadyOptionMenu label="删除范围" value={selection} onChange={setSelection} options={[{value:'single',label:'单个聊天'},{value:'bulk',label:'三个聊天'}]}/>
    <SteadyCheckbox label="模拟一次删除失败" checked={failOnce} onChange={setFailOnce}/>
    <SteadyButton onClick={() => { if (removed) setRemoved(false); else {failed.current=false;setNotice('');setOpen(true)} }}>{removed ? '恢复示例' : '删除示例聊天'}</SteadyButton></div>
    <SteadyDeleteDialog open={open} onOpenChange={setOpen} threads={threads} deleteConversation={async()=>{await new Promise(resolve=>setTimeout(resolve,450));if(failOnce&&!failed.current){failed.current=true;throw Error('示例服务暂时不可用')}}} onDeleted={()=>setRemoved(true)} onNotice={({message})=>setNotice(message)}/>
    <p className="cx-demo-note" role="status">{notice}</p>
  </Stage>
}
export function ReviewExample() {
  const [active, setActive] = useState(files[0].path)
  const [comments, setComments] = useState<{ path: string; line: number; text: string }[]>([])
  return <Stage id="review"><SteadyReview files={files} active={active} onSelect={setActive} comments={comments}
    onComment={(path, line, text) => setComments((all) => [...all, { path, line, text }])} /></Stage>
}
export function WorkspaceExample() {
  const [active, setActive] = useState(files[0].path)
  return <Stage id="workspace"><SteadyFileWorkspace files={files} active={active} onSelect={setActive} output={sampleOutput} /></Stage>
}
export function SettingsExample() {
  const [page, setPage] = useState<SettingsPage>('appearance')
  const [value, setValue] = useState(preferences)
  const [choice,setChoice]=useState('default'),[actions,setActions]=useState(0)
  return <Stage id="settings"><SteadySettings page={page} onPage={setPage} value={value} onChange={setValue} openTargets={settingsOpenTargets} />
    <div aria-label="设置子件示例">
      <SteadySettingsValueRow label="紧凑值布局" variant="compact"><SteadySettingsPlaceholder>未设置</SteadySettingsPlaceholder></SteadySettingsValueRow>
      <SteadySettingsActionRow label="可点击设置行" description="行尾动作独立响应。" actionsPlacement="before-trailing" trailing={<span>{actions}</span>} onClick={()=>setActions(count=>count+1)} actions={<SteadyButton size="toolbar" onClick={()=>setActions(0)}>重置</SteadyButton>}/>
      <SteadySettingsHint>原生单选输入支持键盘切换。</SteadySettingsHint>
      {['default','checkmark'].map(indicator=><SteadySettingsRadio key={indicator} id={`settings-example-${indicator}`} name="settings-example-choice" ariaLabel={indicator==='default'?'默认指示':'勾选指示'} label={indicator==='default'?'默认指示':'勾选指示'} indicator={indicator==='checkmark'?'checkmark':'radio'} checked={choice===indicator} value={indicator} onChange={()=>setChoice(indicator)}/>)}
    </div>
  </Stage>
}
