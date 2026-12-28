import {useState} from 'react'
import {Plus,File,ArrowUpRight,Copy} from 'lucide-react'
import {SteadyExampleStage as Stage} from './demo-stage'
import {SteadyCheckbox,SteadyOptionMenu} from '../primitives/forms'
import {SteadyMarqueeText} from '../primitives/marquee-text'
import {SteadySummaryItemGroup,SteadySummaryItem,SteadySummaryItemButton,SteadySummaryItemTrigger,SteadySummaryItemLink,SteadySummaryLeading,SteadySummaryLabel,SteadySummaryMeta,SteadySummaryItemActions,SteadySummaryIconButton,SteadySummarySectionActions,SteadySummarySectionIconButton,SteadySummaryActionLink,SteadySummaryAvatarGroup,SteadySummaryAvatarButton} from '../blocks/summary-panel'
export function SummaryPanelExample(){
 const [variant,setVariant]=useState('default'),[comfortable,setComfortable]=useState(false),[disabled,setDisabled]=useState(false),[result,setResult]=useState('')
 return <Stage id="summary-panel"><div className="cx-demo-actions"><SteadyOptionMenu label="面板" value={variant} onChange={setVariant} options={[{value:'default',label:'默认'},{value:'dynamic-isle',label:'动态岛'},{value:'card',label:'卡片'}]}/><SteadyCheckbox label="宽松间距" checked={comfortable} onChange={setComfortable}/><SteadyCheckbox label="禁用行" checked={disabled} onChange={setDisabled}/></div>
  <div className="group/summary-panel group/summary-row-density" data-summary-panel-variant={variant==='dynamic-isle'?variant:'default'} data-summary-panel-density="default" data-summary-row-density={comfortable?'comfortable':'default'} style={{width:360,maxWidth:'100%'}}>
   <div style={{display:'flex',alignItems:'center'}}><span>来源</span><SteadySummarySectionActions><SteadySummarySectionIconButton label="添加来源" onClick={()=>setResult('添加来源')}><Plus/></SteadySummarySectionIconButton></SteadySummarySectionActions></div>
   <SteadySummaryItemGroup className={variant==='card'?'group/summary-card':undefined} data-variant={variant==='card'?'card':undefined}>
    <SteadySummaryItemButton disabled={disabled} unread onClick={()=>setResult('打开文件')}><SteadySummaryLeading><File/></SteadySummaryLeading><SteadySummaryLabel description="项目文件">component-source.tsx</SteadySummaryLabel><SteadySummaryMeta tone="critical">+12</SteadySummaryMeta></SteadySummaryItemButton>
    <SteadySummaryItem interactive disabled={disabled}><SteadySummaryLeading variant="status"><Plus/></SteadySummaryLeading><SteadySummaryItemTrigger disabled={disabled} onClick={()=>setResult('打开详情')}><SteadySummaryLabel>含独立操作的来源</SteadySummaryLabel></SteadySummaryItemTrigger><SteadySummaryItemActions visibility="interaction"><SteadySummaryIconButton label="复制" onClick={()=>setResult('复制来源')}><Copy/></SteadySummaryIconButton></SteadySummaryItemActions></SteadySummaryItem>
    <SteadySummaryItemLink href="https://example.com" onUnmodifiedClick={event=>{event.preventDefault();setResult('打开外部链接')}} contextMenu={{disableNative:true,items:[{id:'copy',label:'复制链接',onSelect:()=>setResult('复制链接')}]}}><SteadySummaryLeading><ArrowUpRight/></SteadySummaryLeading><SteadySummaryLabel>可复用链接与上下文菜单</SteadySummaryLabel></SteadySummaryItemLink>
   </SteadySummaryItemGroup>
   <SteadySummaryItem><SteadySummaryAvatarGroup><SteadySummaryAvatarButton aria-label="子智能体一" onClick={()=>setResult('子智能体一')}>✦</SteadySummaryAvatarButton><SteadySummaryAvatarButton aria-label="子智能体二" onClick={()=>setResult('子智能体二')}>✦</SteadySummaryAvatarButton></SteadySummaryAvatarGroup><SteadySummaryMeta>2 完成</SteadySummaryMeta><SteadySummaryActionLink href="#summary" label="查看全部" onClick={event=>{event.preventDefault();setResult('查看全部')}}><ArrowUpRight/></SteadySummaryActionLink></SteadySummaryItem>
   <SteadyMarqueeText animateOnGroupHover scrollMode="loop" style={{width:200}}>可测量、可调整容器宽度的循环滚动文本示例</SteadyMarqueeText>
  </div><p role="status" className="cx-demo-note">{result}</p>
 </Stage>
}
