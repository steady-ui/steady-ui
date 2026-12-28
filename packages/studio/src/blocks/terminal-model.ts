import type {CSSProperties} from 'react'
import type {IBufferCell,ITheme,Terminal} from '@xterm/xterm'
import colors from '../generated/terminal-colors.generated.json'

export type TerminalPreviewChunk={text:string;style?:CSSProperties}

/** uRQy.K: resolve the scoped theme through CSS before handing it to xterm. */
export function terminalTheme(element:HTMLElement):ITheme {
  const css=getComputedStyle(element),root=getComputedStyle(element.ownerDocument.documentElement)
  const probe=element.ownerDocument.createElement('span')
  element.append(probe)
  const resolve=(name:string)=>{
    const value=css.getPropertyValue(name).trim()||root.getPropertyValue(name).trim()
    if(!value)return undefined
    probe.style.color=value
    return getComputedStyle(probe).color||value
  }
  const theme:ITheme & Record<string,string|undefined>={
    background:resolve('--color-codex-terminal-background')||css.backgroundColor,
    foreground:resolve('--color-codex-terminal-foreground')||css.color,
    cursor:resolve('--color-codex-terminal-foreground')||css.color,
    selectionBackground:resolve('--color-codex-terminal-selection'),
    selectionInactiveBackground:resolve('--color-codex-terminal-selection-inactive'),
  }
  for(const [name,variable]of colors.ansi)theme[name]=resolve(variable)
  probe.remove()
  return theme
}

/** uRQy.q: xterm's ANSI, 256-color and RGB attributes remain semantic CSS. */
export function terminalColor(index:number,rgb:boolean,isDefault:boolean){
  if(isDefault)return undefined
  if(rgb)return '#'+index.toString(16).padStart(6,'0')
  if(index<16)return `var(${colors.ansi[index][1]})`
  if(index>=232){const gray=8+(index-232)*10;return `rgb(${gray}, ${gray}, ${gray})`}
  const levels=[0,95,135,175,215,255],color=index-16
  return `rgb(${levels[Math.floor(color/36)]}, ${levels[Math.floor(color/6)%6]}, ${levels[color%6]})`
}
function previewStyle(cell:IBufferCell,brightBold:boolean):CSSProperties{
  const inverse=!!cell.isInverse()
  let foreground=inverse?cell.getBgColor():cell.getFgColor()
  const rgb=inverse?!!cell.isBgRGB():!!cell.isFgRGB(),isDefault=inverse?!!cell.isBgDefault():!!cell.isFgDefault()
  if(brightBold&&cell.isBold()&&!isDefault&&!rgb&&foreground<8)foreground+=8
  const color=terminalColor(foreground,rgb,isDefault)??(inverse?'var(--color-codex-terminal-background)':'var(--color-codex-terminal-foreground)')
  return {
    color:cell.isDim()?`color-mix(in srgb, ${color} 50%, transparent)`:color,
    backgroundColor:terminalColor(inverse?cell.getFgColor():cell.getBgColor(),inverse?!!cell.isFgRGB():!!cell.isBgRGB(),inverse?!!cell.isFgDefault():!!cell.isBgDefault())??(inverse?'var(--color-codex-terminal-foreground)':undefined),
    fontWeight:cell.isBold()?'bold':undefined,fontStyle:cell.isItalic()?'italic':undefined,
    textDecorationLine:[cell.isUnderline()?'underline':null,cell.isStrikethrough()?'line-through':null,cell.isOverline()?'overline':null].filter(value=>value!==null).join(' ')||undefined,
  }
}

/** zqxj.j: last eight rendered lines, at most 120 columns / 600 characters. */
export function terminalOutputPreview(terminal:Terminal):TerminalPreviewChunk[]{
  const buffer=terminal.buffer.active,last=buffer.baseY+buffer.cursorY,cell=buffer.getNullCell(),chunks:TerminalPreviewChunk[]=[]
  let remaining=600
  for(let row=last;row>=Math.max(buffer.baseY,last-7)&&remaining>0;row--){
    const line=buffer.getLine(row)
    if(!line)continue
    if(chunks.length){chunks.push({text:'\n'});remaining--}
    let trimEnd=true
    for(let column=Math.min(terminal.cols,line.length,120)-1;column>=0&&remaining>0;column--){
      const current=line.getCell(column,cell)
      if(!current||current.getWidth()===0)continue
      let text=current.isInvisible()?' '.repeat(current.getWidth()):current.getChars()||' '
      const style=previewStyle(current,terminal.options.drawBoldTextInBrightColors!==false)
      if(trimEnd&&style.backgroundColor==null&&style.textDecorationLine==null)text=text.trimEnd()
      if(!text)continue
      trimEnd=false;text=text.slice(-remaining);remaining-=text.length
      const previous=chunks.at(-1)
      if(previous?.style&&Object.keys(style).every(key=>previous.style?.[key as keyof CSSProperties]===style[key as keyof CSSProperties]))previous.text=text+previous.text
      else chunks.push({text,style})
    }
  }
  return chunks.reverse()
}

/** wErJ: preserve the center logical line when font metrics change. */
export function fitTerminalPreservingViewport(terminal:Terminal,fit:()=>void){
  const buffer=terminal.buffer.active
  if(buffer.type!=='normal'||buffer.viewportY>=buffer.baseY){fit();return}
  const wrappedWidth=(row:number)=>{
    if(buffer.getLine(row)?.getCell(0)?.getWidth()!==2)return terminal.cols
    const previous=buffer.getLine(row-1)?.getCell(terminal.cols-1)
    return previous?.getWidth()===1&&previous.getCode()===0?terminal.cols-1:terminal.cols
  }
  const center=buffer.viewportY+Math.floor(terminal.rows/2)
  let logicalLines=0,wrappedColumns=0
  for(let row=center+1;row<buffer.length;row++)if(buffer.getLine(row)?.isWrapped){if(logicalLines===0)wrappedColumns+=wrappedWidth(row)}else logicalLines++
  fit()
  let row=buffer.length-1
  while(row>0&&logicalLines>0){if(!buffer.getLine(row)?.isWrapped)logicalLines--;row--}
  while(row>0&&wrappedColumns>0&&buffer.getLine(row)?.isWrapped){const width=wrappedWidth(row);if(wrappedColumns<width)break;wrappedColumns-=width;row--}
  terminal.scrollToLine(row-Math.floor(terminal.rows/2))
}
