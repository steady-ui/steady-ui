import { useSteadyText } from '../tokens/locale'
import {useEffect,useRef} from 'react'
import type {CSSProperties} from 'react'
import type {Terminal} from '@xterm/xterm'
import type {FitAddon} from '@xterm/addon-fit'
import {useSteadyPortalTheme} from '../tokens/theme'
import {fitTerminalPreservingViewport,terminalOutputPreview,terminalTheme} from './terminal-model'
import type {TerminalPreviewChunk} from './terminal-model'
import '@xterm/xterm/css/xterm.css'
import './terminal.css'

export interface SteadyTerminalProps {
  output:string;label?:string;height?:number|string;style?:CSSProperties
  onOpenLink?:(url:string,event:MouseEvent)=>void
  onRenderedOutputReady?:(read:()=>TerminalPreviewChunk[])=>void
}

/** ILoJ.XtermOutputPanel: read-only output rendering, not a terminal process. */
export function SteadyTerminal(inputProps:SteadyTerminalProps){
  const translate = useSteadyText()
  const {output,label=translate('Terminal output', '终端输出'),height=240,style,onOpenLink,onRenderedOutputReady} = inputProps
  const root=useRef<HTMLDivElement>(null),mount=useRef<HTMLDivElement>(null),terminal=useRef<Terminal|null>(null),fit=useRef<FitAddon|null>(null)
  const previous=useRef(''),latest=useRef({output,onOpenLink,onRenderedOutputReady})
  latest.current={output,onOpenLink,onRenderedOutputReady}
  const theme=useSteadyPortalTheme(),themeKey=JSON.stringify(theme.style)
  const updateFont=()=>{
    const element=root.current,instance=terminal.current
    if(!element||!instance)return
    const css=getComputedStyle(element),probe=element.ownerDocument.createElement('span')
    probe.style.fontFamily='var(--cx-terminal-font-family,monospace)';element.append(probe)
    const family=getComputedStyle(probe).fontFamily||'monospace',size=Number.parseFloat(css.getPropertyValue('--font-code-size'))||12
    probe.remove()
    const changed=instance.options.fontFamily!==family||instance.options.fontSize!==size
    instance.options.theme=terminalTheme(element)
    instance.options.fontFamily=family;instance.options.fontSize=size
    if(changed)fitTerminalPreservingViewport(instance,()=>fit.current?.fit())
    if(instance.rows>0)instance.refresh(0,instance.rows-1)
  }
  useEffect(()=>{
    if(!root.current||!mount.current)return
    let disposed=false,cleanup=()=>{}
    void Promise.all([import('@xterm/xterm'),import('@xterm/addon-fit'),import('@xterm/addon-web-links')]).then(([xterm,fitModule,links])=>{
    if(disposed||!root.current||!mount.current)return
    const TerminalConstructor=xterm.Terminal??(xterm as unknown as {default:typeof xterm}).default.Terminal
    const FitConstructor=fitModule.FitAddon??(fitModule as unknown as {default:typeof fitModule}).default.FitAddon
    const LinksConstructor=links.WebLinksAddon??(links as unknown as {default:typeof links}).default.WebLinksAddon
    const instance=new TerminalConstructor({allowProposedApi:true,allowTransparency:true,cursorStyle:'bar',disableStdin:true,fontSize:12,fontFamily:'monospace',letterSpacing:0,lineHeight:1.2,theme:terminalTheme(root.current),linkHandler:{activate:(event,url)=>latest.current.onOpenLink?.(url,event)}})
    const fitter=new FitConstructor()
    terminal.current=instance;fit.current=fitter
    instance.loadAddon(fitter);instance.loadAddon(new LinksConstructor((event,url)=>latest.current.onOpenLink?.(url,event)))
    instance.open(mount.current);updateFont();fitter.fit()
    const text=latest.current.output
    previous.current=text
    if(text)instance.write(text.replace(/\r?\n/gu,'\r\n'),()=>instance.scrollToBottom())
    let rendered:TerminalPreviewChunk[]|undefined
    latest.current.onRenderedOutputReady?.(()=>rendered??terminalOutputPreview(instance))
    const observer=new ResizeObserver(()=>fitter.fit());observer.observe(mount.current)
    const fontLoaded=()=>updateFont()
    document.fonts?.addEventListener('loadingdone',fontLoaded)
    cleanup=()=>{rendered=terminalOutputPreview(instance);observer.disconnect();document.fonts?.removeEventListener('loadingdone',fontLoaded);fit.current=null;terminal.current=null;instance.dispose()}
    })
    return()=>{disposed=true;cleanup()}
  },[])
  useEffect(()=>{updateFont()},[themeKey])
  useEffect(()=>{
    const instance=terminal.current
    if(!instance)return
    const before=previous.current,atBottom=instance.buffer.active.viewportY>=instance.buffer.active.baseY
    if(output.startsWith(before)){const append=output.slice(before.length);if(append)instance.write(append.replace(/\r?\n/gu,'\r\n'),()=>{if(atBottom)instance.scrollToBottom()})}
    else{instance.reset();if(output)instance.write(output.replace(/\r?\n/gu,'\r\n'),()=>{if(atBottom)instance.scrollToBottom()})}
    previous.current=output
  },[output])
  return <div className="cx-terminal" ref={root} data-codex-xterm="true" role="region" aria-label={label} style={{height,...style}}>
    <div className="cx-terminal-padding"><div className="cx-terminal-mount" ref={mount}/></div>
  </div>
}
