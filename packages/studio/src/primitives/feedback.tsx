import { useEnglish } from '../tokens/locale'
import { useSteadyConfig } from '../tokens/provider'
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import {useRef} from 'react'
import type { SteadyBadgeVariant } from './badge-variants'
import { Check, CircleAlert, Info, Search } from 'lucide-react'
import {CloseGlyph} from '../tokens/primitive-icons'
import labels from '../generated/feedback-labels.generated.json'
import {LoadingGlyph,useLoadingSynchronization} from '../tokens/loading-icon'
import '../tokens/tokens.css'
import './controls.css'
import './feedback.css'

export type SteadyTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info'
export interface SteadyBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: SteadyTone
  outline?: boolean
  /** Built-in semantic badge variant. The legacy tone/outline API maps into this same implementation. */
  variant?: SteadyBadgeVariant
  ref?: Ref<HTMLSpanElement>
}
export function SteadyBadge({ children, tone = 'neutral', outline = false, variant, className = '', ref, ...props }: SteadyBadgeProps) {
  const sourceVariant=variant??(outline?'outline':tone==='neutral'?'default':tone)
  return <span {...props} ref={ref} className={`cx-badge ${className}`} data-variant={sourceVariant}
    data-tone={variant ? undefined : tone} data-outline={!variant && outline || undefined}>
    {sourceVariant === 'unread' ? <span>{children}</span> : children}
  </span>
}

export type SteadySessionStatus = 'running' | 'unread' | 'needs-input'
const englishStatusLabels = { running: 'Working', unread: 'Unread updates', 'needs-input': 'Waiting for input' }
const sessionStatusLabels: Record<SteadySessionStatus, string> = labels.statusLabels

export function SteadySessionIndicator({ status, size }: { status: SteadySessionStatus; size?: number }) {
  const label = (useEnglish() ? englishStatusLabels : sessionStatusLabels)[status]
  const ref=useRef<HTMLDivElement>(null)
  useLoadingSynchronization(ref,status==='running')
  return <span className="cx-session-indicator" data-status={status} role={status==='running'?'status':undefined} aria-label={status==='running'?label:undefined} title={label}>
    {status === 'running' && <div ref={ref} className="cx-session-spinner"><LoadingGlyph size={size}/></div>}
    {status === 'unread' && <><span className="cx-session-dot" aria-hidden/><span className="cx-visually-hidden">{label}</span></>}
    {status === 'needs-input' && <span>{label}</span>}
  </span>
}

export function SteadySpinner({ label, size, animateWhileUnfocused = false }: { label?: string; size?: number; animateWhileUnfocused?: boolean }) {
  const { messages } = useSteadyConfig()
  const ref=useRef<HTMLSpanElement>(null)
  useLoadingSynchronization(ref,true,animateWhileUnfocused)
  return <span ref={ref} className="cx-spinner" role="status" style={size !== undefined ? { width: size, height: size } : undefined}><LoadingGlyph /><span className="cx-visually-hidden">{label ?? messages.loading}</span></span>
}

export function SteadySkeleton({ rows = 4, label, animate = true, animation = 'shimmer' }: { rows?: number; label?: string; animate?: boolean; animation?: 'shimmer' | 'pulse' }) {
  const { messages } = useSteadyConfig()
  return <div className="cx-skeleton" role="status" aria-label={label ?? messages.loadingResults}>{Array.from({ length: rows }, (_, i) => <span className="cx-skeleton-bar" key={i} aria-hidden="true" data-animate={animate ? '' : undefined} data-animation={animation} />)}</div>
}

export function SteadyEmptyState({ title, description, action, artwork = <Search aria-hidden /> }: { title: string; description?: string; action?: ReactNode; artwork?: ReactNode }) {
  return <div className="cx-empty-state">
    {typeof artwork==='string'?<img className="cx-empty-artwork" alt="" src={artwork} draggable={false}/>:<span className="cx-empty-icon" aria-hidden="true">{artwork}</span>}
    <div className="cx-empty-copy" role="status"><strong className="cx-empty-title">{title}</strong>{description&&<span className="cx-empty-description">{description}</span>}</div>{action}</div>
}

export interface SteadyAlertProps {
 title?:string;children?:ReactNode;tone?:SteadyTone;variant?:'default'|'successNeutral'|'chatgptSuccess'|'dangerSolid'
 richColors?:boolean;contentAlignment?:'start'|'center';announce?:boolean;fullWidth?:boolean
 leading?:ReactNode;actions?:ReactNode;actionsInline?:boolean;onRemove?:()=>void;className?:string
}
/** Inline alert banner; title and tone map onto semantic surface levels. */
export function SteadyAlert({title,children,tone='info',variant='default',richColors=false,contentAlignment='start',announce=true,fullWidth=false,leading,actions,actionsInline=false,onRemove,className=''}:SteadyAlertProps){
 const { messages } = useSteadyConfig()
 const Icon=tone==='success'?Check:tone==='warning'||tone==='danger'?CircleAlert:Info
 const content=title?<><div className="cx-alert-title">{title}</div>{children}</>:typeof children==='string'?<div className="cx-alert-string">{children}</div>:children
 return <div className={`cx-feedback ${className}`} data-level={tone==='neutral'?'info':tone} data-alert-tone={tone==='neutral'?'neutral':undefined} data-variant={variant} data-rich-colors={richColors||undefined} data-content-alignment={contentAlignment} data-full-width={fullWidth||undefined} role={announce?'alert':undefined}>
  <div className="cx-alert-row"><div className="cx-alert-leading">{leading??<Icon aria-hidden/>}</div>
   <div className="cx-alert-body"><div className="cx-alert-content">{content}</div>{actionsInline&&actions!=null&&<div className="cx-alert-inline-actions">{actions}</div>}</div>
   {onRemove&&<button className="cx-alert-remove" type="button" aria-label={messages.close} onClick={onRemove}><CloseGlyph decorative={false}/></button>}
  </div>{!actionsInline&&actions!=null&&<div className="cx-alert-actions">{actions}</div>}
 </div>
}

export function SteadyToast({ text, onDismiss }: { text: string; onDismiss: () => void }) {
  return <SteadyAlert className="cx-toast" tone="success" richColors contentAlignment="center" onRemove={onDismiss}>{text}</SteadyAlert>
}

export type SteadyDividerProps = {
  vertical?: boolean
  label?: ReactNode
  children?: ReactNode
  labelPosition?: 'start' | 'center' | 'end'
  className?: string
}

export function SteadyDivider({ vertical = false, label, children, labelPosition = 'center', className }: SteadyDividerProps) {
  const content = label ?? children
  const classes = ['cx-divider', className].filter(Boolean).join(' ')
  const orientation = vertical ? 'vertical' : 'horizontal'
  if (content == null) return <div className={classes} role="separator" aria-orientation={orientation} />
  return <div className={classes} data-labeled data-orientation={orientation} data-label-position={labelPosition}>
    <span>{content}</span>
  </div>
}
