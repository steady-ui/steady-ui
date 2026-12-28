import type {ComponentProps} from 'react'
const classes=(...values:unknown[]):string=>values.flat(Infinity).filter(value=>typeof value==='string'&&value).join(' ')
export type SourceSwitchVisualProps={checked:boolean;size?:'default'|'sm';tone?:'neutral'|'accent';trackClassName?:string;thumbClassName?:string}
/** F0xz.h. A non-interactive visual shared by switches and checkbox menus. */
export function SourceSwitchVisual({checked,size='default',tone='accent',trackClassName,thumbClassName}:SourceSwitchVisualProps){
 const state=checked?'checked':'unchecked'
 return <span aria-hidden="true" data-state={state} className={classes('cx-switch-track relative inline-flex shrink-0 items-center rounded-full transition-colors duration-basic ease-out',checked?(tone==='neutral'?'bg-text':'bg-(--switch-track-color-checked)'):'bg-text/10',size==='sm'?'h-4 w-7':'h-5 w-8',trackClassName)}>
  <span data-state={state} className={classes('cx-switch-thumb rounded-full border shadow-sm transition-transform duration-basic ease-out data-[state=unchecked]:translate-x-0',tone==='neutral'&&checked?'border-transparent bg-surface':'border-current bg-current text-(color:--switch-thumb-color) data-[state=checked]:text-(color:--switch-thumb-color-checked)',size==='sm'?'h-3 w-3':'h-4 w-4','data-[state=unchecked]:translate-x-[2px] data-[state=checked]:translate-x-[14px] rtl:data-[state=unchecked]:-translate-x-[2px] rtl:data-[state=checked]:-translate-x-[14px]',thumbClassName)}/>
 </span>
}
export type SourceSwitchProps=Omit<ComponentProps<'button'>,'onChange'>&SourceSwitchVisualProps&{onChange:(checked:boolean)=>void;focusableWhenDisabled?:boolean}
/** F0xz.l keeps caller cancellation before its controlled state callback. */
export function SourceSwitch({checked,onChange,disabled=false,focusableWhenDisabled=false,size='default',tone='accent',trackClassName,thumbClassName,className,onClick,...props}:SourceSwitchProps){
 return <>{props.name && checked && <input type="hidden" name={props.name} form={props.form} disabled={disabled} value={props.value ?? "on"} />}
 <button type="button" role="switch" aria-checked={checked} aria-disabled={disabled&&focusableWhenDisabled||undefined} data-state={checked?'checked':'unchecked'} {...props}
  className={classes('cx-switch inline-flex items-center text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:rounded-full',disabled?'cursor-not-allowed opacity-60':'cursor-interaction',className)}
  onClick={event=>{onClick?.(event);if(!event.defaultPrevented&&!disabled)onChange(!checked)}} disabled={disabled&&!focusableWhenDisabled}>
  <SourceSwitchVisual checked={checked} size={size} tone={tone} trackClassName={trackClassName} thumbClassName={thumbClassName}/>
 </button></>
}
