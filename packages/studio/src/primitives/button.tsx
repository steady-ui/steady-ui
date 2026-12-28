import {Children, cloneElement, isValidElement} from 'react'
import type {ComponentProps,ReactNode} from 'react'
import {SourceLoadingIndicator} from '../tokens/loading-icon'
import styles from '../generated/button-styles.generated.json'
import type {SteadyButtonColor,SteadyButtonSize,SteadyButtonRadius} from '../generated/button-variants.generated'
import '../generated/button-styles.generated.css'
export type {SteadyButtonColor,SteadyButtonSize,SteadyButtonRadius} from '../generated/button-variants.generated'
export type SourceButtonStyleProps={color?:SteadyButtonColor;size?:SteadyButtonSize;radius?:SteadyButtonRadius;uniform?:boolean;uniformAtMobile?:boolean;unstyled?:boolean;allowShrink?:boolean;contentLayout?:'default'|'balanced'|'dropdown';focusRing?:'none'|'surface'|'native'|'inset';disabledAppearance?:'dimmed'|'none';loading?:boolean;sizingLabels?:ReactNode[]}
export type SourceButtonProps=Omit<ComponentProps<'button'>,'color'>&SourceButtonStyleProps
export type SourceLinkButtonProps=Omit<ComponentProps<'a'>,'color'>&SourceButtonStyleProps&{disabled?:boolean;renderLink?:(props:ComponentProps<'a'>)=>ReactNode}
const classes=(...values:unknown[]):string=>values.flat(Infinity).filter(value=>typeof value==='string'&&value).join(' ')
function buttonClasses({color='primary',size='default',radius='default',uniform=false,uniformAtMobile=false,unstyled=false,allowShrink=false,contentLayout='default',focusRing,disabledAppearance='dimmed',sizingLabels}:SourceButtonStyleProps,className?:string){
 const shape=uniform&&['toolbar','compact','medium','dialogGhost'].includes(size)?'rounded-lg':styles.sizeRadii[size]
 return classes('no-drag cursor-interaction items-center select-none disabled:cursor-default aria-disabled:cursor-default',
  focusRing==='surface'&&'focus:outline-none focus-visible:bg-secondary-ghost-hover forced-colors:focus-visible:bg-[Highlight] forced-colors:focus-visible:text-[HighlightText] forced-colors:focus-visible:forced-color-adjust-none',focusRing==='native'&&'focus-visible:outline-auto',
  focusRing!=='surface'&&focusRing!=='native'&&!['chatgptPrimary','choiceSelected'].includes(color)&&'focus:outline-hidden',
  disabledAppearance==='dimmed'&&(color==='cardAction'?'disabled:opacity-50 aria-disabled:opacity-50':'disabled:opacity-40 aria-disabled:opacity-40'),
  !['none','surface','native'].includes(focusRing??'')&&'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-0',
  ['conversationFollowupStacked','auth','authUpsell','surveyOption','surveyCard','selectionTile','settingsOption'].includes(size)?'whitespace-normal':'whitespace-nowrap',
  contentLayout==='balanced'?'grid grid-cols-[1fr_auto_1fr]':'flex',
  !unstyled&&[size==='composerPill'?['gap-1.5',color==='limited'?'border':'border-0']:size!=='addAction'&&'border',
   !['composerPill','authUpsell','composerDictation','headerUpsell','entityRowAction','addAction','conversationPill','suggestedQuestion','actionChip','actionChipWithIcon','surveyCard','settingsOption'].includes(size)&&'gap-1',
   size==='headerUpsell'&&'gap-0.75',radius==='default'?shape:styles.radii[radius],styles.colors[color==='segmentedInsetSelected'&&size==='fieldSegment'?'segmentedFieldSelected':color],styles.sizes[size],
   size==='entityHeader'&&color==='ghostActive'&&'group-data-[transparent=true]/entity-header:not-disabled:not-aria-disabled:hover:bg-surface group-data-[transparent=true]/entity-header:focus-visible:bg-surface group-data-[transparent=true]/entity-header:data-[state=open]:bg-surface',contentLayout==='dropdown'&&'pe-1'],
  (size==='fieldSegment'||focusRing==='inset'||focusRing==null&&['inputSegment','fieldControl'].includes(size))&&'focus-visible:ring-inset',allowShrink&&'min-w-0',sizingLabels!=null&&'min-w-0 max-w-full',uniform&&'aspect-square shrink-0 items-center justify-center !px-0',uniformAtMobile&&'browser:max-md:aspect-square browser:max-md:shrink-0 browser:max-md:justify-center browser:max-md:!px-0',className)
}
function ButtonContent({children,color='primary',size='default',unstyled,loading,sizingLabels}:SourceButtonStyleProps&{children?:ReactNode}){
 const spinner=<SourceLoadingIndicator className={size==='imageActionIcon'||size==='floatingAction'?'icon':'icon-xxs'}/>
 const content=<>{!unstyled&&color==='limited'&&<svg className="cx-button-limited-outline" aria-hidden="true" focusable="false"><rect x="0.5" y="0.5" width="calc(100% - 1px)" height="calc(100% - 1px)" rx="calc(var(--spacing-token-button-composer) / 2 - 0.5px)" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="2 2"/></svg>}{loading&&spinner}{children}</>
 return sizingLabels==null?content:<span className="grid min-w-0 text-center whitespace-normal">{Children.map(sizingLabels,label=><span className="invisible col-start-1 row-start-1 flex min-w-0 items-center justify-center gap-1" aria-hidden="true">{spinner}<span className="min-w-0 break-words">{label}</span></span>)}<span className="col-start-1 row-start-1 flex min-w-0 items-center justify-center gap-1">{content}</span></span>
}
function splitProps<T extends SourceButtonStyleProps>({color,size,radius,uniform,uniformAtMobile,unstyled,allowShrink,contentLayout,focusRing,disabledAppearance,loading,sizingLabels,...props}:T){return {styleProps:{color,size,radius,uniform,uniformAtMobile,unstyled,allowShrink,contentLayout,focusRing,disabledAppearance,loading,sizingLabels},props}}
/** Button primitive with Studio style dictionaries and shared loading indicator. */
export function SourceButton(properties:SourceButtonProps){
 const {styleProps,props}=splitProps(properties),{className,children,type='button',disabled,...rest}=props
 return <button {...rest} type={type} data-cx-source-button="" className={buttonClasses(styleProps,className)} disabled={disabled||styleProps.loading}><ButtonContent {...styleProps}>{children}</ButtonContent></button>
}
/** Link button sharing the Studio button styling engine; routing remains a consumer adapter. */
export function SourceLinkButton(properties:SourceLinkButtonProps){
 const {styleProps,props}=splitProps(properties),{className,children,disabled,renderLink,href,onClick,onAuxClick,onKeyDown,tabIndex,...rest}=props
 const blocked=Boolean(disabled||styleProps.loading)
 const link:ComponentProps<'a'>={...rest,className:classes(buttonClasses(styleProps,className),'button-link'),href:blocked?undefined:href,
  role:blocked?'link':rest.role,'aria-disabled':blocked||rest['aria-disabled'],tabIndex:blocked?-1:tabIndex,
  onClick:event=>{if(blocked)event.preventDefault();else onClick?.(event)},
  onAuxClick:event=>{if(blocked)event.preventDefault();else onAuxClick?.(event)},
  onKeyDown:event=>{if(blocked){if(event.key==='Enter'||event.key===' ')event.preventDefault()}else onKeyDown?.(event)},
  children:<ButtonContent {...styleProps}>{children}</ButtonContent>}
 return renderLink&&!blocked?renderLink(link):<a {...link} data-cx-source-button=""/>
}

