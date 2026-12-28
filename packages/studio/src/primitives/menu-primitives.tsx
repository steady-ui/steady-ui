import { useSteadyConfig } from '../tokens/provider'
import {Children,isValidElement,useEffect,useRef,useState} from 'react'
import type {ComponentProps,CSSProperties,ReactNode,PointerEvent} from 'react'
import * as Dropdown from '@radix-ui/react-dropdown-menu'
import {useSteadyPortalTheme} from '../tokens/theme'
import {SourceSwitchVisual} from './switch'
import {SourceTooltipAnchor} from './tooltip'
import assets from '../generated/menu-assets.generated.json'
import '../generated/menu-styles.generated.css'

/** bqtn.Ab / Lhpx.Cu: the menu engine is independent, with original surfaces
 * and caller-provided labels/actions. Browser window blur dismisses the menu. */
export function MenuRoot({children,disabled=false,open:controlledOpen,onOpenChange}:{children:ReactNode;disabled?:boolean;open?:boolean;onOpenChange?:(open:boolean)=>void}){
 const [internalOpen,setInternalOpen]=useState(false),open=!disabled&&(controlledOpen??internalOpen)
 const change=(next:boolean)=>{if(disabled&&next)return;setInternalOpen(next);onOpenChange?.(next)}
 useEffect(()=>{if(disabled)setInternalOpen(false)},[disabled])
 useEffect(()=>{
  if(!open)return
  const close=()=>{setInternalOpen(false);onOpenChange?.(false)}
  window.addEventListener('blur',close)
  return()=>window.removeEventListener('blur',close)
 },[open,onOpenChange])
 return <Dropdown.Root open={open} onOpenChange={change} modal={false}>{children}</Dropdown.Root>
}
export function MenuTrigger({children,disabled=false}:{children:ReactNode;disabled?:boolean}){
 return <Dropdown.Trigger asChild disabled={disabled} aria-disabled={disabled||undefined} onMouseDown={event=>{if(!disabled&&event.button===0&&!event.ctrlKey)event.preventDefault()}}>{children}</Dropdown.Trigger>
}
export function MenuContent({children,side='bottom',align='end',...props}:ComponentProps<typeof Dropdown.Content>&{onOpenAutoFocus?:(event:Event)=>void}){
 const theme=useSteadyPortalTheme(), config=useSteadyConfig()
 return <Dropdown.Portal container={config.portalContainer}><div {...theme} style={{...theme.style,display:'contents'}}><Dropdown.Content {...props} className={['cx-menu-surface',props.className].filter(Boolean).join(' ')}
  side={side} align={align} sideOffset={props.sideOffset??4} collisionPadding={props.collisionPadding??6}
  style={{outline:'none',maxWidth:'min(var(--radix-dropdown-menu-content-available-width), calc(100vw - 16px))',maxHeight:'var(--app-menu-max-height)',
   '--app-menu-max-height':'min(calc((100vh - 16px) / 1), calc(var(--radix-dropdown-menu-content-available-height) / 1 - 2px), calc((100vh - 16px) / 1))',...props.style} as CSSProperties}>{children}</Dropdown.Content></div></Dropdown.Portal>
}
export function MenuChevron(){return <svg {...assets.chevronDown.svg} className="cx-option-chevron"><path {...assets.chevronDown.path}/></svg>}
export function MenuRadioGroup(props:ComponentProps<typeof Dropdown.RadioGroup>){return <Dropdown.RadioGroup {...props}/>}
export function MenuRadioItem({children,disabled,...props}:ComponentProps<typeof Dropdown.RadioItem>){
 return <Dropdown.RadioItem {...props} disabled={disabled} className={['cx-menu-row cx-menu-row-base',!disabled?'group cx-menu-row-interactive':undefined,props.className].filter(Boolean).join(' ')}>
  <div className="cx-menu-row-content"><div className="cx-menu-row-copy"><span className="cx-menu-row-label">{children}</span></div>
   <span className="cx-menu-row-indicator"><Dropdown.ItemIndicator><svg {...assets.check.svg}><path {...assets.check.path}/></svg></Dropdown.ItemIndicator></span>
  </div>
 </Dropdown.RadioItem>
}

