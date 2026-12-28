import { useSteadyText } from '../tokens/locale'
import { useEffect, useId, useRef } from 'react'
import type { ComponentProps, ReactNode, Ref, RefObject } from 'react'
import { File, Plus, X } from 'lucide-react'
import {SourceDialog} from './dialog'
import type {SteadyDialogProps, SteadyDialogVariant} from './dialog'
export type {SteadyDialogProps, SteadyDialogVariant}
export {SteadyDialogHeader} from './dialog-header'
export type {SteadyDialogHeaderProps} from './dialog-header'
export {SteadyDialogBody,SteadyDialogSection,SteadyDialogFooter,SteadyDialogFormRow,SteadyDialogFieldStack} from './dialog-layout'
export type {SteadyDialogBodyProps,SteadyDialogSectionProps,SteadyDialogFooterProps} from './dialog-layout'
export {SteadyDeleteDialog} from './delete-dialog'
export type {SteadyDeleteDialogProps,SteadyDeleteThread,SteadyDeleteNotice} from './delete-dialog'
export {SteadyCollapsible} from './collapsible'
export type {SteadyCollapsibleProps} from './collapsible'
import {SourceSwitch} from './switch'
import type {SourceSwitchProps} from './switch'
import { SteadyButton } from './forms'
import { FileButton } from './file-selection'
import { AttachmentRow, type AttachmentItem } from './attachments'
import { SteadyModelSelect } from '../blocks/model-picker'
import type { SteadyEffortControl, ComposerModel } from '../blocks/model-picker'
import { isComposerEscapeBoundary, isComposerImeEvent, resolveComposerEscapeAction } from '../tokens/keyboard'
import { SteadyComposerEditor } from '../blocks/composer-editor'
import type { SteadyComposerEditorHandle, SteadyComposerEditorProps } from '../blocks/composer-editor'
import { resolveComposerSubmitState, resolveComposerTurnState } from '../blocks/composer-submit-state'
import type { ComposerSubmitKind, ComposerSubmitState, ComposerSubmitStateInput } from '../blocks/composer-submit-state'
import { ComposerActionIcon } from '../blocks/composer-action-icons'
export type { SteadyComposerEditorHandle, ComposerDocumentJSON, ComposerMention, ComposerSelection, ComposerMentionQuery } from '../blocks/composer-editor'
export { composerSchema } from '../blocks/composer-editor'
export { resolveComposerSubmitState, resolveComposerTurnState, resolveComposerSubmitBlockReason } from '../blocks/composer-submit-state'
export type { ComposerSubmitState, ComposerSubmitStateInput, ComposerSubmitKind, ComposerSubmitBlockInput, ComposerSubmitBlockResolution, ComposerSubmitHostInput, ComposerTurnInput } from '../blocks/composer-submit-state'
import type { ComposerEscapeAction, ComposerEscapeState, ComposerMode, ComposerSubmission, ComposerSubmitKey } from '../tokens/keyboard'
export { resolveComposerEscapeAction } from '../tokens/keyboard'
export type { ComposerEscapeAction, ComposerEscapeState, ComposerMode, ComposerSubmission, ComposerSubmitKey } from '../tokens/keyboard'
export { SteadyModelSelect } from '../blocks/model-picker'
export type { ComposerModel } from '../blocks/model-picker'
import '../tokens/tokens.css'
import './controls.css'

export { SteadySegmented } from './segmented'

export type SteadyAttachmentBarProps = {
  attachments: readonly (string | AttachmentItem)[]
  onRemove?: (index: number) => void
  onRetry?: (item: AttachmentItem, index: number) => void
}

export function SteadyAttachmentBar({ attachments, onRemove, onRetry }: SteadyAttachmentBarProps) {
  const translate = useSteadyText()
  if (!attachments.length) return null
  return <ul className="cx-attachments" aria-label={translate('Attachment', "附件")}>{attachments.map((name, index) => typeof name !== 'string'
    ? <AttachmentRow key={name.id} item={name} onRemove={onRemove && (() => onRemove(index))}
      onRetry={onRetry && (() => onRetry(name, index))} />
    : <li key={index} data-removable={Boolean(onRemove) || undefined}><File aria-hidden /><span title={name}>{name}</span>
    {onRemove && <button className="cx-icon cx-remove-attachment" type="button" aria-label={translate("Remove attachment {name}", "移除附件 {name}", { name })} onClick={() => onRemove(index)}><X aria-hidden /></button>}
  </li>)}</ul>
}

