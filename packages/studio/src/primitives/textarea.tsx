import {useCallback,useId,useLayoutEffect,useRef,useState} from 'react'
import type {ComponentProps,ReactNode} from 'react'
import styles from '../generated/input-styles.generated.json'
import '../generated/textarea-styles.generated.css'

export type SteadyTextareaVariant='default'|'display'|'segmented'|'borderless'|'plain'|'feedback'|'outlined'|'editor'|'comparison'|'rounded'|'settings'|'dialog'|'compact'|'ghost'|'code'
export type SourceTextareaProps=ComponentProps<'textarea'>&{variant?:SteadyTextareaVariant;autoResize?:boolean;focusIndicator?:'default'|'none';trailingControl?:ReactNode;footer?:ReactNode;showCount?:boolean;maxRows?:number}
const classes=(...values:unknown[]):string=>values.flat(Infinity).filter(value=>typeof value==='string'&&value).join(' ')

/** zLIa's display text fits the available width, down to the body text size. */
function fitDisplay(element:HTMLTextAreaElement){
 const context=document.createElement('canvas').getContext('2d')
 if(!context||element.clientWidth===0)return
 element.style.fontSize='var(--text-base)'
 const minimum=parseFloat(getComputedStyle(element).fontSize)
 element.style.fontSize=''
 const css=getComputedStyle(element),original=parseFloat(css.fontSize)
 context.font=css.font;context.letterSpacing=css.letterSpacing
 const width=Math.max(...element.value.split('\n').map(line=>context.measureText(line).width))
 const size=Math.max(minimum,Math.min(original,Math.floor(original*(element.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight))/(width||1))))
 element.style.fontSize=`${size}px`;element.style.whiteSpace=size>minimum?'pre':'pre-wrap'
 element.style.paddingBlock='';element.style.minHeight='0';element.style.height='auto'
 const padding=parseFloat(css.paddingTop),content=element.scrollHeight-2*padding
 element.style.minHeight=''
 const vertical=Math.max(padding,(element.clientHeight-content)/2)
 element.style.paddingBlock=`${vertical}px`
 if(!(element.rows===1&&globalThis.CSS?.supports?.('field-sizing','content')))element.style.height=`${content+2*vertical+parseFloat(css.borderTopWidth)+parseFloat(css.borderBottomWidth)}px`
}
function resizeTextarea(element:HTMLTextAreaElement,maxRows?:number){
 const css=getComputedStyle(element)
 const padding=parseFloat(css.paddingTop)+parseFloat(css.paddingBottom)
 const border=parseFloat(css.borderTopWidth)+parseFloat(css.borderBottomWidth)
 const lineHeight=parseFloat(css.lineHeight)||parseFloat(css.fontSize)*1.2
 if(maxRows !== undefined && Number.isFinite(maxRows)){
  element.style.setProperty('--textarea-row-limit',`${Math.max(1,Math.floor(maxRows))*lineHeight+padding+border}px`)
 }else element.style.removeProperty('--textarea-row-limit')
 if(element.rows===1&&globalThis.CSS?.supports?.('field-sizing','content')&&CSS.supports('height','calc-size(auto, size)'))return
 const {height,minHeight,overflowY}=element.style
 const scrollTop=element.scrollTop
 element.style.minHeight='0'
 element.style.height='0'
 element.style.overflowY='hidden'
 const measured=Math.max(element.scrollHeight+border,element.rows*lineHeight+padding+border)
 element.style.height=height
 element.style.minHeight=minHeight
 element.style.overflowY=overflowY
 element.style.setProperty('--textarea-measured-height',`min(${measured}px, var(--textarea-max-height))`)
 element.scrollTop=scrollTop
}

