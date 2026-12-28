import { useState } from 'react'
import { Archive, Download, Keyboard, PanelLeft, Pencil, Search } from 'lucide-react'
import { SteadyDialog,SteadyDialogBody,SteadyDialogSection,SteadyDialogFooter,SteadyDialogHeader,SteadyDialogFormRow,SteadyDialogFieldStack } from '../primitives/controls'
import { SteadyAlert, SteadyBadge, SteadyDivider, SteadyEmptyState, SteadySessionIndicator, SteadySkeleton, SteadySpinner, SteadyToast } from '../primitives/feedback'
import { SteadyButton, SteadyCheckbox, SteadyInput, SteadySearchField,SteadyOptionMenu } from '../primitives/forms'
import {SteadyContextMenu} from '../primitives/context-menu'
import {SteadySettingsPopover,SteadySettingsPopoverAnchor,SteadySettingsPopoverTrigger,SteadySettingsPopoverContent,SteadySettingsPopoverTitle} from '../primitives/settings-popover'
import type {SteadySettingsPopoverContentProps} from '../primitives/settings-popover'
import {SteadyMenuRoot,SteadyMenuTrigger,SteadyMenuContent,SteadyMenuGroup,SteadyMenuSectionLabel,SteadyMenuTitle,SteadyMenuSeparator,SteadyMenuItem,SteadyMenuFlyout,SteadyMenuCheckboxItem,SteadyMenuItemIcon} from '../primitives/overlays'
import { SteadyCommandPalette, SteadyMenu, SteadyPopover, SteadyTooltip } from '../primitives/overlays'
import { SteadyExampleStage as Stage } from './demo-stage'
import { steadyBadgeVariants } from '../primitives/badge-variants'

export function MenuExample() {
  const [result, setResult] = useState('')
  const [checked,setChecked]=useState<Record<string,boolean|'mixed'>>({details:false,activity:true,partial:'mixed'})
  const labels: Record<string, string> = { rename: '重命名', archive: '归档', text: '导出为纯文本', markdown: '导出为 Markdown' }
  return <Stage id="menu"><div className="cx-demo-actions cx-demo-trigger"><SteadyMenu label="会话操作" onAction={(id) => setResult(labels[id]??id)} onCheckedChange={(id,value)=>setChecked(previous=>({...previous,[id]:value}))} groups={[
    { title: '会话', items: [{ id: 'rename', label: '重命名', shortcut: '⌥⌘R', icon: <Pencil aria-hidden /> }, { id: 'export', label: '导出', icon: <Download aria-hidden />, children: [
      { id: 'text', label: '纯文本' }, { id: 'markdown', label: 'Markdown' },
    ] }] }, {title:'显示',items:[{id:'details',label:'显示详细信息',checked:checked.details,description:'选择后保留菜单。'},{id:'activity',label:'活动提示',checked:checked.activity,indicator:'switch'},{id:'partial',label:'部分选择',checked:checked.partial}]}, { items: [{ id: 'archive', label: '归档', icon: <Archive aria-hidden />, danger: true }] },
  ]} /><MenuSlotsExample/></div><p role="status" className="cx-demo-note">{result && `已选择：${result}`}</p></Stage>
}

export function PopoverExample() {
  const [value, setValue] = useState('核对亮暗主题')
  const [draft, setDraft] = useState(value)
  return <Stage id="popover"><div className="cx-demo-actions cx-demo-trigger">
    <SteadyPopover label="编辑会话标题" title="重命名会话">{(close) =>
      <form className="cx-demo-mini" onSubmit={(event) => {
        event.preventDefault()
        if (draft.trim()) { setValue(draft.trim()); close() }
      }}>
        <SteadyInput label="会话标题" value={draft} onChange={(event) => setDraft(event.currentTarget.value)} />
        <SteadyButton type="submit" tone="solid" disabled={!draft.trim()}>保存标题</SteadyButton>
      </form>}</SteadyPopover><span role="status">{value}</span>
  </div></Stage>
}

export function TooltipExample() {
  return <Stage id="tooltip"><div className="cx-demo-actions">
    <SteadyTooltip label="搜索" icon={<Search aria-hidden />} text="打开搜索" shortcut="⌘ K" />
    <SteadyTooltip label="切换侧栏" icon={<PanelLeft aria-hidden />} text="切换侧栏" shortcut="⌘ B" />
    <SteadyTooltip label="快捷键" icon={<Keyboard aria-hidden />} text="键盘快捷键" />
  </div></Stage>
}

