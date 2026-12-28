import { useSteadyConfig } from '../tokens/provider'
import {useRef,useState} from 'react'
import type {ReactNode} from 'react'
import * as Popover from '@radix-ui/react-popover'
import {SteadyButton} from './button'
import {useSteadyPortalTheme} from '../tokens/theme'
import {OverlayTransition} from '../tokens/overlay-transition'
import '../generated/overlay-styles.generated.css'
export {SourceSettingsPopoverContent} from './settings-popover'
export {SourceTooltip,SourceTooltipAnchor} from './tooltip'

/** bFOP. Public title/children are caller-owned content slots. */
export function SourcePopover({label,title,children,triggerLabel}:{label:string;title:string;triggerLabel?:string;children:ReactNode|((close:()=>void)=>ReactNode)}){
 const [open,setOpen]=useState(false),trigger=useRef<HTMLButtonElement>(null),content=useRef<HTMLDivElement>(null),theme=useSteadyPortalTheme(),config=useSteadyConfig()
 const close=()=>setOpen(false)
 return <Popover.Root open={open} onOpenChange={setOpen}><Popover.Trigger asChild><SteadyButton ref={trigger} aria-label={triggerLabel} tone={triggerLabel ? "ghost" : undefined}>{label}</SteadyButton></Popover.Trigger>
  <Popover.Portal forceMount container={trigger.current?.closest<HTMLElement>('[role=dialog]')??config.portalContainer}><div {...theme} style={{...theme.style,display:'contents'}}><OverlayTransition open={open} className="cx-popover-transition">
   <Popover.Content forceMount ref={content} className="cx-source-popover" aria-label={title} side="bottom" align="start" sideOffset={8} alignOffset={-5} collisionPadding={20} hideWhenDetached
    onOpenAutoFocus={event=>{event.preventDefault();content.current?.focus({preventScroll:true})}}
    onKeyDown={event=>{
     if(event.key==='Tab'&&event.shiftKey&&event.target===event.currentTarget){
      event.preventDefault();event.stopPropagation()
      const targets=event.currentTarget.querySelectorAll<HTMLElement>('button,input,select,textarea,a[href],[tabindex="0"]')
      targets.item(targets.length-1)?.focus()
     }
    }}>
    <h3>{title}</h3>{typeof children==='function'?children(close):children}
   </Popover.Content>
  </OverlayTransition></div></Popover.Portal>
 </Popover.Root>
}