export function MenuGroup({children}:{children:ReactNode}){return <Dropdown.Group className="cx-menu-group">{children}</Dropdown.Group>}
/** bqtn.US / ms.CheckboxItem: selection stays open unless explicitly requested. */
export function MenuItemIcon({children,className='',size='sm'}:{children?:ReactNode;className?:string;size?:'xs'|'sm'|'base'|'md'}){return <span className={`inline-flex items-center justify-center leading-none ${{xs:'icon-xs',sm:'icon-sm',base:'icon-base',md:'icon-md'}[size]} shrink-0 opacity-75 group-focus:opacity-100 group-hover:opacity-100 ${className}`}>{children}</span>}
export function MenuCheckboxItem({children,checked,disabled,icon,description,indicator='checkmark',closeOnSelect=false,href,onSelect,tooltipText,switchClassName,switchThumbClassName,...props}:ComponentProps<typeof Dropdown.CheckboxItem>&{icon?:ReactNode;description?:ReactNode;indicator?:'checkmark'|'switch';closeOnSelect?:boolean;href?:string;tooltipText?:ReactNode;switchClassName?:string;switchThumbClassName?:string}){
 const nodes=Children.toArray(children),first=nodes[0],leading=isValidElement(first)&&first.type===MenuItemIcon?first:null
 const label=leading?nodes.slice(1):children
 const content=<div className="cx-menu-row-content" data-menu-row-content>
  {icon!=null||leading!=null?<span className="cx-menu-leading" data-leading-icon-slot="menu">{icon??leading}</span>:null}
  <div className="flex min-w-0 flex-1 flex-col"><span className="truncate">{label}</span>{description!=null&&<span className="text-xs leading-dense whitespace-normal text-tertiary">{description}</span>}</div>
  {indicator==='switch'?<SourceSwitchVisual checked={checked===true} size="sm" trackClassName={switchClassName} thumbClassName={['dropdown-checkbox-switch-thumb',switchThumbClassName].filter(Boolean).join(' ')}/>:<span className="icon-xs shrink-0"><Dropdown.ItemIndicator><svg {...assets.check.svg} className="icon-xs"><path {...assets.check.path}/></svg></Dropdown.ItemIndicator></span>}
 </div>
 const item=<Dropdown.CheckboxItem {...props} checked={checked} disabled={disabled} asChild={href!=null}
  className={['no-drag flex flex-col rounded-xl text-default cx-menu-row-base',disabled?'cursor-default opacity-50':'group cx-menu-row-interactive',href!=null?'focus:!outline-none !text-default':'',props.className].filter(Boolean).join(' ')}
  onSelect={event=>{if(href==null&&!closeOnSelect)event.preventDefault();onSelect?.(event)}}>
  {href==null?content:<a href={href} onClick={disabled?event=>event.preventDefault():undefined} onAuxClick={disabled?event=>event.preventDefault():undefined}>{content}</a>}
 </Dropdown.CheckboxItem>
 return tooltipText?<SourceTooltipAnchor content={<div className="max-w-64 text-pretty">{tooltipText}</div>} side="right">{item}</SourceTooltipAnchor>:item
}
export function MenuSectionLabel({children}:{children:ReactNode}){return <div className="cx-menu-section-label" data-menu-section-label>{children}</div>}
export function MenuTitle({children,className=''}:{children:ReactNode;className?:string}){return <div className={`text-codex-description flex min-h-6 items-center truncate px-row-x py-row-y text-sm leading-4 ${className}`}>{children}</div>}
export function MenuSeparator(){return <div className="w-full px-[var(--app-menu-separator-inset,var(--padding-row-x))] py-[var(--app-menu-separator-gutter,var(--spacing))]"><div className="h-px w-full bg-border"/></div>}
function MenuActionContent({children,icon,shortcut,trailing,chevron}:{children:ReactNode;icon?:ReactNode;shortcut?:string;trailing?:ReactNode;chevron?:ReactNode}){
 return <div className={chevron?'cx-menu-flyout-content':'cx-menu-action-content'} data-menu-row-content>{icon!=null&&<span className="cx-menu-leading" data-leading-icon-slot="menu">{icon}</span>}<span className="cx-menu-action-label">{children}</span>{shortcut&&<span className="cx-menu-shortcut">{shortcut}</span>}{trailing}{chevron}</div>
}
export function MenuItem({children,icon,shortcut,trailing,href,danger,disabled,onSelect,...props}:Omit<ComponentProps<typeof Dropdown.Item>,'children'>&{children:ReactNode;icon?:ReactNode;shortcut?:string;trailing?:ReactNode;href?:string;danger?:boolean}){
 const content=<MenuActionContent icon={icon} shortcut={shortcut} trailing={trailing}>{children}</MenuActionContent>
 return <Dropdown.Item {...props} asChild disabled={disabled} aria-disabled={disabled||props['aria-disabled']} onSelect={onSelect} className={['cx-menu-action cx-menu-row-base',!disabled?'group cx-menu-row-interactive':undefined,href?'focus:!outline-none !text-default':undefined,props.className].filter(Boolean).join(' ')} data-danger={danger||undefined}>
  {href?<a href={href} onClick={disabled?event=>event.preventDefault():undefined} onAuxClick={disabled?event=>event.preventDefault():undefined}>{content}</a>:<div>{content}</div>}
 </Dropdown.Item>
}
/** bqtn.FlyoutSubmenuItem: native Radix navigation, with the source's 200 ms
 * mouse delay. A pending hover cannot override a keyboard interaction. */
