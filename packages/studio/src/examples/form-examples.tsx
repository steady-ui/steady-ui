import { DatePickerInput } from '../primitives/date-picker-input'
import { useState } from 'react'
import { parseDate } from '@internationalized/date'
import { Copy, Plus, Trash2 } from 'lucide-react'
import { SteadySwitch } from '../primitives/controls'
import { SteadyButton, SteadyLinkButton, SteadyCalendar, SteadyCheckbox, SteadyIconButton, SteadyInput, SteadyRadioGroup, SteadySearchField, SteadySelect, SteadySlider, SteadyTextarea } from '../primitives/forms'
import type {SteadyButtonColor,SteadyButtonSize,SteadyTextareaVariant} from '../primitives/forms'
import buttonStyles from '../generated/button-styles.generated.json'
import { SteadyExampleStage as Stage } from './demo-stage'

export function ButtonExample() {
  const [result, setResult] = useState('')
  const [color,setColor]=useState<SteadyButtonColor>('primary'),[size,setSize]=useState<SteadyButtonSize>('default'),[loading,setLoading]=useState(false)
  return <Stage id="button"><div className="cx-demo-actions">
    <SteadyButton tone="solid" onClick={() => setResult('已新建会话')}>新建会话</SteadyButton>
    <SteadyButton onClick={() => setResult('已保存草稿')}>保存草稿</SteadyButton>
    <SteadyButton tone="ghost" onClick={() => setResult('已取消')}>取消</SteadyButton>
    <SteadyButton tone="danger" onClick={() => setResult('已清空示例')}>清空</SteadyButton>
    <SteadyButton size="action" tone="solid" onClick={() => setResult('已新建会话')}>新建</SteadyButton>
    <SteadyButton disabled>不可用</SteadyButton>
  </div><div className="cx-demo-actions"><SteadySelect label="源码颜色变体" options={Object.keys(buttonStyles.colors).map(value=>({value,label:value}))} value={color} onChange={value=>setColor(value as SteadyButtonColor)}/><SteadySelect label="源码尺寸变体" options={Object.keys(buttonStyles.sizes).map(value=>({value,label:value}))} value={size} onChange={value=>setSize(value as SteadyButtonSize)}/><SteadyCheckbox label="加载中" checked={loading} onChange={setLoading}/></div>
  <div className="cx-demo-actions"><SteadyButton color={color} size={size} loading={loading} onClick={()=>setResult('已调用所选按钮变体')}>执行操作</SteadyButton><SteadyLinkButton color="outline" href="#button-link" onClick={event=>{event.preventDefault();setResult('已调用链接动作')}}>链接式按钮</SteadyLinkButton><SteadyLinkButton href="#button-link" disabled>不可用链接</SteadyLinkButton></div>
  <p className="cx-demo-note" role="status">{result}</p></Stage>
}

export function IconButtonExample() {
  const [result, setResult] = useState('')
  return <Stage id="icon-button"><div className="cx-demo-actions">
    <SteadyIconButton label="添加文件" icon={<Plus aria-hidden />} onClick={() => setResult('已添加文件')} />
    <SteadyIconButton label="复制示例" icon={<Copy aria-hidden />} onClick={() => setResult('已触发复制操作')} />
    <SteadyIconButton label="删除文件" icon={<Trash2 aria-hidden />} disabled />
  </div><p className="cx-demo-note" role="status">{result}</p></Stage>
}

export function InputExample() {
  const [name, setName] = useState('ui-reference')
  return <Stage id="input"><div className="cx-demo-stack">
    <SteadyInput label="项目名" variant="default" value={name} onChange={(event) => setName(event.currentTarget.value)}
      help="显示在项目侧栏。" error={name.trim() ? undefined : '请输入项目名。'} />
    <SteadyInput label="工作区路径" variant="outlined" defaultValue="~/projects" />
    <div className="cx-input-extra"><SteadyInput label="账号" variant="field" defaultValue="local" />
    <SteadyInput label="工作区显示名" variant="form" placeholder="输入名称…" /></div>
    <SteadyInput label="版本" variant="plain" value="0.44.0" readOnly />
  </div></Stage>
}