export type SteadyComposerProps = ComponentProps<typeof SteadyComposer>
export function SteadySendButton({ running, disabled, onSend, onStop, state, onAction, onExplainBlocked, appearance = 'default', icon }: {
  running?: boolean; disabled?: boolean; onSend?: () => void; onStop?: () => void
  state?: ComposerSubmitState; onAction?: () => void; onExplainBlocked?: (reason: string | null) => void
  appearance?: 'default' | 'discussion'; icon?: ReactNode
}) {
  const translate = useSteadyText()
  const kind = state?.kind || (running ? 'stop' : 'send'), loading = state?.loading || false
  const unavailable = state?.disabled ?? (running ? false : disabled ?? false)
  const labels = { send: translate('Send task', '发送任务'), stop: translate('Stop generating', '停止生成'), queue: translate('Queue', '加入队列'), steer: translate('Steer', '调整当前任务'), resume: translate('Resume task', '继续任务'), voice: translate('Start voice', '开始语音'), 'end-voice': translate('End voice', '结束语音'), 'send-dictation': translate('Send dictation', '发送听写'), unknown: translate('Action unavailable', '操作状态不可用') }
  const specialIcon = kind === 'steer' ? 'codexSteer' : kind === 'voice' ? 'voice5BarsSoundwave' : kind === 'resume' ? 'play' : null
  return <button className="cx-send" type={onAction || onSend || kind !== 'send' ? 'button' : 'submit'}
    data-kind={kind} data-appearance={appearance} data-loading={loading || undefined} aria-label={labels[kind]}
    aria-disabled={unavailable || loading ? true : undefined} aria-busy={loading ? true : undefined}
    disabled={unavailable === true || !!loading || kind === 'unknown'}
    onClick={event => {
      if (unavailable === 'explain') { event.preventDefault(); onExplainBlocked?.(state?.blockedReason || null); return }
      if (unavailable || loading) { event.preventDefault(); return }
      if (onAction) onAction(); else if (kind === 'stop') onStop?.(); else if (kind === 'send') onSend?.()
    }}>
    {icon || (specialIcon ? <ComposerActionIcon name={specialIcon} /> : kind === 'stop' || kind === 'end-voice'
      ? <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M4.5 5.75C4.5 5.05964 5.05964 4.5 5.75 4.5H14.25C14.9404 4.5 15.5 5.05964 15.5 5.75V14.25C15.5 14.9404 14.9404 15.5 14.25 15.5H5.75C5.05964 15.5 4.5 14.9404 4.5 14.25V5.75Z" /></svg>
      : <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path fill="currentColor" d="M9.33467 16.6663V4.93978L4.6374 9.63704L4.1667 9.16634L3.69599 8.69661L9.52998 2.86263L9.63447 2.77767C9.8925 2.60753 10.2433 2.63564 10.4704 2.86263L16.3034 8.69661L16.3884 8.80111C16.5588 9.05922 16.5306 9.40982 16.3034 9.63704C16.0762 9.86414 15.7255 9.89242 15.4675 9.722L15.363 9.63704L10.6647 4.9388V16.6663C10.6647 17.0336 10.367 17.3314 9.99971 17.3314C9.63259 17.3312 9.33467 17.0335 9.33467 16.6663ZM4.6374 9.63704C4.3777 9.89674 3.95569 9.89674 3.69599 9.63704C3.43657 9.37744 3.43668 8.95628 3.69599 8.69661L4.6374 9.63704Z" /></svg>)}
  </button>
}