export function SteadyButton({ tone, color, size, className, type = 'button', ...props }: Omit<SourceButtonProps,'size'> & {
  tone?: 'solid' | 'outline' | 'ghost' | 'danger' | 'danger-soft'; size?: 'action' | SteadyButtonSize
}) {
  const legacyTone=tone??(color?undefined:'outline')
  return <SourceButton type={type} className={['cx-btn', className].filter(Boolean).join(' ')} data-tone={legacyTone} data-size={size} {...props}
    color={color??({solid:'primary',outline:'outline',ghost:'ghost',danger:'dangerSolid','danger-soft':'danger'} as const)[legacyTone??'outline']} size={size==='action'?'medium':size}/>
}

export function SteadyIconButton({ label, icon, className, type = 'button', color='ghost', size='icon', ...props }: Omit<SourceButtonProps, 'children'> & { label: string; icon: ReactNode }) {
  const artwork = isValidElement<ComponentProps<'svg'>>(icon) && icon.type === 'svg' && icon.props.width == null && icon.props.height == null
    ? cloneElement(icon, {className: ['icon-sm', icon.props.className].filter(Boolean).join(' ')}) : icon
  return <SourceButton type={type} className={['cx-icon', className].filter(Boolean).join(' ')} aria-label={label} {...props} color={color} size={size}>{artwork}</SourceButton>
}