export function TextareaExample() {
  const [text, setText] = useState('')
  const [variant,setVariant]=useState<SteadyTextareaVariant>('default'),[autoResize,setAutoResize]=useState(false)
  const variants:SteadyTextareaVariant[]=['default','display','segmented','borderless','plain','feedback','outlined','editor','comparison','rounded','settings','dialog','compact','ghost','code']
  return <Stage id="textarea"><div className="cx-demo-stack"><div className="cx-demo-actions"><SteadySelect label="源码变体" options={variants.map(value=>({value,label:value}))} value={variant} onChange={value=>setVariant(value as SteadyTextareaVariant)}/><SteadyCheckbox label="自动高度" checked={autoResize} onChange={setAutoResize}/></div><SteadyTextarea label="项目说明" placeholder="写下交接信息…" maxLength={120} variant={variant} autoResize={autoResize} rows={autoResize?1:3}
    showCount maxRows={5} footer={<span>交接备注</span>} trailingControl={variant==='segmented'?<SteadyButton size="fieldControl" onClick={()=>setText('')}>清空</SteadyButton>:undefined}
    value={text} onChange={(event) => setText(event.currentTarget.value)} /></div></Stage>
}

export function SearchExample() {
  const [query, setQuery] = useState('')
  const results = ['README.md', 'src/components.tsx', 'src/theme.css'].filter((name) => name.toLowerCase().includes(query.toLowerCase().trim()))
  return <Stage id="search-field"><div className="cx-demo-stack">
    <SteadySearchField label="搜索文件" value={query} onChange={setQuery} />
    <p role="status" className="cx-demo-note">{results.join(' · ') || '没有匹配文件'}</p>
  </div></Stage>
}

export function CheckboxExample() {
  const [readme, setReadme] = useState(true)
  const [styles, setStyles] = useState(false)
  return <Stage id="checkbox"><div className="cx-demo-mini">
    <SteadyCheckbox label="选择所有文件" checked={readme === styles ? readme : 'mixed'} onChange={(checked) => { setReadme(checked); setStyles(checked) }} />
    <SteadyCheckbox label="README.md" checked={readme} onChange={setReadme} />
    <SteadyCheckbox label="theme.css" checked={styles} onChange={setStyles} />
    <SteadyCheckbox label="受保护的文件" checked={false} disabled onChange={() => {}} />
    <SteadyCheckbox label="已选中的受保护文件" checked disabled onChange={() => {}} />
  </div></Stage>
}

export function RadioExample() {
  const [value, setValue] = useState('workspace')
  return <Stage id="radio"><div className="cx-demo-mini">
    <SteadyRadioGroup label="允许访问" value={value} onChange={setValue} options={[
      { value: 'read', label: '只读' }, { value: 'workspace', label: '工作区' }, { value: 'all', label: '完全访问', disabled: true },
    ]} />
  </div></Stage>
}

export function SwitchExample() {
  const [checked, setChecked] = useState(true)
  const [hints, setHints] = useState(false)
  return <Stage id="switch"><div className="cx-demo-stack">
    <div className="cx-demo-actions"><SteadySwitch label="显示使用提示" checked={hints} onChange={setHints} />显示使用提示</div>
    <div className="cx-demo-actions"><SteadySwitch label="任务通知" tone="accent" checked={checked} onChange={setChecked} />任务通知</div>
  </div></Stage>
}

export function SelectExample() {
  const [value, setValue] = useState('zh')
  return <Stage id="select"><div className="cx-demo-mini"><SteadySelect label="界面语言" value={value} onChange={setValue} options={[
    { value: 'zh', label: '简体中文' }, { value: 'en', label: 'English' }, { value: 'ja', label: '日本語' },
  ]} /></div></Stage>
}

export function SliderExample() {
  const [size, setSize] = useState(13)
  return <Stage id="slider"><div className="cx-demo-mini"><SteadySlider label="编辑器字号" value={size} onChange={setSize} unit=" px" />
    <div className="cx-demo-actions"><code style={{ fontSize: size }}>const ready = true</code><SteadyButton tone="ghost" onClick={() => setSize(13)}>重置</SteadyButton></div>
  </div></Stage>
}

export function CalendarExample() {
  const [date, setDate] = useState(parseDate('2026-11-10'))
  return <Stage id="calendar"><SteadyCalendar value={date} onChange={setDate} /><p className="cx-demo-note" role="status">已选：{date.toString()}</p></Stage>
}

export function DatePickerInputExample() {
  return <Stage id="date-picker-input"><DatePickerInput defaultValue={['2026-03-02', '2026-03-06']} /></Stage>
}
