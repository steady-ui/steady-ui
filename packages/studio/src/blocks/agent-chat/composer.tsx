import { useSteadyText } from '../../tokens/locale'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { AgentIcon as SteadyIcon } from './agent-icon'
import { SteadyAttachmentBar, SteadySendButton } from '../../primitives/controls'
import { isComposerEscapeBoundary, isComposerImeEvent } from '../../tokens/keyboard'
import { SteadyComposerAddMenu } from '../composer-add-menu'
import { composerDocumentFromText, SteadyComposerEditor } from '../composer-editor'
import type { ComposerDocumentJSON, ComposerMentionQuery, SteadyComposerEditorHandle } from '../composer-editor'
import type { ComposerSubmitState } from '../composer-submit-state'
import { SteadyModelSelect } from '../model-picker'
import { AgentModelPicker, AgentProviderPicker } from './composer-selectors'
import { SteadyAgentQueuedPrompts } from './queued-prompts'
import { SteadyAgentTodoFloat } from './todo-float'
import type { AgentMentionOption, AgentSlashCommand, SteadyAgentComposerProps } from './types'
import './composer.css'

function readStorage(storage: 'localStorage' | 'sessionStorage', key: string | undefined): string {
  if (!key) return ''
  try { return window[storage].getItem(key) ?? '' } catch { return '' }
}

function writeStorage(storage: 'localStorage' | 'sessionStorage', key: string | undefined, value: string) {
  if (!key) return
  try {
    if (value) window[storage].setItem(key, value)
    else window[storage].removeItem(key)
  } catch { /* Storage can be unavailable even when the editor works. */ }
}

function restoreDraft(raw: string): { text: string; document?: ComposerDocumentJSON } {
  if (!raw.startsWith('{')) return { text: raw }
  try {
    const draft = JSON.parse(raw)
    if (draft?.version === 1 && typeof draft.text === 'string' && draft.document?.type === 'doc') return draft
  } catch { /* A draft can also be plain text. */ }
  return { text: raw }
}

function persistDraft(key: string | undefined, text: string, document?: ComposerDocumentJSON) {
  if (!key) return
  let stored = text
  if (text && document) {
    try { stored = JSON.stringify({ version: 1, text, document }) } catch { /* Host mention metadata can be non-serializable. */ }
  }
  writeStorage('localStorage', key, stored)
}

function restoreHistory(key: string | undefined): string[] | undefined {
  const raw = readStorage('sessionStorage', key)
  if (!raw) return
  try {
    const value: unknown = JSON.parse(raw)
    if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string').slice(-50)
  } catch { /* The current editor can still keep its session history in memory. */ }
}

function fuzzyMatch(query: string, value: string) {
  const target = value.toLocaleLowerCase()
  let from = 0
  for (const char of query) {
    const index = target.indexOf(char, from)
    if (index === -1) return false
    from = index + char.length
  }
  return true
}

function mentionKey(query: ComposerMentionQuery) { return `@${query.from}:${query.to}:${query.query}` }
function commandName(command: AgentSlashCommand) { return `/${command.name.replace(/^\/+/, '')}` }
function commandInput(command: AgentSlashCommand) { return command.insertText ?? `${commandName(command)} ` }

function hasModifiers(event: Pick<KeyboardEvent, 'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey'>) {
  return event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
}

function actionState(kind: 'stop' | 'queue', disabled: boolean, loading: boolean): ComposerSubmitState {
  return { kind, disabled, loading, blockedReason: null, canStartVoice: false, auxiliaryVoice: false }
}

export function SteadyAgentComposer(props: SteadyAgentComposerProps) {
  return <AgentComposerDock key={props.draftKey} {...props} />
}

