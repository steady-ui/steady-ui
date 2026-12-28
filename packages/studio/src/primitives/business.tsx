import { useRef, useState, type ReactElement, type ReactNode } from 'react'
import type { FieldValues } from 'react-hook-form'
import { SteadyButton, SteadyInput } from './forms'
import { SteadyEmptyState, SteadySpinner } from './feedback'
import { Drawer, type DrawerProps } from './drawer'
import { SourceDialog } from './dialog'
import { Stepper, type Step } from './process-navigation'
import { SteadyForm, type SteadyFormProps } from './form'
import { useSteadyConfig } from '../tokens/provider'
import './business-line.css'
import './business.css'

export type AsyncBoundaryProps = {
  status: 'loading' | 'error' | 'empty' | 'ready'
  children: ReactNode
  message?: string
  onRetry?: () => void
}
export function SteadyAsyncBoundary({ status, children, message, onRetry }: AsyncBoundaryProps) {
  const { messages: t } = useSteadyConfig()
  if (status === 'ready') return <>{children}</>
  return <div className="cx-async-region" aria-busy={status === 'loading'}>
    {status === 'loading' ? <SteadySpinner label={message ?? t.loading} /> :
      <SteadyEmptyState title={message ?? (status === 'error' ? t.failed : t.empty)}
        action={onRetry && <SteadyButton onClick={onRetry}>{t.retry}</SteadyButton>} />}
  </div>
}

export type DescriptionItem = { label: string; value: ReactNode }
export function SteadyDescriptions({ items }: { items: readonly DescriptionItem[] }) {
  return <dl className="cx-descriptions">{items.map(({ label, value }, i) =>
    <div key={i}><dt>{label}</dt><dd>{value ?? '—'}</dd></div>)}</dl>
}

export type DetailPanelProps = Omit<DrawerProps, 'children'> & { items: readonly DescriptionItem[]; children?: ReactNode }
export function SteadyDetailPanel({ items, children, ...drawer }: DetailPanelProps) {
  return <Drawer {...drawer}><SteadyDescriptions items={items} />{children}</Drawer>
}

export type EditableFieldProps = {
  label: string
  value: string
  onSave: (value: string) => void | Promise<void>
  validate?: (value: string) => string | undefined
}
export function SteadyEditableField({ label, value, validate, onSave }: EditableFieldProps) {
  const { messages: t } = useSteadyConfig()
  const [draft, setDraft] = useState<string>()
  const [error, setError] = useState<string>()
  const [pending, setPending] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  function close() {
    setDraft(undefined)
    setError(undefined)
    requestAnimationFrame(() => trigger.current?.focus())
  }
  async function save() {
    if (draft === undefined || pending) return
    const message = validate?.(draft)
    if (message) { setError(message); return }
    setPending(true)
    try { await onSave(draft); close() }
    catch (e) { setError(e instanceof Error && e.message || t.submitError) }
    finally { setPending(false) }
  }
  return <div className="cx-business-line">{draft === undefined ? <>
    <span>{label}</span><strong>{value || '—'}</strong>
    <SteadyButton ref={trigger} tone="ghost" onClick={() => setDraft(value)}>{t.edit}</SteadyButton>
  </> : <>
    <SteadyInput label={label} autoFocus disabled={pending} value={draft} error={error}
      onChange={e => { setDraft(e.target.value); setError(undefined) }}
      onKeyDown={e => {
        if (e.nativeEvent.isComposing) return
        if (e.key === 'Enter') { e.preventDefault(); void save() }
        if (e.key === 'Escape') { e.stopPropagation(); close() }
      }} />
    <SteadyButton disabled={pending} onClick={save}>{t.save}</SteadyButton>
    <SteadyButton disabled={pending} tone="ghost" onClick={close}>{t.cancel}</SteadyButton>
  </>}</div>
}