export function DialogExample() {
  const [open, setOpen] = useState(false)
  const [result, setResult] = useState('')
  const [variant, setVariant] = useState<'default' | 'compact' | 'confirmation'>('default')
  const [size, setSize] = useState<'sm' | 'md' | 'lg'>('md')
  const [iconVariant, setIconVariant] = useState('default')
  const [loading, setLoading] = useState(false)
  return <Stage id="dialog"><div className="cx-demo-actions cx-demo-trigger"><SteadyButton tone="solid" onClick={() => setOpen(true)}>打开弹窗</SteadyButton></div>
    <div className="cx-demo-actions">
      <SteadyOptionMenu label="弹窗外观" value={variant} onChange={value => setVariant(value as 'default' | 'compact' | 'confirmation')} options={[
        { value: 'default', label: '工作台默认' },
        { value: 'compact', label: '紧凑确认' },
        { value: 'confirmation', label: '居中确认' },
      ]} />
      <SteadyOptionMenu label="弹窗宽度" value={size} onChange={value => setSize(value as 'sm' | 'md' | 'lg')} options={[
        { value: 'sm', label: 'sm · 420px' },
        { value: 'md', label: 'md · 540px' },
        { value: 'lg', label: 'lg · 780px' },
      ]} />
      <SteadyOptionMenu label="头部图标容器" value={iconVariant} onChange={setIconVariant} options={[
        { value: 'default', label: '默认' },
        { value: 'outlinedCircle', label: '圆形边框' },
        { value: 'plain', label: '透明' },
      ]} />
      <SteadyCheckbox label="头部加载中" checked={loading} onChange={setLoading} />
    </div>
    <p role="status" className="cx-demo-note">{result}</p>
    <SteadyDialog
      title={variant === 'default' ? '推送模板核验' : '保存偏好？'}
      description={variant === 'default' ? '检查各渠道触达口径，确认无误后再应用到当前工作区。' : undefined}
      headerMeta={variant === 'default' ? <>
        <SteadyBadge tone="info">运营模板</SteadyBadge>
        <SteadyBadge>资讯</SteadyBadge>
        <code>e6d64720e8de4d81a7918be39e912f8a</code>
      </> : undefined}
      variant={variant}
      size={variant === 'compact' ? undefined : size}
      headerProps={variant === 'default' && !loading ? undefined : { icon: <Archive aria-hidden width={18} height={18} />, iconVariant, iconLoading: loading }}
      footerStart={variant === 'default' ? '更新于 2026-12-21 · 按 Esc 关闭' : undefined}
      open={open}
      onOpenChange={setOpen}
      actions={<>
        <SteadyButton onClick={() => setOpen(false)}>取消</SteadyButton>
        <SteadyButton tone="solid" onClick={() => { setResult('偏好已保存'); setOpen(false) }}>保存</SteadyButton>
      </>}
    >
      {variant === 'default' ? (
        <div className="cx-demo-stack">
          <SteadyAlert tone="info" title="建议核验">
            按时段和人群核对响应，检查消息是否直达目标详情。工具型提醒可能已在通知内满足需求。
          </SteadyAlert>
          <SteadyDivider label="状态概览" labelPosition="start" />
          <p>固定顶栏与底栏在长内容滚动时保持常驻，嵌套提示与数据卡片使用重映射的层级表面。</p>
        </div>
      ) : (
        '这些偏好会用于当前工作区。'
      )}
    </SteadyDialog>
    <SteadyDialogBody><SteadyDialogSection><SteadyDialogHeader title="共享内容布局" subtitle="正文、分区、标题和页脚均使用同一套可复用部件。"/></SteadyDialogSection><SteadyDialogSection><SteadyDialogFieldStack><SteadyDialogFormRow>第一行内容</SteadyDialogFormRow><SteadyDialogFormRow>第二行内容</SteadyDialogFormRow></SteadyDialogFieldStack></SteadyDialogSection><SteadyDialogSection><SteadyDialogFooter><SteadyButton onClick={()=>setOpen(true)}>预览弹窗</SteadyButton></SteadyDialogFooter></SteadyDialogSection></SteadyDialogBody>
  </Stage>
}

