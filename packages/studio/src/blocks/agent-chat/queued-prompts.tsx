import { useSteadyText } from '../../tokens/locale'
import { useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { AgentIcon as SteadyIcon, type AgentIconName } from './agent-icon'
import { isComposerImeEvent } from '../../tokens/keyboard'
import type { SteadyAgentQueuedPromptsProps } from './types'
import './composer.css'

function QueueAction({ label, icon, disabled, onClick, children }: {
  label: string; icon: AgentIconName; disabled?: boolean; onClick: () => void; children?: ReactNode
}) {
  return <button type="button" className="cx-agent-queue-action" aria-label={label} title={label} disabled={disabled} onClick={onClick}>
    <SteadyIcon name={icon} size={14} />{children}
  </button>
}

export function SteadyAgentQueuedPrompts({ prompts, canSteer, canInsert, disabled, onSendNow, onRemove, onEdit, onReorder }: SteadyAgentQueuedPromptsProps) {
  const translate = useSteadyText()
  const [edit, setEdit] = useState<{ id: string; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState<string | null>(null)
  const [dropTarget, setDropTarget] = useState<string | null>(null)
  const operationPending = useRef(false)
  const composing = useRef(false)
  const list = useRef<HTMLOListElement>(null)
  const editor = useRef<HTMLTextAreaElement>(null)
  const returnFocus = useRef<string | null>(null)
  const editing = edit !== null && prompts.some(prompt => prompt.id === edit.id)
  const locked = disabled || busy || editing
  const sortable = prompts.length > 1 && Boolean(onReorder)
  const sendLabel = canSteer ? translate('Steer', '引导') : canInsert ? translate('Insert', '插入') : translate('Send now', '立即发送')

  useLayoutEffect(() => {
    if (edit && !editing) setEdit(null)
    const input = editor.current
    const viewport = list.current
    const row = input?.closest('.cx-agent-queue-row')
    if (!editing || !input || !viewport || !row) return
    input.focus({ preventScroll: true })
    input.setSelectionRange(input.value.length, input.value.length)
    const viewportRect = viewport.getBoundingClientRect()
    const rowRect = row.getBoundingClientRect()
    if (rowRect.bottom > viewportRect.bottom) viewport.scrollTop += rowRect.bottom - viewportRect.bottom
    else if (rowRect.top < viewportRect.top) viewport.scrollTop += rowRect.top - viewportRect.top
  }, [editing])

  useLayoutEffect(() => {
    if (editing || returnFocus.current === null) return
    const button = Array.from(list.current?.querySelectorAll<HTMLButtonElement>('[data-edit-prompt]') ?? [])
      .find(item => item.dataset.editPrompt === returnFocus.current)
    button?.focus({ preventScroll: true })
    returnFocus.current = null
  }, [editing])

  function closeEditor() {
    returnFocus.current = edit?.id ?? null
    composing.current = false
    setEdit(null)
    setError('')
  }

  async function mutate(operation: () => void | Promise<void>, fallback: string, onSuccess?: () => void) {
    if (disabled || operationPending.current) return
    operationPending.current = true
    setBusy(true)
    setError('')
    try {
      await operation()
      onSuccess?.()
    } catch (cause) {
      setError(cause instanceof Error && cause.message ? cause.message : fallback)
      if (editing) editor.current?.focus({ preventScroll: true })
    } finally {
      operationPending.current = false
      setBusy(false)
    }
  }

  function saveEdit() {
    if (!edit || !onEdit || !edit.text.trim() || composing.current) return
    void mutate(() => onEdit(edit.id, edit.text), translate('Could not save instructions. Try again.', '保存引导失败，请重试。'), closeEditor)
  }

  function reorder(from: number, to: number) {
    if (locked || !onReorder || from === to || from < 0 || to < 0 || to >= prompts.length) return
    const next = [...prompts]
    const [prompt] = next.splice(from, 1)
    next.splice(to, 0, prompt)
    void mutate(() => onReorder(next), translate('Could not reorder. Try again.', '调整顺序失败，请重试。'))
  }

  function endDrag() { setDragging(null); setDropTarget(null) }

  if (!prompts.length) return null
  return <section className="cx-agent-queue" aria-label={translate('Queued messages', "待发送消息")} aria-busy={busy}>
    <ol ref={list} className="cx-agent-queue-list" role="list" data-editing={editing || undefined}>
      {prompts.map((prompt, index) => {
        const isEditing = editing && edit.id === prompt.id
        const summary = [prompt.text, ...(prompt.resources?.map(resource => resource.label) ?? [])].filter(Boolean).join(' · ')
        const source = prompt.sourceLabel?.trim() || translate('Unknown source', '来源未知')
        return <li key={prompt.id} className="cx-agent-queue-row" data-editing={isEditing || undefined}
          data-dragging={dragging === prompt.id || undefined} data-drop-target={dropTarget === prompt.id || undefined}
          onDragOver={event => {
            if (dragging === null || locked) return
            event.preventDefault()
            event.dataTransfer.dropEffect = 'move'
            setDropTarget(dragging === prompt.id ? null : prompt.id)
          }}
          onDrop={event => {
            if (dragging === null || locked) return
            event.preventDefault()
            reorder(prompts.findIndex(item => item.id === dragging), index)
            endDrag()
          }}>
          {sortable && <span className="cx-agent-queue-grip" aria-hidden="true" title={translate('Drag to reorder', "拖动排序")} draggable={!locked}
            onDragStart={event => {
              if (locked) { event.preventDefault(); return }
              event.dataTransfer.setData('application/x-steady-agent-queued-prompt', prompt.id)
              event.dataTransfer.effectAllowed = 'move'
              setDragging(prompt.id)
            }} onDragEnd={endDrag}><SteadyIcon name="gripVertical" size={14} /></span>}
          <span className="cx-agent-queue-position" aria-hidden="true">{index + 1}</span>
          {isEditing ? <div className="cx-agent-queue-editor">
            <textarea ref={editor} aria-label={translate('Edit instructions', "编辑引导内容")} value={edit.text} readOnly={disabled || busy}
              onChange={event => setEdit({ id: prompt.id, text: event.currentTarget.value })}
              onCompositionStart={() => { composing.current = true }} onCompositionEnd={() => { composing.current = false }}
              onBlur={() => { composing.current = false }}
              onKeyDown={event => {
                if (isComposerImeEvent(event.nativeEvent, composing.current)) return
                if (event.key === 'Escape') {
                  event.preventDefault()
                  event.stopPropagation()
                  if (!operationPending.current) closeEditor()
                } else if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
                  if (!event.repeat) saveEdit()
                }
              }} />
            <QueueAction icon="check" label={translate('Save instructions', "保存引导")} disabled={disabled || busy || !edit.text.trim()} onClick={saveEdit} />
            <QueueAction icon="x" label={translate('Cancel edit', "取消编辑")} disabled={busy} onClick={closeEditor} />
          </div> : <>
            <span className="cx-agent-queue-text" title={`${source}：${summary}`}>{source} · {summary}</span>
            <div className="cx-agent-queue-actions">
              {sortable && <>
                <QueueAction icon="chevronUp" label={translate("Move message {index} up", "上移第 {index} 条消息", { index: index + 1 })} disabled={locked || index === 0} onClick={() => reorder(index, index - 1)} />
                <QueueAction icon="chevronDown" label={translate("Move message {index} down", "下移第 {index} 条消息", { index: index + 1 })} disabled={locked || index === prompts.length - 1} onClick={() => reorder(index, index + 1)} />
              </>}
              {onSendNow && <QueueAction icon={canSteer || canInsert ? 'codexSteer' : 'cornerUpRight'} label={sendLabel} disabled={locked}
                onClick={() => { if (!locked) void mutate(() => onSendNow(prompt.id, index), translate('Could not send. Try again.', '发送失败，请重试。')) }}>
                <span className="cx-agent-queue-send-label">{sendLabel}</span>
              </QueueAction>}
              {onEdit && <button type="button" className="cx-agent-queue-action" data-edit-prompt={prompt.id} title={translate('Edit instructions', "编辑引导")} aria-label={translate('Edit instructions', "编辑引导")}
                disabled={locked} onClick={() => { setError(''); setEdit({ id: prompt.id, text: prompt.text }) }}><SteadyIcon name="pencil" size={14} /></button>}
              {onRemove && <QueueAction icon="trash2" label={translate('Remove', "移除")} disabled={locked}
                onClick={() => { if (!locked) void mutate(() => onRemove(prompt.id, index), translate('Could not remove. Try again.', '移除失败，请重试。')) }} />}
            </div>
          </>}
        </li>
      })}
    </ol>
    {error && <p className="cx-agent-composer-error" role="alert">{error}</p>}
  </section>
}