/** zLIa.TM. The existing public Field composes labels and validation copy. */
export function SourceTextarea({variant='default',autoResize=false,focusIndicator='default',trailingControl,footer,showCount=false,maxRows,ref,className,onInput,value,...props}:SourceTextareaProps){
 const input=useRef<HTMLTextAreaElement|null>(null)
 const countId=useId()
 const [localLength,setLocalLength]=useState(()=>String(props.defaultValue??'').length)
 const mergedRef=useCallback((node:HTMLTextAreaElement|null)=>{
  input.current=node
  if(typeof ref==='function'){const cleanup=ref(node);if(typeof cleanup==='function')return()=>{cleanup();input.current=null}}
  else if(ref)ref.current=node
 },[ref])
 useLayoutEffect(()=>{
  const node=input.current
  if(!node)return
  if(variant==='display'){
   const measure=()=>fitDisplay(node)
   measure();const observer=new ResizeObserver(measure);observer.observe(node);document.fonts?.addEventListener('loadingdone',measure)
   return()=>{observer.disconnect();document.fonts?.removeEventListener('loadingdone',measure);node.style.height=''}
  }
  if(!autoResize)return
  resizeTextarea(node,maxRows)
  let width=node.getBoundingClientRect().width
  const observer=new ResizeObserver(()=>{
   const next=node.getBoundingClientRect().width
   if(next!==width){width=next;resizeTextarea(node,maxRows)}
  })
  observer.observe(node)
  return()=>observer.disconnect()
 },[autoResize,maxRows,props.rows,value,variant])
 useLayoutEffect(()=>{
  const node=input.current
  const form=node?.form
  if(!node||value!==undefined||(!showCount&&!autoResize))return
  if(showCount)setLocalLength(node.value.length)
  if(!form)return
  let frame=0
  function reset(){
   cancelAnimationFrame(frame)
   frame=requestAnimationFrame(()=>{
    if(!node)return
    if(showCount)setLocalLength(node.value.length)
    if(variant==='display')fitDisplay(node)
    else if(autoResize)resizeTextarea(node,maxRows)
   })
  }
  form.addEventListener('reset',reset)
  return()=>{form.removeEventListener('reset',reset);cancelAnimationFrame(frame)}
 },[autoResize,maxRows,props.defaultValue,showCount,value,variant])
 const length=value===undefined?localLength:String(value).length
 const count=showCount&&<span id={countId} className="cx-textarea-count">{length}{props.maxLength!==undefined&&` / ${props.maxLength}`}</span>
 const bottom=showCount?<div className="cx-textarea-footer">{footer}{count}</div>:footer
 const common=styles.base
 const appearance=variant==='display'?classes(common,styles.ghostFocus,props.rows===1&&'field-sizing-content','heading-3xl min-h-20 w-full resize-none overflow-hidden rounded-sm bg-transparent px-2 py-1 text-center font-semibold'):
  variant==='segmented'?'w-full min-w-0 min-h-24 resize-y bg-transparent px-3 py-2 text-sm text-default outline-none placeholder:text-codex-description focus:!outline-none disabled:cursor-not-allowed disabled:text-secondary':
  variant==='borderless'?'w-full min-h-0 min-w-0 flex-1 resize-none overflow-y-auto bg-transparent text-base leading-5 text-default outline-none placeholder:text-tertiary forced-colors:focus-visible:outline':
  variant==='plain'?classes(common,'w-full min-h-24 resize-y rounded-md border-transparent bg-transparent p-0 text-sm focus-visible:ring-1 focus-visible:ring-ring'):
  variant==='feedback'?classes('w-full min-w-0 min-h-20 resize-y bg-transparent text-sm text-default placeholder:text-tertiary outline-none',footer==null?'rounded-xl border border-default px-3 py-2 focus:border-ring':'border-0 p-0'):
  variant==='outlined'?classes(common,'field-sizing-content w-full min-h-28 max-h-80 resize-none rounded-3xl border-subtle bg-transparent p-5 text-base leading-6 focus:border-ring'):
  variant==='editor'?classes(common,'w-full min-h-24 resize-y rounded-md border-primary-outline bg-primary-soft px-2.5 py-2 text-sm focus:border-ring disabled:bg-text/5 md:h-33 md:min-h-33 md:rounded-lg md:border-default md:bg-surface md:p-3'):
  variant==='comparison'?classes(common,'w-full min-h-45 resize-none rounded-3xl border-default bg-surface px-6 py-3 text-base leading-7 shadow-sm focus:border-ring focus:ring-1 focus:ring-ring'):
  variant==='rounded'?classes(common,'w-full min-h-26 resize-none rounded-3xl border-subtle bg-surface-secondary/92 px-4 py-4 text-base leading-5 focus:border-ring disabled:bg-text/5'):
  classes(common,'w-full',variant==='settings'?'min-h-9 max-h-30 resize-none overflow-y-auto rounded-lg border-primary-outline bg-surface px-3 py-2 text-sm leading-5 focus:border-ring disabled:bg-text/5':
   ['rounded-md',variant==='dialog'?'text-base':'text-sm',variant==='compact'?'min-h-9 max-h-30 resize-none overflow-y-auto':'min-h-24 resize-y',variant==='ghost'?[styles.ghostFocus,'bg-transparent px-2 py-0.5']:'border-primary-outline bg-primary-soft px-2.5 py-2 focus:border-ring disabled:bg-text/5'])
 const field=<textarea {...props} ref={mergedRef} value={value}
  data-max-rows={autoResize&&maxRows!==undefined&&Number.isFinite(maxRows)||undefined}
  aria-describedby={[props['aria-describedby'],showCount?countId:undefined].filter(Boolean).join(' ')||undefined}
  onInput={event=>{
   if(showCount&&value===undefined)setLocalLength(event.currentTarget.value.length)
   if(variant==='display')fitDisplay(event.currentTarget)
   else if(autoResize)resizeTextarea(event.currentTarget,maxRows)
   onInput?.(event)
  }}
  className={classes('cx-field-textarea',appearance,autoResize&&variant!=='display'&&'cx-textarea-auto-resize',['feedback','settings','compact'].includes(variant)&&footer==null&&focusIndicator==='default'&&'focus:ring-1 focus:ring-ring',variant==='code'&&'font-mono',className)}/>
 if(variant==='feedback'&&footer!=null)return <div className={classes(common,'flex w-full flex-col rounded-xl border-default bg-transparent p-3 focus-within:border-ring',focusIndicator==='default'&&'focus-within:ring-1 focus-within:ring-ring')} aria-invalid={props['aria-invalid']}>{field}{bottom}</div>
 if(variant==='segmented')return <><div className={classes(common,'flex w-full items-start overflow-hidden rounded-xl border-default bg-primary-soft focus-within:border-ring forced-colors:focus-within:outline-2 forced-colors:focus-within:outline-solid',props.disabled&&'bg-text/5')} aria-invalid={props['aria-invalid']}>{field}{trailingControl!=null&&<div className="shrink-0 self-stretch border-s border-default"><div className="flex h-10 items-center">{trailingControl}</div></div>}</div>{bottom}</>
 return bottom!=null&&bottom!==false?<>{field}{bottom}</>:field
}