export function CommandExample() {
  const [open, setOpen] = useState(false)
  const [result, setResult] = useState('')
  const [vimBindings, setVimBindings] = useState(false)
  return <Stage id="command-palette"><div className="cx-demo-actions cx-demo-trigger"><SteadyButton onClick={() => setOpen(true)}>打开命令面板</SteadyButton>
    <SteadyCheckbox label="启用 Vim 键盘导航" checked={vimBindings} onChange={setVimBindings} />
  </div>
    <p role="status" className="cx-demo-note">{result && `已选择：${result}`}</p>
    <div className="cx-overlay-card cx-modal cx-dialog cx-command-card" aria-hidden="true">
      <div className="cx-search"><Search aria-hidden />搜索文件、会话或命令…</div>
      <ul><li aria-selected="true">theme.css <small>文件</small></li><li>打开设置 <small>命令</small></li></ul>
    </div>
    <SteadyCommandPalette open={open} onOpenChange={setOpen} vimBindings={vimBindings} onSelect={(item) => setResult(item.label)} commands={[
      { id: 'new', label: '新建会话', group: '命令' }, { id: 'settings', label: '打开设置', group: '命令' },
      { id: 'css', label: 'theme.css', group: '文件', detail: 'src/theme.css' },
      { id: 'readme', label: 'README.md', group: '文件', detail: '工作区文档' },
    ]} /></Stage>
}

const badgeGroups: readonly { title: string; variants: readonly (typeof steadyBadgeVariants)[number][] }[] = [
  { title: '语义状态', variants: ['info', 'success', 'warning', 'caution', 'danger', 'offer', 'promotion', 'recording'] },
  { title: '中性与描边', variants: ['default', 'neutral', 'neutralCompact', 'outline', 'outlinePill', 'catalog', 'catalogDisabled', 'recipient'] },
  { title: '计数与提示', variants: ['unread', 'count', 'infoPill', 'tip', 'tipInset', 'themeBlue'] },
  { title: '特殊标识', variants: ['internal', 'reserve', 'identity'] },
]

export function BadgeExample() {
  return <Stage id="badge">
    <div className="cx-badge-showcase">
      <div className="cx-badge-group">
        <span className="cx-badge-group-label">常用语义</span>
        <div className="cx-demo-actions">
          <SteadyBadge tone="info">Beta</SteadyBadge><SteadyBadge tone="success">已完成</SteadyBadge><SteadyBadge tone="warning">待审批</SteadyBadge>
          <SteadyBadge tone="danger">失败</SteadyBadge><SteadyBadge outline>本地</SteadyBadge>
        </div>
      </div>
      <div className="cx-badge-variant-groups" aria-label="原版徽标变体">
        {badgeGroups.map(group => <div key={group.title} className="cx-badge-group">
          <span className="cx-badge-group-label">{group.title}</span>
          <div className="cx-demo-actions">{group.variants.map(variant =>
            <SteadyBadge key={variant} variant={variant}>{variant === 'count' || variant === 'unread' ? '12' : variant}</SteadyBadge>)}</div>
        </div>)}
      </div>
    </div>
  </Stage>
}

export function SessionIndicatorExample() {
  return <Stage id="session-indicator"><div className="cx-demo-actions">
    <span className="cx-demo-actions"><SteadySessionIndicator status="running" /><span aria-hidden="true">输出中</span></span>
    <span className="cx-demo-actions"><SteadySessionIndicator status="unread" /><span aria-hidden="true">未读</span></span>
    <SteadySessionIndicator status="needs-input" />
  </div></Stage>
}

export function SpinnerExample() {
  const [loading, setLoading] = useState(true)
  return <Stage id="spinner"><div className="cx-demo-actions">{loading ? <SteadySpinner label="正在加载会话" /> : <SteadyBadge tone="success">已完成</SteadyBadge>}
    <SteadyButton onClick={() => setLoading(!loading)}>{loading ? '完成加载' : '再次加载'}</SteadyButton>
  </div></Stage>
}

export function SkeletonExample() {
  const [loading, setLoading] = useState(true)
  return <Stage id="skeleton"><div className="cx-demo-stack">
    {loading ? <SteadySkeleton rows={3} /> : <div><strong>工作区检查</strong><p>类型检查和构建均已完成。</p></div>}
    <div className="cx-demo-actions"><SteadyButton onClick={() => setLoading(!loading)}>{loading ? '显示内容' : '重新加载'}</SteadyButton></div>
  </div></Stage>
}

export function EmptyExample() {
  const [value, setValue] = useState('unknown')
  return <Stage id="empty-state"><div className="cx-demo-stack">
    <SteadySearchField label="查找会话" value={value} onChange={setValue} />
    {'核对亮暗主题'.includes(value) ? <p>核对亮暗主题</p> :
      <SteadyEmptyState title="没有匹配的会话" description="试试别的关键词。" action={<SteadyButton onClick={() => setValue('')}>重置搜索</SteadyButton>} />}
  </div></Stage>
}

