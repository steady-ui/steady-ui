import {createElement,useEffect,useRef} from 'react'
import type {RefObject} from 'react'
import '../generated/loading-styles.generated.css'

/** Shared spinning loading glyph used by generic spinners and sidebar indicators. */
export function LoadingGlyph({size,className,decorative=true}:{size?:number;className?:string;decorative?:boolean}={}) {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden={decorative?'true':undefined} style={size!==undefined?{width:size,height:size}:undefined}>
    <path opacity={0.3} d="M18 12C18 8.68629 15.3137 6 12 6C8.68629 6 6 8.68629 6 12C6 15.3137 8.68629 18 12 18C15.3137 18 18 15.3137 18 12ZM20 12C20 16.4183 16.4183 20 12 20C7.58172 20 4 16.4183 4 12C4 7.58172 7.58172 4 12 4C16.4183 4 20 7.58172 20 12Z" fill="currentColor" />
    <path d="M12 4C16.4183 4 20 7.58172 20 12C20 16.4183 16.4183 20 12 20C7.58172 20 4 16.4183 4 12H6C6 15.3137 8.68629 18 12 18C15.3137 18 18 15.3137 18 12C18 8.68629 15.3137 6 12 6V4Z" fill="currentColor" />
  </svg>
}

/** Restart visible indicators on the shared document animation clock. */
export function useLoadingSynchronization(ref:RefObject<HTMLElement|null>,enabled=true,pauseWhenHidden=false,animationName='cx-spin') {
  useEffect(()=>{
    const element=ref.current
    if(!element||!enabled)return
    const document=element.ownerDocument
    let visible=false,disposed=false
    const canAnimate=()=>visible&&!disposed&&element.isConnected&&!document.hidden
    const synchronize=()=>{
      if(pauseWhenHidden)element.style.animationPlayState=canAnimate()?'running':'paused'
      if(canAnimate())queueMicrotask(()=>{
        if(!canAnimate())return
        const animation=element.getAnimations().find(animation=>animation instanceof CSSAnimation&&animation.animationName===animationName)
        if(animation?.playState==='running')animation.ready.then(()=>{if(canAnimate()&&!animation.pending&&animation.playState==='running')animation.startTime=0},()=>{})
      })
    }
    const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{visible=entries.some(entry=>entry.isIntersecting);synchronize()})
    if(observer)observer.observe(element)
    else{visible=true;synchronize()}
    const onAnimationStart=(event:AnimationEvent)=>{if(event.target===element&&event.animationName===animationName)synchronize()}
    document.addEventListener('visibilitychange',synchronize)
    element.addEventListener('animationstart',onAnimationStart)
    return()=>{disposed=true;observer?.disconnect();document.removeEventListener('visibilitychange',synchronize);element.removeEventListener('animationstart',onAnimationStart);if(pauseWhenHidden)element.style.removeProperty('animation-play-state')}
  },[ref,enabled,pauseWhenHidden,animationName])
}

/** Animated loading indicator without the public spinner's caller-owned status announcement. */
export function SourceLoadingIndicator({as='div',className,containerClassName='',animateWhileUnfocused=false}:{as?:'div'|'span';className?:string;containerClassName?:string;animateWhileUnfocused?:boolean}){
 const ref=useRef<HTMLElement>(null)
 useLoadingSynchronization(ref,true,animateWhileUnfocused,'spin')
 return createElement(as,{ref,'data-loading-indicator':'',className:'cx-source-loading '+containerClassName},<LoadingGlyph className={className} decorative={false}/>)
}
