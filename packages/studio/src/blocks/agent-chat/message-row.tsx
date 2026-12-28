import { useSteadyConfig } from '../../tokens/provider'
import { useSteadyText } from '../../tokens/locale'
import { memo, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { AgentIcon as SteadyIcon } from './agent-icon'
import { SteadyButton } from '../../primitives/button'
import { SteadyMarkdown } from '../../primitives/content'
import { SteadyAlert, SteadyBadge } from '../../primitives/feedback'
import { SourceTextarea } from '../../primitives/textarea'
import { SteadyMessageBubble } from '../message-bubble'
import { projectMessageBody } from './message-body'
import { SteadyAgentActivityTimeline, SteadyAgentThinkingDots } from './activity'
import type { AgentChatMessage, SteadyAgentMessageRowProps } from './types'
import './messages.css'

function timeFormats(locale: string, timeZone?: string) {
  return {
    clock: new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', hour12: false, timeZone }),
    short: new Intl.DateTimeFormat(locale, { month: 'long', day: 'numeric', timeZone }),
    full: new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long', day: 'numeric', timeZone }),
    year: new Intl.DateTimeFormat(locale, { year: 'numeric', timeZone }),
  }
}
function messageTime(value: AgentChatMessage['createdAt'], formats: ReturnType<typeof timeFormats>) {
  if (value === undefined) return null
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return null
  const now = new Date()
  const sameYear = formats.year.format(date) === formats.year.format(now)
  const today = formats.full.format(date) === formats.full.format(now)
  const clock = formats.clock.format(date)
  const full = `${formats.full.format(date)} ${clock}`
  return { iso: date.toISOString(), full, label: today ? clock : sameYear ? `${formats.short.format(date)} ${clock}` : full }
}

function resourceHref(href?: string) {
  if (!href) return undefined
  try {
    const { protocol } = new URL(href, 'https://studio.invalid')
    return ['http:', 'https:', 'mailto:'].includes(protocol) ? href : undefined
  } catch {
    return undefined
  }
}

export const SteadyAgentMessageRow = memo(function SteadyAgentMessageRow({
  message, index, isLatest, streaming = false, density = 'full', userDisplayName, assistantDisplayName,
  showFeedback, collapseActivityOnComplete, onCopy, onEdit, onRetry, onFork, onFeedback,
  onInspectFile, onOpenPath, renderMessageExtras,
}: SteadyAgentMessageRowProps) {
  const translate = useSteadyText()
  const { locale, timeZone } = useSteadyConfig()
  const formats = useMemo(() => timeFormats(locale, timeZone), [locale, timeZone])
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [feedback, setFeedback] = useState<'like' | 'dislike' | null>(null)
  const [copyState, setCopyState] = useState<'copied' | 'failed'>()
  const [pending, setPending] = useState<'edit' | 'retry' | 'fork' | null>(null)
  const [actionError, setActionError] = useState<string>()
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const mounted = useRef(false)
  const copying = useRef(false)
  const editorRef = useRef<HTMLTextAreaElement>(null)
  const editButtonRef = useRef<HTMLButtonElement>(null)
  const returnToEditButton = useRef(false)
  const editWarningId = useId()
  const user = message.role === 'user'
  const assistant = message.role === 'assistant'
  const canEdit = user && message.editable !== false && !!onEdit && !streaming
  const showEditor = editing && canEdit
  const name = message.senderName?.trim() || (user ? userDisplayName?.trim() :
    assistant ? assistantDisplayName?.trim() || 'Agent' : undefined)
  const showHeader = name || message.engineLabel || message.modelLabel || message.badge
  const { body, activity } = useMemo(() => projectMessageBody(message), [message])
  let tail = message.blocks?.at(-1)
  for (let i = (message.blocks?.length ?? 1) - 2; tail?.type === 'text' && !tail.text.trim() && i >= 0; i--) {
    tail = message.blocks?.[i]
  }
  const failure = message.error || (tail?.type === 'error' ? tail.message || tail.title : undefined)
    || (message.status === 'failed' ? translate('Could not complete the reply.', '回复未能完成。') : undefined)
  const activeToolAtTail = tail?.type === 'tool' && (!tail.status || tail.status === 'running' || tail.status === 'pending')
  const thinking = streaming && !body.trim() && !activity.some(block => block.type === 'tool' || (block.type === 'text' && block.text.trim()))
  const time = messageTime(message.createdAt, formats)
  const extras = showEditor ? null : renderMessageExtras?.(message)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      clearTimeout(copyTimer.current)
    }
  }, [])

  useLayoutEffect(() => {
    if (showEditor) editorRef.current?.focus({ preventScroll: true })
    else if (returnToEditButton.current) {
      returnToEditButton.current = false
      editButtonRef.current?.focus({ preventScroll: true })
    }
  }, [showEditor])

  function closeEditor() {
    returnToEditButton.current = true
    setEditing(false)
    setActionError(undefined)
  }

  async function copy() {
    if (copying.current) return
    copying.current = true
    clearTimeout(copyTimer.current)
    try {
      if (onCopy) await onCopy(message)
      else await navigator.clipboard.writeText(body)
      if (mounted.current) setCopyState('copied')
    } catch {
      if (mounted.current) setCopyState('failed')
    } finally {
      copying.current = false
      if (mounted.current) copyTimer.current = setTimeout(() => setCopyState(undefined), 1200)
    }
  }

  async function runAction(action: NonNullable<typeof pending>, run: () => void | Promise<void>, error: string) {
    if (pending) return
    setActionError(undefined)
    setPending(action)
    try {
      await run()
      if (action === 'edit' && mounted.current) closeEditor()
    } catch {
      if (mounted.current) setActionError(error)
    } finally {
      if (mounted.current) setPending(null)
    }
  }

  function submitEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = draft.trim()
    if (!onEdit || !text || !canEdit) return
    void runAction('edit', () => onEdit(message, text), translate('Could not send. Try again.', '发送失败，请重试。'))
  }

  function toggleFeedback(value: NonNullable<typeof feedback>) {
    const next = feedback === value ? null : value
    setFeedback(next)
    onFeedback?.(message, next)
  }

  return (
    <article className="cx-agent-message-row" data-role={message.role} data-density={density}
      data-latest={isLatest || undefined} data-streaming={streaming || undefined} data-msg-idx={index}
      tabIndex={-1} aria-label={name || (user ? translate('Your message', '你的消息') : translate('System message', '系统消息'))}>
      {showHeader && <header className="cx-agent-message-header">
        {name && <span className="cx-agent-message-name">{name}</span>}
        {message.engineLabel && <span className="cx-agent-message-detail">{message.engineLabel}</span>}
        {message.modelLabel && <span className="cx-agent-message-detail">{message.modelLabel}</span>}
        {message.badge && <SteadyBadge variant="outline" className="cx-agent-message-badge">{message.badge}</SteadyBadge>}
      </header>}
      {showEditor ? (
        <form className="cx-agent-message-edit" onSubmit={submitEdit} aria-busy={pending === 'edit' || undefined}>
          <SourceTextarea ref={editorRef} className="cx-agent-message-editor" variant="plain" rows={4}
            value={draft} readOnly={pending === 'edit'} aria-label={translate('Edit message', "编辑消息")} aria-describedby={editWarningId}
            onChange={event => setDraft(event.target.value)}
            onKeyDown={event => {
              if (event.nativeEvent.isComposing) return
              if (event.key === 'Escape' && pending !== 'edit') {
                event.preventDefault()
                event.stopPropagation()
                closeEditor()
              } else if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                event.preventDefault()
                event.currentTarget.form?.requestSubmit()
              }
            }} />
          <p className="cx-agent-message-edit-warning" id={editWarningId}>{translate('This replaces the message and subsequent conversation. Workspace changes will remain.', '将替换此消息及后续对话。已修改的工作区文件不会回滚。')}</p>
          {actionError && <SteadyAlert tone="danger" className="cx-agent-message-alert">{actionError}</SteadyAlert>}
          <div className="cx-agent-message-edit-controls">
            <SteadyButton tone="ghost" size="compact" disabled={pending === 'edit'} onClick={closeEditor}>{translate('Cancel', '取消')}</SteadyButton>
            <SteadyButton type="submit" tone="solid" size="compact" loading={pending === 'edit'} disabled={!draft.trim()}>{translate('Send', '发送')}</SteadyButton>
          </div>
        </form>
      ) : (
        <div className="cx-agent-message-body">
          {!!message.resources?.length && (
            <div className="cx-agent-message-resources" aria-label={translate('References', "引用资源")}>
              {message.resources.map(resource => {
                const href = resourceHref(resource.href)
                const label = <><SteadyIcon name="paperclip" size={13} /><span>{resource.label}</span></>
                const title = resource.detail || resource.kind || resource.label
                return href
                  ? <a className="cx-agent-message-resource" key={resource.id} href={href} title={title}>{label}</a>
                  : <span className="cx-agent-message-resource" key={resource.id} title={title}>{label}</span>
              })}
            </div>
          )}
          {user ? (
            (body || !!message.attachments?.length) && <SteadyMessageBubble compact={density === 'compact'}
              message={{ id: message.id, role: 'user', text: body, attachments: message.attachments }} />
          ) : (
            <>
              {(message.blocks?.length || streaming || message.fileChanges?.length) ? (
                <SteadyAgentActivityTimeline blocks={activity} streaming={streaming} failed={!!failure}
                  startedAt={message.startedAt} durationMs={message.durationMs} collapseOnComplete={collapseActivityOnComplete}
                  showTurnSummary fileChanges={message.fileChanges} onOpenPath={onOpenPath}
                  onInspectFile={onInspectFile && (change => onInspectFile(change, message))} />
              ) : null}
              {!!body.trim() && <div className="cx-agent-message-reply" data-cursor={streaming && !activeToolAtTail || undefined}>
                <SteadyMarkdown content={body} textStyle="assistant-message" />
              </div>}
              {thinking && <div className="cx-agent-message-thinking" role="status">
                <span>Thinking</span><SteadyAgentThinkingDots />
              </div>}
              {!!message.attachments?.length && (
                <ul className="cx-agent-message-attachments" aria-label={translate('Attachment', "附件")}>
                  {message.attachments.map((file, i) => <li key={i}><SteadyIcon name="file" size={14} /><span>{file}</span></li>)}
                </ul>
              )}
            </>
          )}
          {failure && <SteadyAlert tone="danger" className="cx-agent-message-alert">{failure}</SteadyAlert>}
          {actionError && <SteadyAlert tone="danger" className="cx-agent-message-alert">{actionError}</SteadyAlert>}
          {!!message.actions?.length && (
            <div className="cx-agent-message-custom-actions">
              {message.actions.map(action => (
                <SteadyButton key={action.id} tone={action.tone ?? 'outline'} size="compact" title={action.title}
                  disabled={action.disabled} onClick={action.onClick}>{action.icon}{action.label}</SteadyButton>
              ))}
            </div>
          )}
          {extras != null && extras !== false && <div className="cx-agent-message-extras">{extras}</div>}
        </div>
      )}
      <div className="cx-agent-message-actions" role="group" aria-label={translate('Message actions', "消息操作")} hidden={streaming || showEditor}>
        {(!!body.trim() || onCopy) && (
          <button type="button" className="cx-agent-message-action" onClick={() => void copy()}
            data-active={!!copyState || undefined} aria-label={translate('Copy message', "复制消息")} title={translate('Copy', "复制")}>
            <SteadyIcon name={copyState === 'copied' ? 'check' : copyState === 'failed' ? 'warning' : 'copy'} size={15} />
            {copyState && <span>{copyState === 'copied' ? translate('Copied', '已复制') : translate('Copy failed', '复制失败')}</span>}
          </button>
        )}
        {canEdit && <button type="button" ref={editButtonRef} className="cx-agent-message-action" aria-label={translate('Edit message', "编辑消息")} title={translate('Edit', "编辑")}
          onClick={() => { setDraft(message.content); setActionError(undefined); setEditing(true) }}>
          <SteadyIcon name="editPencil" size={15} />
        </button>}
        {showFeedback && (
          <>
            <button type="button" className="cx-agent-message-action" aria-label={translate('Like', "赞")} title={translate('Like', "赞")}
              aria-pressed={feedback === 'like'} onClick={() => toggleFeedback('like')}><SteadyIcon name="thumbsUp" size={15} /></button>
            <button type="button" className="cx-agent-message-action" aria-label={translate('Dislike', "踩")} title={translate('Dislike', "踩")}
              aria-pressed={feedback === 'dislike'} onClick={() => toggleFeedback('dislike')}><SteadyIcon name="thumbsDown" size={15} /></button>
          </>
        )}
        {assistant && onRetry && (
          <button type="button" className="cx-agent-message-action" aria-label={translate('Retry', "重试")} title={translate('Retry', "重试")} disabled={!!pending}
            onClick={() => void runAction('retry', () => onRetry(message), translate('Retry failed. Try again.', '重试失败，请再试一次。'))}><SteadyIcon name="rotateCcw" size={15} /></button>
        )}
        {assistant && onFork && (
          <button type="button" className="cx-agent-message-action" aria-label={translate('Fork', "分支")} title={translate('Fork', "分支")} disabled={!!pending}
            onClick={() => void runAction('fork', () => onFork(message), translate('Could not fork. Try again.', '创建分支失败，请重试。'))}><SteadyIcon name="gitFork" size={15} /></button>
        )}
        {time && <time className="cx-agent-message-time" dateTime={time.iso} title={time.full}>{time.label}</time>}
      </div>
      <span className="cx-visually-hidden" role="status">{copyState === 'copied' ? translate('Copied', '已复制') : copyState === 'failed' ? translate('Could not copy. Try again.', '复制失败，请重试') : ''}</span>
    </article>
  )
})