export function AlertExample() {
  const [failed, setFailed] = useState(true)
  return <Stage id="inline-alert"><div className="cx-demo-stack">
    <SteadyAlert tone={failed ? 'danger' : 'success'} title={failed ? '无法加载工作区' : '工作区已加载'}>
      {failed ? '请检查工作区路径后重试。' : '可以继续处理当前任务。'}
    </SteadyAlert><div className="cx-demo-actions"><SteadyButton onClick={() => setFailed(!failed)}>{failed ? '重试' : '重置状态'}</SteadyButton></div>
  </div></Stage>
}

export function ToastExample() {
  const [visible, setVisible] = useState(true)
  return <Stage id="toast"><div className="cx-demo-stack">
    {visible && <SteadyToast text="偏好已保存" onDismiss={() => setVisible(false)} />}
    <div className="cx-demo-actions"><SteadyButton disabled={visible} onClick={() => setVisible(true)}>显示通知</SteadyButton></div>
  </div></Stage>
}

export function DividerExample() {
  return <Stage id="divider"><div className="cx-demo-mini"><div className="cx-demo-actions">
    <span>会话</span><SteadyDivider vertical /><span>工作区</span></div><SteadyDivider label="最近打开" labelPosition="start" />
  </div></Stage>
}

export function SettingsPopoverExample(){
 const [size,setSize]=useState('default'),[variant,setVariant]=useState('default'),[value,setValue]=useState('来源主题')
 return <Stage id="settings-popover"><div className="cx-demo-actions"><SteadyOptionMenu label="宽度" value={size} onChange={setSize} options={['anchor','content','default','extraLarge','large','menuWide','railMenu','wide','workspace'].map(value=>({value,label:value}))}/><SteadyOptionMenu label="外观" value={variant} onChange={setVariant} options={['default','menu','comment'].map(value=>({value,label:value}))}/></div>
  <SteadySettingsPopover><SteadySettingsPopoverAnchor asChild><div className="cx-demo-trigger"><SteadySettingsPopoverTrigger asChild><SteadyButton>打开设置浮层</SteadyButton></SteadySettingsPopoverTrigger></div></SteadySettingsPopoverAnchor><SteadySettingsPopoverContent size={size as SteadySettingsPopoverContentProps['size']} variant={variant as SteadySettingsPopoverContentProps['variant']}><SteadySettingsPopoverTitle>设置浮层</SteadySettingsPopoverTitle><SteadyInput aria-label="浮层内容" value={value} onChange={event=>setValue(event.currentTarget.value)}/></SteadySettingsPopoverContent></SteadySettingsPopover>
 </Stage>
}
export function ContextMenuExample(){
 const [result,setResult]=useState(''),[checked,setChecked]=useState(true)
 const items=[{id:'open',label:'打开',accelerator:'CmdOrCtrl+Shift+O',onSelect:()=>setResult('打开')},{id:'check',type:'checkbox' as const,label:'显示详情',checked,onSelect:()=>setChecked(value=>!value)},{id:'submenu',label:'更多',submenu:[{id:'copy',label:'复制',onSelect:()=>setResult('复制')}]},{id:'disabled',label:'不可用操作',enabled:false},{id:'delete',label:'删除',tone:'danger' as const,onSelect:()=>setResult('删除')}]
 return <Stage id="context-menu"><div className="cx-demo-actions"><SteadyContextMenu disableNative items={items}><SteadyButton>右键或 Shift+F10</SteadyButton></SteadyContextMenu><SteadyContextMenu trigger="click" disableNative items={items}><SteadyButton>点击菜单</SteadyButton></SteadyContextMenu></div><p role="status" className="cx-demo-note">{result}</p></Stage>
}
export function MenuSlotsExample(){
 const [checked,setChecked]=useState(true)
 return <SteadyMenuRoot><SteadyMenuTrigger><SteadyButton>组合菜单子件</SteadyButton></SteadyMenuTrigger><SteadyMenuContent align="start" className="cx-thread-menu"><SteadyMenuTitle>显示选项</SteadyMenuTitle><SteadyMenuGroup><SteadyMenuSectionLabel>详情</SteadyMenuSectionLabel><SteadyMenuCheckboxItem checked={checked} onCheckedChange={value=>setChecked(value===true)} indicator="switch" tooltipText="选择后保留菜单"><SteadyMenuItemIcon><PanelLeft width={16} height={16}/></SteadyMenuItemIcon>显示详情</SteadyMenuCheckboxItem></SteadyMenuGroup><SteadyMenuSeparator/><SteadyMenuFlyout label="更多"><SteadyMenuItem onSelect={()=>setChecked(false)}>重置</SteadyMenuItem></SteadyMenuFlyout><SteadyMenuItem href="#menu-example" disabled>不可用链接</SteadyMenuItem></SteadyMenuContent></SteadyMenuRoot>
}