export function MenuFlyout({label,icon,disabled,children,defaultOpen=false,trailing,contentClassName,alignToMenuEnd=false}:{label:ReactNode;icon?:ReactNode;disabled?:boolean;children:ReactNode;defaultOpen?:boolean;trailing?:ReactNode;contentClassName?:string;alignToMenuEnd?:boolean}){
 const [open,setOpen]=useState(defaultOpen),timer=useRef<ReturnType<typeof setTimeout>|null>(null),trigger=useRef<HTMLDivElement>(null)
 const surface=useRef<HTMLDivElement>(null)
 const [offset,setOffset]=useState({side:4,align:0}),theme=useSteadyPortalTheme(), config=useSteadyConfig()
 const cancel=()=>{if(timer.current!==null){clearTimeout(timer.current);timer.current=null}}
 useEffect(()=>()=>cancel(),[])
 useEffect(()=>{if(disabled)setOpen(false)},[disabled])
 const hover=(event:PointerEvent<HTMLDivElement>)=>{
  if(disabled||open||event.pointerType!=='mouse'||timer.current!==null)return
  timer.current=setTimeout(()=>{timer.current=null;trigger.current?.focus({preventScroll:true});setOpen(true)},200)
 }
 return <Dropdown.Sub open={!disabled&&open} onOpenChange={next=>{if(next&&timer.current!==null)return;cancel();setOpen(next)}}>
  <Dropdown.SubTrigger ref={trigger} disabled={disabled} className={['cx-menu-sub-trigger cx-menu-row-base',!disabled&&'group'].filter(Boolean).join(' ')} onPointerEnter={hover} onPointerMove={hover} onPointerLeave={event=>{
   cancel()
   // A direct move into a flipped flyout can arrive before Radix records the new pointer direction.
   if(event.relatedTarget instanceof Node&&surface.current?.contains(event.relatedTarget))event.preventDefault()
  }} onKeyDown={cancel} onClick={cancel}>
   <MenuActionContent icon={icon} trailing={trailing} chevron={<svg aria-hidden viewBox={assets.chevronRight.viewBox} className="cx-menu-sub-chevron text-tertiary" dangerouslySetInnerHTML={{__html:assets.chevronRight.body}}/>}>{label}</MenuActionContent>
  </Dropdown.SubTrigger>
  <Dropdown.Portal container={config.portalContainer}><div {...theme} style={{...theme.style,display:'contents'}}><Dropdown.SubContent className={['cx-menu-surface cx-menu-sub-content',contentClassName].filter(Boolean).join(' ')} collisionPadding={6} sticky={alignToMenuEnd?'always':'partial'} sideOffset={offset.side} alignOffset={offset.align}
   ref={node=>{
    surface.current=node
    const entry=trigger.current, menu=entry?.closest('[role=menu]')
    if(!node||!entry||!menu)return
    const row=entry.getBoundingClientRect(),parent=menu.getBoundingClientRect(),css=getComputedStyle(node)
    const next={
     side:4+Math.max(row.left-parent.left,parent.right-row.right,0),
     align:alignToMenuEnd?parent.bottom-row.top-node.offsetHeight:-parseFloat(css.paddingTop)-parseFloat(css.marginTop),
    }
    setOffset(previous=>previous.side===next.side&&previous.align===next.align?previous:next)
   }}
   style={{maxWidth:'min(var(--radix-dropdown-menu-content-available-width), calc(100vw - 16px))',maxHeight:'min(var(--radix-dropdown-menu-content-available-height), calc(100vh - 16px))'}}><div>{children}</div></Dropdown.SubContent></div></Dropdown.Portal>
 </Dropdown.Sub>
}