function AgentComposerDock(inputProps: SteadyAgentComposerProps) {
  const translate = useSteadyText()
  const {
  value, onChange, onSubmit, onStop, running = false, stopping = false, disabled = false, disabledReason,
  allowQueueWhileRunning = false, placeholder = translate('Send a message…', '发送消息…'), submitKey = 'enter', density = 'full', draftKey,
  model, models, onModelChange, effort, agentPicker, speed, modelPickerPlacement = 'trailing', modelMenuVariant = 'afk',
  addMenuGroups = [], onAddMenuAction, onAttachFiles, attachments = [],
  onRemoveAttachment, onRetry, contextChips = [], onRemoveContextChip, mentions, slashCommands, onSlashCommand, todos,
  queuedPrompts, canSteerQueued, canInsertQueued, onSendQueued, onRemoveQueued, onEditQueued, onReorderQueued,
  leadingTools, trailingTools, dockBanner, metaLeft, metaRight, focusRevision,
} = inputProps
  const editor = useRef<SteadyComposerEditorHandle | null>(null)
  const card = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const listId = useId()
  const reasonId = useId()
  const fileActionId = `${useId()}-attach-files`
  const composing = useRef(false)
  const modifiedKey = useRef(false)
  const mounted = useRef(false)
  const submitPending = useRef(false)
  const stopPending = useRef(false)
  const selectedCommand = useRef<AgentSlashCommand | null>(null)
  const trackedValue = useRef(value)
  const history = useRef<string[]>([])
  const historyIndex = useRef<number | null>(null)
  const recalling = useRef(false)
  const historyDraft = useRef('')
  const draftStorageKey = draftKey ? `steady-agent-composer:draft:${draftKey}` : undefined
  const historyStorageKey = draftKey ? `steady-agent-composer:history:${draftKey}` : undefined
  const [focused, setFocused] = useState(false)
  const [isComposing, setIsComposing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [stopRequested, setStopRequested] = useState(false)
  const [error, setError] = useState('')
  const [query, setQuery] = useState<ComposerMentionQuery | null>(null)
  const [dismissed, setDismissed] = useState('')
  const [selection, setSelection] = useState({ key: '', index: 0 })

  const mentionNeedle = query?.query.toLocaleLowerCase()
  const mentionMatches = mentionNeedle === undefined ? [] : (mentions ?? []).filter(option =>
    [option.label, option.kind, option.detail].some(field => field != null && fuzzyMatch(mentionNeedle, field)))
  const slashToken = /^\/([^\s/]*)$/.exec(value)?.[1]
  const slashMatches = slashToken === undefined ? [] : (slashCommands ?? []).filter(command =>
    commandName(command).toLocaleLowerCase().startsWith(`/${slashToken.toLocaleLowerCase()}`))
  const menuAvailable = focused && !disabled && !isComposing
  const activeMentionKey = query && mentions?.length ? mentionKey(query) : ''
  const slashKey = slashMatches.length ? `/${slashToken}` : ''
  const mentionOpen = menuAvailable && !!activeMentionKey && activeMentionKey !== dismissed
  const slashOpen = menuAvailable && !mentionOpen && !!slashKey && slashKey !== dismissed
  const menuKey = mentionOpen ? activeMentionKey : slashOpen ? slashKey : ''
  const optionCount = mentionOpen ? mentionMatches.length : slashOpen ? slashMatches.length : 0
  const activeIndex = Math.min(selection.key === menuKey ? selection.index : 0, optionCount - 1)
  const activeId = activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined
  const activeSlash = slashOpen ? slashMatches[activeIndex] : undefined
  const hasInput = Boolean(value.trim() || attachments.length || contextChips.length)
  const canSubmit = !disabled && !submitting && !isComposing && hasInput &&
    (!running || (allowQueueWhileRunning && !(stopping || stopRequested)))
  const canStop = running && !!onStop && !stopping && !stopRequested
  const menuGroups = onAttachFiles ? [...addMenuGroups, {
    id: fileActionId, title: translate('Attachment', '附件'), items: [{ id: fileActionId, label: translate('Add attachment', '添加附件'), icon: <SteadyIcon name="paperclip" size={16} /> }],
  }] : addMenuGroups
  const modelPicker = models?.length && onModelChange
    ? modelMenuVariant === 'slider'
      ? <fieldset disabled={disabled} className="cx-agent-composer-picker">
        <SteadyModelSelect models={models} model={model ?? models[0].id} onModelChange={onModelChange} effort={effort} />
      </fieldset>
      : <AgentModelPicker models={models} model={model ?? models[0].id} onModelChange={onModelChange}
        effort={effort} speed={speed} disabled={disabled} />
    : null

  function replaceText(text: string) {
    const input = editor.current
    if (!input) return
    input.setDocument(composerDocumentFromText(text).toJSON())
    input.setTextSelection(text.length)
  }

  useLayoutEffect(() => {
    mounted.current = true
    const saved = restoreDraft(readStorage('localStorage', draftStorageKey))
    if (saved.text && (!trackedValue.current || trackedValue.current === saved.text)) {
      const input = editor.current
      if (saved.document && input) {
        try { input.setDocument(saved.document); input.setTextSelection(saved.text.length) } catch { replaceText(saved.text) }
      } else replaceText(saved.text)
    } else if (trackedValue.current) persistDraft(draftStorageKey, trackedValue.current, editor.current?.getDocument())
    history.current = restoreHistory(historyStorageKey) ?? history.current
    return () => { mounted.current = false }
  }, [draftStorageKey, historyStorageKey])

  useEffect(() => {
    if (!disabled && focusRevision !== undefined) editor.current?.focus()
  }, [disabled, focusRevision])

  useLayoutEffect(() => {
    const dom = editor.current?.view?.dom
    if (!dom) return
    const attributes = {
      'aria-autocomplete': mentions?.length || slashCommands?.length ? 'list' : undefined,
      'aria-controls': menuKey ? listId : undefined,
      'aria-activedescendant': menuKey ? activeId : undefined,
      'aria-describedby': disabled && disabledReason ? reasonId : undefined,
    }
    for (const [name, attribute] of Object.entries(attributes)) {
      if (attribute) dom.setAttribute(name, attribute)
      else dom.removeAttribute(name)
    }
    const popupList = list.current
    const row = activeId ? document.getElementById(activeId) : null
    if (!popupList || !row) return
    if (row.offsetTop < popupList.scrollTop) popupList.scrollTop = row.offsetTop
    else if (row.offsetTop + row.offsetHeight > popupList.scrollTop + popupList.clientHeight) {
      popupList.scrollTop = row.offsetTop + row.offsetHeight - popupList.clientHeight
    }
  }, [activeId, disabled, disabledReason, listId, mentions?.length, menuKey, reasonId, slashCommands?.length, value])

  function onEditorChange(text: string) {
    if (text === trackedValue.current) return
    trackedValue.current = text
    if (!recalling.current) historyIndex.current = null
    if (selectedCommand.current && !text.startsWith(commandInput(selectedCommand.current))) selectedCommand.current = null
    setDismissed('')
    if (text !== value) onChange(text)
  }

  function clearEditor() {
    selectedCommand.current = null
    historyIndex.current = null
    replaceText('')
    writeStorage('localStorage', draftStorageKey, '')
  }

  async function submit() {
    if (!canSubmit || submitPending.current || composing.current || stopPending.current) return
    const document = editor.current?.view?.state.doc
    const inputText = editor.current?.getText() ?? value
    const text = inputText.trim()
    if (!text && !attachments.length && !contextChips.length) return

    const usedMentions = new Map<string, AgentMentionOption>()
    document?.descendants(node => {
      const option = node.type.name === 'mention' ? node.attrs.data?.option as AgentMentionOption | undefined : undefined
      if (option && !usedMentions.has(option.id)) usedMentions.set(option.id, option)
    })
    const slashCommand = selectedCommand.current ?? slashCommands?.find(command =>
      text === commandName(command) || text.startsWith(`${commandName(command)} `))
    submitPending.current = true
    setSubmitting(true)
    setError('')
    try {
      await onSubmit({ text, mentions: [...usedMentions.values()], ...(slashCommand ? { slashCommand } : {}) })
      const entries = restoreHistory(historyStorageKey) ?? history.current
      if (text && entries.at(-1) !== text) {
        history.current = [...entries, text].slice(-50)
        writeStorage('sessionStorage', historyStorageKey, JSON.stringify(history.current))
      }
      // A newer draft may have arrived while the host was accepting this submission.
      if (mounted.current && editor.current?.view?.state.doc === document) clearEditor()
    } catch (cause) {
      if (mounted.current) setError(cause instanceof Error && cause.message ? cause.message : translate('Could not send. Try again.', '发送失败，请重试。'))
    } finally {
      submitPending.current = false
      if (mounted.current) setSubmitting(false)
    }
  }

  async function stop() {
    if (!canStop || !onStop || stopPending.current || composing.current) return
    stopPending.current = true
    setStopRequested(true)
    setError('')
    try { await onStop() } catch (cause) {
      if (mounted.current) setError(cause instanceof Error && cause.message ? cause.message : translate('Could not stop. Try again.', '停止失败，请重试。'))
    } finally {
      stopPending.current = false
      if (mounted.current) setStopRequested(false)
    }
  }

  function chooseMention(mention: AgentMentionOption) {
    if (!query || composing.current) return
    editor.current?.insertMention({
      id: mention.id, label: mention.insertText ?? (mention.label.startsWith('@') ? mention.label : `@${mention.label}`),
      kind: mention.kind, data: { option: mention },
    }, { from: query.from, to: query.to })
  }

  function chooseSlash(command: AgentSlashCommand) {
    if (composing.current || submitPending.current) return
    setDismissed(slashKey)
    setError('')
    if (command.immediate && onSlashCommand) {
      try { onSlashCommand(command); clearEditor() } catch (cause) {
        setError(cause instanceof Error && cause.message ? cause.message : translate('Command failed. Try again.', '执行命令失败，请重试。'))
      }
    } else {
      const input = commandInput(command)
      replaceText(input)
      selectedCommand.current = command
      const token = /^\/([^\s/]*)$/.exec(input)?.[1]
      if (token !== undefined) setDismissed(`/${token}`)
    }
    editor.current?.focus()
  }

  function handleMenuKey(event: KeyboardEvent) {
    if (!optionCount && event.key !== 'Escape') return false
    switch (event.key) {
      case 'Escape': setDismissed(menuKey); return true
      case 'ArrowDown':
      case 'ArrowUp':
        setSelection({ key: menuKey, index: (activeIndex + (event.key === 'ArrowDown' ? 1 : -1) + optionCount) % optionCount })
        return true
      case 'Enter':
      case 'Tab':
        if (!event.repeat && activeIndex >= 0) {
          if (mentionOpen) chooseMention(mentionMatches[activeIndex])
          else if (activeSlash) chooseSlash(activeSlash)
        }
        return true
    }
    return false
  }

  function recall(direction: 'ArrowUp' | 'ArrowDown') {
    const input = editor.current
    const previous = historyIndex.current
    const entries = history.current
    if (!input || !entries.length || input.getSelection().from !== input.getSelection().to) return false
    if (previous === null) {
      if (direction !== 'ArrowUp' || input.getText().trim()) return false
      historyDraft.current = input.getText()
    }
    const position = previous ?? entries.length
    const next = direction === 'ArrowUp' ? Math.max(0, position - 1) : position + 1
    const end = next >= entries.length
    historyIndex.current = end ? null : next
    selectedCommand.current = null
    recalling.current = true
    replaceText(end ? historyDraft.current : entries[next])
    recalling.current = false
    return true
  }

  return <div className="cx-agent-composer" data-density={density}
    onKeyDown={event => {
      if (event.key !== 'Escape' || !canStop || event.defaultPrevented || event.repeat || hasModifiers(event) ||
        !event.currentTarget.contains(event.target as Node) || isComposerEscapeBoundary(event.target) ||
        isComposerImeEvent(event.nativeEvent, composing.current)) return
      event.preventDefault()
      event.stopPropagation()
      void stop()
    }}>
    {dockBanner && <div className="cx-agent-dock-banner">{dockBanner}</div>}
    {todos && <SteadyAgentTodoFloat todos={todos} />}
    {queuedPrompts && <SteadyAgentQueuedPrompts prompts={queuedPrompts} disabled={disabled} canSteer={canSteerQueued} canInsert={canInsertQueued}
      onSendNow={onSendQueued} onRemove={onRemoveQueued} onEdit={onEditQueued} onReorder={onReorderQueued} />}
    {contextChips.length > 0 && <ul className="cx-agent-context-chips" role="list" aria-label={translate('Context', "上下文")}>
      {contextChips.map(chip => <li key={chip.id} className="cx-agent-context-chip">
        <SteadyIcon name={chip.href ? 'link' : 'fileText'} size={13} />
        <span title={chip.detail || chip.label}>{chip.label}</span>
        {onRemoveContextChip && <button type="button" className="cx-agent-chip-remove" aria-label={translate("Remove {label}", "移除 {label}", { label: chip.label })}
          onClick={() => onRemoveContextChip(chip.id)}><SteadyIcon name="x" size={12} /></button>}
      </li>)}
    </ul>}
    {error && <p className="cx-agent-composer-error" role="alert">{error}</p>}
    <div ref={card} className="cx-agent-composer-card cx-composer-add-context" role="group" aria-label={translate('Message input', "消息输入框")}
      onDragOver={event => { if (!disabled && onAttachFiles && event.dataTransfer.types.includes('Files')) event.preventDefault() }}
      onDrop={event => {
        if (disabled || !onAttachFiles || !event.dataTransfer.files.length) return
        event.preventDefault()
        onAttachFiles(event.dataTransfer.files)
      }}>
      {attachments.length > 0 && <div className="cx-agent-attachments"><SteadyAttachmentBar attachments={attachments} onRemove={onRemoveAttachment} onRetry={onRetry} /></div>}
      <div className="cx-agent-composer-input" onFocus={() => setFocused(true)} onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
      }} onKeyDownCapture={event => { modifiedKey.current = hasModifiers(event) }}>
        <SteadyComposerEditor ref={editor} value={value} onChange={onEditorChange}
          onSubmit={() => { void submit() }} placeholder={placeholder} submitKey={submitKey} disabled={disabled}
          onDocumentChange={document => persistDraft(draftStorageKey, trackedValue.current, document)}
          onCompositionStateChange={active => { composing.current = active; setIsComposing(active) }}
          onMentionQuery={next => {
            if (!next || !query || mentionKey(next) !== mentionKey(query)) setDismissed(current => current.startsWith('@') ? '' : current)
            setQuery(next)
          }}
          mentionMenu={mentionOpen && optionCount ? {
            // The editor owns modified keys, including Shift+Enter in rich blocks.
            get active() { return !modifiedKey.current }, onKeyDown: handleMenuKey,
          } : undefined}
          onEditorKeyDown={event => {
            if (hasModifiers(event)) return
            if ((slashOpen || mentionOpen) && handleMenuKey(event)) return 'handled'
            if (event.key === 'Escape' && canStop && !event.repeat) { void stop(); return 'handled' }
            if ((event.key === 'ArrowUp' || event.key === 'ArrowDown') && recall(event.key)) return 'handled'
          }}
          handlePaste={(_view, event) => {
            const files = event.clipboardData?.files
            if (disabled || !onAttachFiles || !files?.length) return false
            onAttachFiles(files)
            return !event.clipboardData?.getData('text/plain')
          }} />
        {menuKey && <div className="cx-agent-composer-popup" data-menu={slashOpen ? 'slash' : 'mention'}
          onMouseDown={event => event.preventDefault()}>
          <div ref={list} id={listId} className="cx-agent-composer-options" role="listbox" aria-label={slashOpen ? translate('Commands', '快捷指令') : translate('Choose mention', '选择提及')}>
            {(slashOpen ? slashMatches : mentionMatches).map((item, index) => {
              const command = 'name' in item ? item : null
              const mention = 'label' in item ? item : null
              return <div id={`${listId}-${index}`} key={item.id} className="cx-agent-composer-option" role="option"
                aria-selected={activeIndex === index} title={command?.description || mention?.detail}
                onPointerMove={() => setSelection({ key: menuKey, index })}
                onClick={() => { if (command) chooseSlash(command); else if (mention) chooseMention(mention) }}>
                <SteadyIcon name={command ? 'squareTerminal' : 'atSign'} size={15} />
                <span className="cx-agent-option-name">{command ? commandName(command) : mention?.label}</span>
                {mention?.detail && <span className="cx-agent-option-detail">{mention.detail}</span>}
                {mention?.kind && <span className="cx-agent-option-kind">{mention.kind}</span>}
              </div>
            })}
          </div>
          {mentionOpen && !optionCount && <p className="cx-agent-mention-empty" role="status">{translate('No matching mentions', '没有匹配的提及')}</p>}
          {activeSlash && <div className="cx-agent-command-preview">
            <strong>{commandName(activeSlash)}</strong>
            {activeSlash.description && <p>{activeSlash.description}</p>}
            {activeSlash.hint && <kbd>{activeSlash.hint}</kbd>}
          </div>}
        </div>}
      </div>
      <div className="cx-agent-composer-tools" data-afk-tools={Boolean(agentPicker || modelPicker && modelMenuVariant === 'afk') || undefined}>
        <div className="cx-agent-composer-leading">
          {menuGroups.some(group => group.items.length) && <fieldset disabled={disabled} className="cx-agent-composer-picker">
            {onAttachFiles && <input ref={fileInput} type="file" multiple hidden onChange={event => {
              if (event.currentTarget.files?.length) onAttachFiles(event.currentTarget.files)
              event.currentTarget.value = ''
            }} />}
            <SteadyComposerAddMenu anchorRef={card} groups={menuGroups} onAction={id => {
              if (disabled) return
              if (id === fileActionId) fileInput.current?.click()
              else onAddMenuAction?.(id)
            }} />
          </fieldset>}
          {agentPicker && <AgentProviderPicker {...agentPicker} disabled={disabled || agentPicker.disabled} />}
          {leadingTools}
          {modelPickerPlacement === 'leading' && modelPicker}
        </div>
        <div className="cx-agent-composer-trailing">{trailingTools}{modelPickerPlacement !== 'leading' && modelPicker}</div>
        <div className="cx-agent-composer-actions">
          {running && <SteadySendButton state={actionState('stop', !canStop, stopping || stopRequested)} onStop={() => { void stop() }} />}
          {running && allowQueueWhileRunning && hasInput && <SteadySendButton state={actionState('queue', !canSubmit, submitting)}
            onAction={() => { void submit() }} icon={<SteadyIcon name="listPlus" size={16} />} />}
          {!running && <SteadySendButton disabled={!canSubmit} onSend={() => { void submit() }} />}
        </div>
      </div>
      {disabled && disabledReason && <p className="cx-agent-composer-disabled" id={reasonId}>{disabledReason}</p>}
    </div>
    {(metaLeft != null || metaRight != null) && <div className="cx-agent-composer-meta">
      <div>{metaLeft}</div>
      <div>{metaRight}</div>
    </div>}
  </div>
}
