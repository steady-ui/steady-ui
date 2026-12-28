import {useLayoutEffect,useRef,useState} from 'react'
import type {ReactNode} from 'react'

/** JlR2's single keyed-child transition. Durations retain the child while
 * CSS controls its visible motion. Interrupted transitions preserve presence. */
export function OverlayTransition({open,children,className,enterDuration=600,exitDuration=300}:{open:boolean;children:ReactNode;className:string;enterDuration?:number;exitDuration?:number}){
 const [state,setState]=useState({present:open,enter:false,active:false,exit:false,interrupted:false})
 const first=useRef(true)
 useLayoutEffect(()=>{
  if(first.current){first.current=false;if(open)return}
  if(!open&&!state.present)return
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){setState({present:open,enter:false,active:false,exit:false,interrupted:false});return}
  setState(previous=>({present:true,enter:open,exit:!open,active:false,interrupted:previous.interrupted||(open?previous.exit:previous.enter)}))
  let timer:ReturnType<typeof setTimeout>|undefined,frame=0,frames=2
  const next=()=>{if(--frames){frame=requestAnimationFrame(next);return}setState(previous=>({...previous,active:true,interrupted:false}));timer=setTimeout(()=>setState({present:open,enter:false,active:false,exit:false,interrupted:false}),open?enterDuration:exitDuration)}
  frame=requestAnimationFrame(next)
  return()=>{cancelAnimationFrame(frame);if(timer)clearTimeout(timer)}
  // The original lifecycle changes only when shouldRender changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[open,enterDuration,exitDuration])
 return <span className={className} data-entering={state.enter?'':undefined} data-entering-active={state.enter&&state.active?'':undefined} data-exiting={state.exit?'':undefined} data-exiting-active={state.exit&&state.active?'':undefined} data-interrupted={state.interrupted?'':undefined}>{state.present?children:null}</span>
}