export type OverlayFormProps<T extends FieldValues> = SteadyFormProps<T> & {
  title: string
  trigger: ReactElement
  onOpenChange?: (open: boolean) => void
  confirmDiscard?: (message: string) => boolean
}
function OverlayForm<T extends FieldValues>({ drawer, form, trigger, onSubmit, title, onOpenChange, confirmDiscard,
  children, ...rest }: OverlayFormProps<T> & { drawer: boolean }) {
  const { messages: t } = useSteadyConfig()
  const [open, setOpen] = useState(false)
  const { isSubmitting, isDirty } = form.formState
  function change(next: boolean) {
    if (!next) {
      if (isSubmitting || (isDirty && !(confirmDiscard ?? window.confirm.bind(window))(t.discard))) return
      form.reset()
    }
    setOpen(next)
    onOpenChange?.(next)
  }
  const content = <SteadyForm {...rest} form={form} onSubmit={async (values, event) => {
    await onSubmit(values, event)
    if (Object.keys(form.formState.errors).length) return
    form.reset(values)
    setOpen(false)
    onOpenChange?.(false)
  }}>
    {children}
    <div className="cx-form-actions">
      <SteadyButton disabled={isSubmitting} onClick={() => change(false)}>{t.cancel}</SteadyButton>
      <SteadyButton disabled={isSubmitting} type="submit" tone="solid">{t.save}</SteadyButton>
    </div>
  </SteadyForm>
  return drawer ? <Drawer trigger={trigger} title={title} open={open} onOpenChange={change}>{content}</Drawer> :
    <SourceDialog triggerContent={trigger} title={title} open={open} onOpenChange={change}>{content}</SourceDialog>
}
export function SteadyModalForm<T extends FieldValues>(props: OverlayFormProps<T>) {
  return <OverlayForm {...props} drawer={false} />
}
export function SteadyDrawerForm<T extends FieldValues>(props: OverlayFormProps<T>) {
  return <OverlayForm {...props} drawer />
}

export type WizardStep = Pick<Step, 'id' | 'label' | 'description'> & {
  content: ReactNode
  /** Return false to keep the current step, e.g. after form.trigger(). */
  validate?: () => boolean | Promise<boolean>
}
export type WizardProps = {
  label: string
  steps: readonly WizardStep[]
  onFinish: () => void | Promise<void>
}
export function SteadyWizard({ label, steps, onFinish }: WizardProps) {
  const { messages: t } = useSteadyConfig()
  const [id, setId] = useState(steps[0]?.id)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const index = Math.max(0, steps.findIndex(s => s.id === id))
  const current = steps[index]
  if (!current) return null
  async function advance() {
    if (busy) return
    setBusy(true)
    setError(undefined)
    try {
      if (current.validate && !await current.validate()) return
      if (index < steps.length - 1) setId(steps[index + 1].id)
      else await onFinish()
    } catch (e) { setError(e instanceof Error && e.message || t.submitError) }
    finally { setBusy(false) }
  }
  return <div className="cx-wizard" aria-busy={busy}>
    <Stepper label={label} active={current.id} steps={steps} />
    <div className="cx-wizard-content">{steps.map(step =>
      <div key={step.id} aria-hidden={step !== current} inert={step !== current}>{step.content}</div>)}</div>
    {error && <div className="cx-form-error" role="alert">{error}</div>}
    <div className="cx-form-actions">
      <SteadyButton disabled={busy || !index} onClick={() => { setError(undefined); setId(steps[index - 1].id) }}>{t.previous}</SteadyButton>
      <SteadyButton disabled={busy} tone="solid" onClick={advance}>{index === steps.length - 1 ? t.finish : t.next}</SteadyButton>
    </div>
  </div>
}

export { SteadyAsyncBoundary as AsyncBoundary, SteadyDescriptions as Descriptions, SteadyDetailPanel as DetailPanel,
  SteadyEditableField as EditableField, SteadyModalForm as ModalForm, SteadyDrawerForm as DrawerForm, SteadyWizard as Wizard }
export type { AsyncBoundaryProps as SteadyAsyncBoundaryProps, DescriptionItem as SteadyDescriptionItem,
  EditableFieldProps as SteadyEditableFieldProps, DetailPanelProps as SteadyDetailPanelProps, OverlayFormProps as SteadyOverlayFormProps,
  WizardProps as SteadyWizardProps, WizardStep as SteadyWizardStep }
