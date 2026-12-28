import {useCallback,useRef} from 'react'
import type {ComponentProps,ReactNode,Ref} from 'react'
import styles from '../generated/input-styles.generated.json'
import type {SteadyInputVariant} from '../generated/input-variants.generated'
import '../generated/input-styles.generated.css'
export type {SteadyInputVariant} from '../generated/input-variants.generated'
export type SourceInputProps=ComponentProps<'input'>&{
 variant?:SteadyInputVariant;autoSize?:boolean;mixed?:boolean;tagDensity?:'compact'|'comfortable'|'multiline';focusRing?:boolean
 leadingControl?:ReactNode;valueSuffix?:ReactNode;trailingInlineControl?:ReactNode;trailingControl?:ReactNode
}
const classes=(...values:unknown[]):string=>values.flat(Infinity).filter(value=>typeof value==='string'&&value).join(' ')
function assignRef(ref:Ref<HTMLInputElement>|undefined,node:HTMLInputElement|null){if(typeof ref==='function')return ref(node);if(ref)ref.current=node}
/** zLIa.pd. Field labels and validation copy are composed by SteadyInput. */
export function SourceInput({variant='default',autoSize=false,mixed=false,tagDensity='compact',focusRing,leadingControl,valueSuffix,trailingInlineControl,trailingControl,ref,className,...props}:SourceInputProps){
 const input=useRef<HTMLInputElement|null>(null),focus=focusRing??(variant!=='field'&&variant!=='displayName')
 const tagRef=useCallback((node:HTMLInputElement|null)=>{input.current=node;const cleanup=assignRef(ref,node);if(typeof cleanup==='function')return()=>{cleanup();input.current=null}},[ref])
 const wrapped=leadingControl!=null||valueSuffix!=null||trailingInlineControl!=null||trailingControl!=null
 const base=classes(styles.base,autoSize?'field-sizing-content max-w-full':'w-full',styles.variants[variant],
  variant==='tags'&&{compact:'min-h-9 gap-1 rounded-md px-2 py-1',comfortable:'min-h-12 gap-1 rounded-lg px-2 py-1',multiline:'relative min-h-30 content-start gap-2 rounded-lg p-3'}[tagDensity],
  variant==='ghost'&&styles.ghostFocus,focus&&variant==='form'&&!wrapped&&['focus:bg-secondary-ghost-hover',styles.forcedFocus],
  focus&&(variant==='plain'?'focus-visible:ring-1 focus-visible:ring-ring':variant!=='ghost'&&'focus:border-ring'),
  !['ghost','plain','displayName','transparent','grouped'].includes(variant)&&'disabled:bg-text/5',variant==='rounded'&&'border-subtle',
  !['ghost','plain','rounded','outlined','field','form','onboarding','settings','search','segmented','grouped','transparent','display','displayName'].includes(variant)&&'border-primary-outline',
  (variant==='field'||variant==='search')&&(props.disabled?'border-transparent':'border-default'),
  variant==='segmented'&&['border-default',leadingControl==null?'ps-3':'ps-0',trailingControl==null?'pe-3':'pe-0'],
  variant==='field'&&trailingControl!=null&&'overflow-hidden pe-0',(variant==='compact'||variant==='field')&&props.type==='number'&&'tabular-nums')
 const field=<input {...props} ref={variant==='tags'?tagRef:ref} data-size={variant} data-mixed={mixed||undefined}
  className={classes('cx-field-input data-[mixed=true]:placeholder:text-default',variant==='field'&&props.type==='number'&&'cx-number-field',
   wrapped?['min-w-0 bg-transparent outline-none placeholder:text-tertiary focus:!outline-none disabled:cursor-not-allowed disabled:text-secondary',valueSuffix==null?'flex-1':'field-sizing-content flex-initial',variant==='tags'?'h-6':'h-full',variant==='tags'&&valueSuffix==null&&'basis-32',variant==='segmented'&&'placeholder:text-codex-description',focus&&variant==='form'&&styles.forcedFocus]:[base,variant==='segmented'&&'focus:!outline-none'],className)}/>
 if(!wrapped)return field
 return <div className={classes('cx-input-surface',base,'flex items-center',focus&&'focus-within:border-ring',variant==='form'?focus&&'focus-within:bg-secondary-ghost-hover':'forced-colors:focus-within:outline-2 forced-colors:focus-within:outline-solid',variant==='tags'?'flex-wrap':'gap-2',variant==='tags'&&(props.disabled?'cursor-not-allowed':'cursor-text'),variant==='auth'&&'focus-within:ring-1 focus-within:ring-ring',props.disabled&&variant!=='grouped'&&'bg-text/5')}
  aria-invalid={props['aria-invalid']} onClick={variant==='tags'?event=>{if(event.target===event.currentTarget)input.current?.focus()}:undefined}>
  {leadingControl}{valueSuffix==null?field:<label className={classes('flex h-full min-w-0 flex-1 cursor-text items-center',variant==='tags'?'basis-32':'gap-0.5')}>{field}{!mixed&&valueSuffix}</label>}{trailingInlineControl}
  {(variant==='segmented'||variant==='field')&&trailingControl!=null?<div className={classes('flex h-full shrink-0 items-center',variant==='segmented'&&'border-s border-default')}>{trailingControl}</div>:trailingControl}
 </div>
}