export function SteadyComposer(inputProps: {
  value: string; onChange: (value: string) => void; onSend: (submission: ComposerSubmission) => void; running?: boolean; onStop: () => void
  model: string; models: readonly ComposerModel[]; onModelChange: (value: string) => void; effort?: SteadyEffortControl
  attachments?: SteadyAttachmentBarProps['attachments']; onAttach?: (files: readonly File[]) => void
  onRemove?: SteadyAttachmentBarProps['onRemove']; onRetry?: SteadyAttachmentBarProps['onRetry']; placeholder?: string
  submitKey?: ComposerSubmitKey
  mode?: ComposerMode; onModeChange?: (mode: ComposerMode) => void
  escapeState?: Omit<ComposerEscapeState, 'isComposing' | 'hasFocusedComposer'>
  onEscapeAction?: (action: ComposerEscapeAction) => void
  /** Defaults to this form. A host can explicitly opt into a wider keyboard scope. */
  escapeScopeRef?: RefObject<HTMLElement | null>
  /** Replaces the attachment button while preserving the existing file picker. */
  addMenu?: (context: { anchorRef: RefObject<HTMLFormElement | null>; selectFiles: () => void }) => ReactNode
  editorRef?: Ref<SteadyComposerEditorHandle>
  /** Optional PM document, selection, mention and extension host adapters. */
  editor?: Omit<SteadyComposerEditorProps, 'value' | 'onChange' | 'onSubmit' | 'submitKey' | 'mode' | 'onModeChange' | 'placeholder'>
  submitState?: ComposerSubmitStateInput
  onQueue?: (submission: ComposerSubmission) => void; onSteer?: (submission: ComposerSubmission) => void
  onResume?: () => void; onVoiceStart?: () => void; onVoiceEnd?: () => void; onSendDictation?: () => void
  onExplainBlocked?: (reason: string | null) => void
  /** Optional host submit pipeline. Keyboard submission is separate from stop/voice button activation. */
  onEditorSubmit?: (submission: ComposerSubmission) => void
  appearance?: 'default' | 'discussion'; editorLayout?: 'multiline' | 'single-line'; expanded?: boolean; actionIcon?: ReactNode
  trailingTools?: ReactNode
}) {
  const translate = useSteadyText()
  const { value, onChange, onSend, running = false, onStop, model, models, onModelChange, effort,
  attachments = [], onAttach, onRemove, onRetry, placeholder = translate('Give Codex a task…', '交给 Codex 一项任务…'), submitKey = 'enter',
  mode = 'default', onModeChange, escapeState, onEscapeAction, escapeScopeRef, addMenu, editorRef, editor,
  submitState, onQueue, onSteer, onResume, onVoiceStart, onVoiceEnd, onSendDictation, onExplainBlocked, onEditorSubmit,
  appearance = 'default', editorLayout = 'multiline', expanded = false, actionIcon, trailingTools } = inputProps
  const form = useRef<HTMLFormElement>(null)
  const input = useRef<SteadyComposerEditorHandle | null>(null)
  const composing = useRef(false)
  const escapeHandler = useRef<(event: KeyboardEvent) => boolean>(() => false)
  const canSend = !!(value.trim() || attachments.length) && !running
  const resolved = submitState ? resolveComposerSubmitState(submitState) : null
  const callbacks: Record<ComposerSubmitKind, (() => void) | ((submission: ComposerSubmission) => void) | undefined> = {
    send: onSend, stop: onStop, queue: onQueue, steer: onSteer, resume: onResume, voice: onVoiceStart, 'end-voice': onVoiceEnd, 'send-dictation': onSendDictation,
  }
  const missingAction = resolved && resolved.kind !== 'unknown' && (resolved.disabled === 'explain' ? !onExplainBlocked : !callbacks[resolved.kind])
  const actionState = resolved && missingAction ? { ...resolved, disabled: true as const } : resolved
  const activatePrimary = (submission: ComposerSubmission) => {
    if (composing.current) return
    if (!actionState) { if (canSend) onSend(submission); return }
    if (actionState.disabled === 'explain') { onExplainBlocked?.(actionState.blockedReason); return }
    if (actionState.disabled || actionState.loading || actionState.kind === 'unknown') return
    callbacks[actionState.kind]?.(submission)
  }
  const submitEditor = (submission: ComposerSubmission) => {
    if (composing.current) return
    if (!submitState) { if (canSend) onSend(submission); return }
    if (!resolved || resolved.kind === 'unknown' || !submitState.interactionsEnabled || submitState.resumePending) return
    if (submitState.dictation !== null) { if (submitState.dictation === 'ready') onSendDictation?.(); return }
    if (submitState.submitDisabled || resolveComposerTurnState(submitState.turn, submitState.host).mode === 'stop') return
    if (onEditorSubmit) { onEditorSubmit(submission); return }
    if (submitState.submitBlockReason && !submitState.acceptsBlockedDraft) { onExplainBlocked?.(submitState.submitBlockReason); return }
    const turn = resolveComposerTurnState(submitState.turn, submitState.host)
    const kind = turn.responseInProgress && !submitState.turn.isAeon ? submitState.followUpAction : 'send'
    callbacks[kind]?.(submission)
  }
  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      const scope = escapeScopeRef?.current ?? form.current
      if (!scope || !(event.target instanceof Node) || !scope.contains(event.target) || event.defaultPrevented ||
          event.key !== 'Escape' || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey ||
          isComposerImeEvent(event, composing.current) || isComposerEscapeBoundary(event.target)) return false
      const action = resolveComposerEscapeAction({
        ...escapeState,
        isComposing: false,
        isResponseInProgress: escapeState?.isResponseInProgress ?? running,
        isTerminalTarget: escapeState?.isTerminalTarget || (
          event.target instanceof Element && event.target.closest('[data-codex-terminal]') !== null
        ),
        hasFocusedComposer: input.current?.view?.hasFocus() || false,
      })
      if (!action) return false
      // External runtime actions have no local substitute and never fall through.
      if (action !== 'focus-composer' && action !== 'stop-turn' && !onEscapeAction) return false
      event.preventDefault()
      event.stopPropagation()
      if (action === 'focus-composer') input.current?.focus()
      if (action === 'stop-turn') onStop()
      onEscapeAction?.(action)
      return true
    }
    escapeHandler.current = handleEscape
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [escapeScopeRef, escapeState, onEscapeAction, onStop, running])
  return <form ref={form} className="cx-composer" data-mode={mode} data-appearance={appearance} data-editor-layout={editorLayout} data-expanded={expanded || undefined} data-codex-composer-root aria-label={translate('Task input', "任务输入框")}
    onSubmit={(event) => { event.preventDefault(); submitEditor({ gesture: 'primary' }) }}>
    <div className="cx-composer-body">
    <div className="cx-composer-attachments"><SteadyAttachmentBar attachments={attachments} onRemove={onRemove} onRetry={onRetry} /></div>
    <div className="cx-composer-input">
      <SteadyComposerEditor {...editor} ref={handle => { input.current = handle; if (typeof editorRef === 'function') editorRef(handle); else if (editorRef) editorRef.current = handle }}
        value={value} onChange={onChange} placeholder={placeholder} submitKey={submitKey} mode={mode} onModeChange={onModeChange} onSubmit={submitEditor}
        onEditorKeyDown={(event, view) => escapeHandler.current(event) ? 'handled' : editor?.onEditorKeyDown?.(event, view)}
        onCompositionStateChange={active => { composing.current = active; editor?.onCompositionStateChange?.(active) }} />
    </div>
    <div className="cx-composer-tools">
      <div className="cx-composer-leading">
      {onAttach
        ? <FileButton multiple onChange={onAttach}>{trigger => addMenu
          ? addMenu({ anchorRef: form, selectFiles: trigger.onClick })
          : <button {...trigger} className="cx-icon" aria-label={translate('Add attachment', "添加附件")}><Plus aria-hidden /></button>}
        </FileButton>
        : addMenu?.({ anchorRef: form, selectFiles: () => {} })}
      </div>
      <div className="cx-composer-trailing">
        <SteadyModelSelect model={model} models={models} onModelChange={onModelChange} effort={effort} />
        <div className="cx-composer-actions">
          {trailingTools}
          {actionState?.auxiliaryVoice && <button className="cx-icon" type="button" aria-label={translate('Resume voice', "继续语音")} disabled={!onVoiceStart} onClick={onVoiceStart}><ComposerActionIcon name="voice5BarsSoundwave" /></button>}
          <div className="cx-composer-primary-action"><SteadySendButton running={running} disabled={!canSend} onStop={onStop}
            state={actionState || undefined} onAction={actionState ? () => activatePrimary({ gesture: 'primary' }) : undefined}
            onExplainBlocked={onExplainBlocked} appearance={appearance} icon={actionIcon} /></div>
        </div>
      </div>
    </div>
    </div>
  </form>
}

