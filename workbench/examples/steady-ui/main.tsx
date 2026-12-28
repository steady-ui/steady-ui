import { StrictMode, useLayoutEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import * as API from '@steady-ui/studio'
import { SteadyTheme, SteadyBadge, steadyBadgeVariants, SteadyComposer, SteadyComposerEditor, SteadySidebar, SteadyMenu, SteadyDialog, SteadyButton, SteadyComposerAddMenu, SteadyModelSelect } from '@steady-ui/studio'
import type { SteadyComposerEditorHandle, ComposerSubmitKey, ComposerDocumentJSON } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'
import './host.css'
import { HostInteractions, type HostInteraction } from './host-interactions'

const events: unknown[] = []
let controls: Record<string, (...args: any[]) => any> = {}
let primitiveControls:Record<string,(...args:any[])=>any>={}
const record = (type: string, value?: unknown) => events.push({ type, value })
const models = [{ id: 'one', label: 'Model One', efforts: [{ id: 'low', label: '低' }, { id: 'high', label: '高' }], defaultEffort: 'high' }, { id: 'two', label: 'Model Two', efforts: [{ id: 'low', label: '低' }, { id: 'high', label: '高' }], defaultEffort: 'low' }]

function PreservedChild(){const [count,setCount]=useState(0);return <SteadyButton onClick={()=>setCount(value=>value+1)}>Preserved count {count}</SteadyButton>}
function RecoveredPrimitives(){
  const [collapsed,setCollapsed]=useState(false),[expanded,setExpanded]=useState(true),[deleteOpen,setDeleteOpen]=useState(false)
  const [settingsChoice,setSettingsChoice]=useState('one')
  const [threads, setThreads] = useState([{threadId:'one',hostId:'local'},{threadId:'two',hostId:'remote'}])
  const pending=useRef<{resolve:()=>void;reject:(error:unknown)=>void}[]>([])
  useLayoutEffect(()=>{primitiveControls={setThreads,settleDelete(error:string|null){const item=pending.current.shift();if(!item)throw Error('No pending deletion');if(error===null)item.resolve();else item.reject(new Error(error))}}})
  return <section data-testid="recovered-primitives"><h2>Shared source primitives</h2><API.SteadySidebarSection title={<SteadyButton aria-expanded={!collapsed} onClick={()=>setCollapsed(value=>!value)}>Shared section</SteadyButton>} collapsed={collapsed}><PreservedChild/><API.SteadySidebarSectionFooter>Section footer</API.SteadySidebarSectionFooter></API.SteadySidebarSection>
    <API.SteadyCollapsible expanded={expanded} header={<SteadyButton aria-expanded={expanded} onClick={()=>setExpanded(value=>!value)}>Shared disclosure</SteadyButton>} keepMounted animateContentResize={false}><span>Disclosure content</span></API.SteadyCollapsible>
    <API.SteadyDialogBody as="form" onSubmit={event=>{event.preventDefault();record('layout-submit')}}><API.SteadyDialogSection><API.SteadyDialogHeader title={<h3>Shared dialog layout</h3>} subtitle="Standalone package composition" titleSize="base"/></API.SteadyDialogSection><API.SteadyDialogSection><API.SteadyDialogFieldStack><API.SteadyDialogFormRow>Form row</API.SteadyDialogFormRow></API.SteadyDialogFieldStack></API.SteadyDialogSection><API.SteadyDialogSection><API.SteadyDialogFooter><SteadyButton type="submit">Submit layout</SteadyButton></API.SteadyDialogFooter></API.SteadyDialogSection></API.SteadyDialogBody>
    <div data-testid="settings-auxiliaries"><API.SteadySettingsValueRow label="Setting value" variant="compact"><API.SteadySettingsPlaceholder>Unset</API.SteadySettingsPlaceholder></API.SteadySettingsValueRow><API.SteadySettingsHint>Native settings inputs</API.SteadySettingsHint>
      <API.SteadySettingsActionRow label="Settings action" actionsPlacement="before-trailing" trailing={<span>Trailing</span>} onClick={()=>record('settings-action')} actions={<SteadyButton onClick={()=>record('settings-independent-action')}>Independent action</SteadyButton>}/>
      <API.SteadySettingsActionRow href="#blocked-setting" disabled label="Disabled setting link" onClick={()=>record('settings-disabled-link')} renderLink={props=><a {...props} data-consumer-link=""/>}/>
      {['one','two'].map(value=><API.SteadySettingsRadio key={value} id={`consumer-settings-${value}`} ariaLabel={`Settings choice ${value}`} name="consumer-settings-choice" indicator={value==='two'?'checkmark':'radio'} value={value} checked={settingsChoice===value} onChange={event=>{setSettingsChoice(event.currentTarget.value);record('settings-choice',event.currentTarget.value)}} label={`Settings choice ${value}`}/>)}
    </div>
    <SteadyButton onClick={()=>setDeleteOpen(true)}>Delete selected chats</SteadyButton><API.SteadyDeleteDialog open={deleteOpen} onOpenChange={setDeleteOpen} threads={threads} deleteConversation={thread=>{record('delete-request',thread.threadId);return new Promise<void>((resolve,reject)=>pending.current.push({resolve,reject}))}} onDeleted={()=>record('delete-complete')} onNotice={notice=>record('delete-notice',{tone:notice.tone,count:notice.count})} restoreActiveComposer={()=>{const editor=window.document.querySelector<HTMLElement>('.ProseMirror');editor?.focus();return !!editor}}/>
  </section>
}
function RecoveredSummary(){
 const [value,setValue]=useState('Standalone value'),resolve=useRef<(()=>void)|undefined>(undefined)
 useLayoutEffect(()=>{primitiveControls.settleMenu=()=>resolve.current?.()})
 return <section data-testid="recovered-summary"><h2>Summary and overlay slots</h2><API.SteadySummaryItemGroup style={{width:320}}><API.SteadySummaryItem interactive onClick={()=>record('summary-parent')}><API.SteadySummaryLeading>+</API.SteadySummaryLeading><API.SteadySummaryItemTrigger onClick={()=>record('summary-row')}><API.SteadySummaryLabel description="Standalone description">Standalone source</API.SteadySummaryLabel></API.SteadySummaryItemTrigger><API.SteadySummaryItemActions><API.SteadySummaryIconButton label="Standalone summary action" onClick={()=>record('summary-action')}>+</API.SteadySummaryIconButton></API.SteadySummaryItemActions></API.SteadySummaryItem><API.SteadySummaryItemButton disabled unread><API.SteadySummaryLabel>Disabled source</API.SteadySummaryLabel><API.SteadySummaryMeta>Meta</API.SteadySummaryMeta></API.SteadySummaryItemButton></API.SteadySummaryItemGroup>
  <API.SteadySettingsPopover><API.SteadySettingsPopoverTrigger asChild><SteadyButton>Standalone settings popover</SteadyButton></API.SteadySettingsPopoverTrigger><API.SteadySettingsPopoverContent size="menuWide" variant="comment"><API.SteadySettingsPopoverTitle>Standalone popover</API.SteadySettingsPopoverTitle><API.SteadyInput aria-label="Standalone popover value" value={value} onChange={event=>setValue(event.currentTarget.value)}/></API.SteadySettingsPopoverContent></API.SteadySettingsPopover>
  <API.SteadyContextMenu disableNative items={[{id:'open',label:'Standalone open',onSelect:()=>record('context-open')}]}><SteadyButton>Standalone context menu</SteadyButton></API.SteadyContextMenu>
  <API.SteadyContextMenu trigger="click" disableNative items={[{id:'async',label:'Standalone async action',onSelectWhileOpen:()=>new Promise<void>(next=>{resolve.current=next;record('context-pending')})}]}><SteadyButton>Standalone async menu</SteadyButton></API.SteadyContextMenu>
  <API.SteadyMarqueeText data-testid="standalone-marquee" animate scrollMode="loop" style={{width:120}}>Standalone overflowing source marquee 你好</API.SteadyMarqueeText>
 </section>
}
function Consumer() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  const [value, setValue] = useState(''), [second, setSecond] = useState('second')
  const [model, setModel] = useState('one'), [effort, setEffort] = useState('high')
  const [policy, setPolicy] = useState<ComposerSubmitKey>('enter'), [show, setShow] = useState(true), [disabled, setDisabled] = useState(false)
  const [dialog, setDialog] = useState(false), [active, setActive] = useState('a'), [attachments, setAttachments] = useState<string[]>([])
  const [rows, setRows] = useState([{ id: 'a', title: '任务 A', project: 'Project', status: 'unread' as const }, { id: 'b', title: '任务 B', project: 'Project', status: 'needs-input' as const }, { id: 'c', title: '不可用会话', project: 'Project', disabled: true }])
  const editor = useRef<SteadyComposerEditorHandle>(null), other = useRef<SteadyComposerEditorHandle>(null)
  const [document, setDocument] = useState<ComposerDocumentJSON>()
  useLayoutEffect(() => {
    controls = {
      configure(config) {
        if ('theme' in config) setTheme(config.theme)
        if ('value' in config) { setValue(config.value); setDocument(undefined) }
        if ('policy' in config) setPolicy(config.policy)
        if ('disabled' in config) setDisabled(config.disabled)
        if ('document' in config) setDocument(config.document)
        if ('show' in config) setShow(config.show)
      },
      snapshot: () => ({ value, second, model, effort, active, attachments, events: [...events], document: editor.current?.getDocument(), editors: window.document.querySelectorAll('.ProseMirror').length }),
      ref: () => editor.current,
      other: () => other.current,
    }
  })
  return <SteadyTheme theme={theme}>
    <header><h1>Steady UI</h1><p>同一份组件源码的独立包接入示例</p><SteadyButton data-testid="theme-toggle" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>切换亮暗</SteadyButton></header>
    <section><h2>原有徽标 API</h2><div className="demo-row" data-testid="legacy-badges"><SteadyBadge tone="success">已完成</SteadyBadge><SteadyBadge tone="warning">待审批</SteadyBadge><SteadyBadge outline>本地</SteadyBadge></div>
      <h2>原版变体</h2><div className="demo-row" data-testid="badge-variants">{steadyBadgeVariants.map(variant => <SteadyBadge data-badge-variant={variant} key={variant} variant={variant}>状态 12</SteadyBadge>)}</div></section>
    <section><h2>会话侧栏</h2><SteadySidebar sessions={rows} active={active} onSelect={id => { setActive(id); record('select', id) }} onNew={() => record('new')} onDelete={id => { setRows(rows.filter(row => row.id !== id)); record('delete', id) }} /></section>
    <section><h2>菜单与对话框</h2><SteadyMenu label="会话操作" groups={[{ items: [{ id: 'rename', label: '重命名' }, { id: 'export', label: '导出', children: [{ id: 'markdown', label: 'Markdown' }] }, { id: 'unavailable', label: '不可用项', disabled: true }] }]} onAction={id => record('action', id)} />
      <SteadyButton onClick={() => setDialog(true)}>打开对话框</SteadyButton>
      <SteadyDialog open={dialog} onOpenChange={setDialog} title="确认操作" actions={<SteadyButton onClick={() => { record('confirm'); setDialog(false) }}>确认</SteadyButton>}>保留现有对话框与焦点行为。</SteadyDialog></section>
    <section><h2>模型与推理强度</h2><SteadyModelSelect model={model} models={models} onModelChange={setModel} effort={{value: effort, onChange: setEffort}} /></section>
    <section><h2>完整输入框</h2>{show && <SteadyComposer value={value} onChange={setValue} onSend={submission => record('send', submission)} onStop={() => record('stop')}
      model={model} models={models} onModelChange={setModel} effort={{value: effort, onChange: setEffort}} submitKey={policy} editorRef={editor}
      attachments={attachments} onAttach={files => {setAttachments(files.map(file => file.name)); record('attach', files.map(file => file.name))}} onRemove={index => setAttachments(attachments.filter((_, i) => i !== index))}
      addMenu={({anchorRef, selectFiles}) => <SteadyComposerAddMenu anchorRef={anchorRef} groups={[{id: 'files', title: '内容', items: [{id: 'file', label: '添加文件'}]}]} onAction={id => {record('add', id); if (id === 'file') selectFiles()}} />}
      editor={{disabled, document, onDocumentChange: next => { if (document) setDocument(next) }, onCompositionStateChange: composing => record('composition', composing)}} />}
      <h3>第二个独立编辑器</h3><SteadyComposerEditor ref={other} value={second} onChange={setSecond} onSubmit={submission => record('second-submit', submission)} />
    </section>
    <RecoveredPrimitives/><RecoveredSummary/>
  </SteadyTheme>
}
const root = createRoot(document.getElementById('app')!)
root.render(<StrictMode><Consumer /></StrictMode>)
Object.assign(window, { steadyPackage: {
  exports: Object.keys(API), api: API,
  configure: (config: unknown) => flushSync(() => controls.configure(config)),
  snapshot: () => controls.snapshot(), ref: () => controls.ref(), other: () => controls.other(), clear: () => events.splice(0),
  settleMenu:()=>primitiveControls.settleMenu(),
  settleDelete:(error:string|null)=>primitiveControls.settleDelete(error),
  selectThreads:(ids:string[])=>flushSync(()=>primitiveControls.setThreads(ids.map(threadId=>({threadId,hostId:'local'})))),
  showHostInteraction:(view:HostInteraction)=>flushSync(()=>root.render(
    <StrictMode><SteadyTheme><HostInteractions view={view} record={record}/></SteadyTheme></StrictMode>)),
  unmount: () => flushSync(() => root.unmount()),
  loadIcons: () => import('@steady-ui/studio/icons'),
  loadFinance: () => import('@steady-ui/studio/finance'),
  loadTemplates: () => import('@steady-ui/studio/templates'),
  showInvestmentTemplate: async (view: 'market' | 'portfolio' | 'research') => {
    const templates = await import('@steady-ui/studio/templates')
    const View = {market: templates.SteadyMarketBoardTemplate, portfolio: templates.SteadyPortfolioTemplate,
      research: templates.SteadyQuantResearchTemplate}[view]
    flushSync(() => root.render(<StrictMode><View /></StrictMode>))
  },
  showStockCharts: (stock: API.SteadyStockHistory) => {
    flushSync(() => root.render(<SteadyTheme theme="dark">
      <div style={{ width: 350 }}><API.SteadyStockChart stock={stock} /></div>
      <div style={{ width: 820 }}><API.SteadyStockChart stock={{ ...stock, symbol: 'OTHER', name: '第二张图' }} /></div>
    </SteadyTheme>))
  },
  showStockDay: (stock: API.StockHistory, day?: string) => {
    flushSync(() => root.render(<API.Theme><API.StockChart stock={stock} day={day}
      onDayChange={next => record('stock-day', next)} /></API.Theme>))
  },
  showStockTemplate: async () => {
    const { SteadyStockWorkspaceTemplate } = await import('@steady-ui/studio/templates')
    flushSync(() => root.render(<StrictMode><SteadyStockWorkspaceTemplate /></StrictMode>))
  },
  showDesktopTemplate: async () => {
    const { SteadyDesktopSessionTemplate } = await import('@steady-ui/studio/templates')
    flushSync(() => root.render(<StrictMode><SteadyDesktopSessionTemplate initialScenario="approval" /></StrictMode>))
  },
} })
