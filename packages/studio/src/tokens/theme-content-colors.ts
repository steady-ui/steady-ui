import { contentBaselines, matchingOrder, matchingPalettes } from '../generated/theme-accounts.generated.json'
import type {SteadyAccountAccent} from './theme-accent'
type Variant='light'|'dark'
type RGB=readonly[number,number,number]
type Lab={l:number;a:number;b:number}
const rgb=(hex:string):RGB=>[parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)]
const distance=(left:RGB,right:RGB)=>(left[0]-right[0])**2+(left[1]-right[1])**2+(left[2]-right[2])**2
/** Find the closest palette accent along each palette's RGB line segments. */
function nearestAccent(hex:string):SteadyAccountAccent|null{
 if(!/^#[0-9a-f]{6}$/i.test(hex.trim()))return null
 const color=rgb(hex.trim()),mean=(color[0]+color[1]+color[2])/3,neutral=distance(color,[mean,mean,mean])
 let selected:SteadyAccountAccent|null=null,best=Infinity
 for(const candidate of matchingOrder as SteadyAccountAccent[]){
  const palette=candidate==='default'?'blue':candidate
  let score=neutral
  if(palette!=='black'){
   score=Infinity
   let previous:RGB|null=null
   for(const value of Object.values(matchingPalettes[palette])){
    const current=rgb(value)
    if(previous){
     const delta:RGB=[current[0]-previous[0],current[1]-previous[1],current[2]-previous[2]]
     const position=Math.min(1,Math.max(0,((color[0]-previous[0])*delta[0]+(color[1]-previous[1])*delta[1]+(color[2]-previous[2])*delta[2])/(delta[0]**2+delta[1]**2+delta[2]**2)))
     score=Math.min(score,distance(color,[previous[0]+position*delta[0],previous[1]+position*delta[1],previous[2]+position*delta[2]]))
    }
    previous=current
   }
  }
  if(score<best||score===best&&selected==='default'&&candidate!=='default'){selected=candidate;best=score}
 }
 return selected
}
/** Convert hex sRGB into OKLab coordinates. */
function oklab(hex:string):Lab{
 const linear=(value:number)=>value<=.04045?value/12.92:((value+.055)/1.055)**2.4
 const [red,green,blue]=rgb(hex).map(value=>linear(value/255))
 const long=Math.cbrt(.4122214708*red+.5363325363*green+.0514459929*blue)
 const middle=Math.cbrt(.2119034982*red+.6806995451*green+.1073969566*blue)
 const short=Math.cbrt(.0883024619*red+.2817188376*green+.6299787005*blue)
 return {l:.2104542553*long+.793617785*middle-.0040720468*short,a:1.9779984951*long-2.428592205*middle+.4505937099*short,b:.0259040371*long+.7827717662*middle-.808675766*short}
}
/** Compute adaptive content-surface and sequential-chart color tokens. */
export function steadyContentColorVariables(surface:string,foreground:string,accent:string,variant:Variant,account?:SteadyAccountAccent):Record<string,string>{
 const baseline=contentBaselines[variant],selected=account??nearestAccent(accent)
 const family=selected==null||selected==='default'||selected==='black'?'blue':selected
 const variables:Record<string,string>={
  '--color-chart-sequential-1':`var(--${family}-${variant==='light'?75:800})`,
  '--color-chart-sequential-2':`var(--${family}-${variant==='light'?200:600})`,
  '--color-chart-sequential-3':`var(--${family}-400)`,
  '--color-chart-sequential-4':`var(--${family}-${variant==='light'?600:200})`,
 }
 if(surface.toLowerCase()===baseline.surface&&foreground.toLowerCase()===baseline.foreground)return {...variables,'--content-chromatic-channels':'l a b','--content-neutral-channels':'l a b'}
 const background=oklab(surface),ink=oklab(foreground),referenceBackground=oklab(baseline.surface),referenceInk=oklab(baseline.foreground)
 const progress=`clamp(0, (l - ${referenceBackground.l.toFixed(8)}) / ${(referenceInk.l-referenceBackground.l).toFixed(8)}, 1)`
 const shift=(channel:keyof Lab)=>{const backgroundDelta=background[channel]-referenceBackground[channel],inkDelta=ink[channel]-referenceInk[channel];return `${(.12*backgroundDelta).toFixed(8)} + ${progress} * ${(.12*(inkDelta-backgroundDelta)).toFixed(8)}`}
 const lightness=`clamp(0, l + clamp(-0.015, ${shift('l')}, 0.015), 1)`
 const chroma=Math.min(1.03,Math.max(.97,1+.1*(Math.abs(ink.l-background.l)-Math.abs(referenceInk.l-referenceBackground.l)))).toFixed(8)
 const redGreen=shift('a'),blueYellow=shift('b'),neutralLimit=`min(1, 0.01 / max(hypot((${redGreen}), (${blueYellow})), 0.00000001))`
 return {...variables,'--content-chromatic-channels':`${lightness} calc(a * ${chroma}) calc(b * ${chroma})`,'--content-neutral-channels':`${lightness} calc(a * ${chroma} + (${redGreen}) * ${neutralLimit}) calc(b * ${chroma} + (${blueYellow}) * ${neutralLimit})`}
}