export function SteadyApproval({ title, description, command, status, onDecision, onReset }: {
  title: string; description: string; command: string; status: 'pending' | 'allowed' | 'denied'
  onDecision: (result: 'allowed' | 'denied') => void; onReset?: () => void
}) {
  const translate = useSteadyText()
  return <section className="cx-approval" aria-label={title}>
    <div className="cx-approval-body"><header><h3>{title}</h3><p>{description}</p></header><pre><code>{command}</code></pre></div>
    <footer>{status === 'pending' ? <>
      <SteadyButton onClick={() => onDecision('denied')}>{translate('Deny', '拒绝')}</SteadyButton>
      <SteadyButton tone="solid" onClick={() => onDecision('allowed')}>{translate('Allow once', '允许一次')}</SteadyButton>
    </> : <><span role="status">{status === 'allowed' ? translate('Allowed · Example check passed', '已允许 · 示例检查通过') : translate('Denied', '已拒绝')}</span>
      {onReset && <button className="cx-btn" type="button" onClick={onReset}>{translate('Reopen approval', '重新打开审批')}</button>}</>}</footer>
  </section>
}

export function SteadyDialog(props:SteadyDialogProps) { return <SourceDialog {...props}/> }

export function SteadySwitch({ label, tone = 'neutral', id:inputId, ...props }: SourceSwitchProps & {label:string}) {
  const id = useId()
  return <SourceSwitch {...props} tone={tone} aria-label={label} id={inputId??id}/>
}

export { SteadyCopy } from './copy'
