import { useSteadyText } from '../tokens/locale'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { SteadyButton } from './forms'
import { SourceDialogDescription, SourceDialogSurface, SourceDialogTitle } from './dialog'
import { SteadyDialogHeader } from './dialog-header'
import { SteadyDialogBody, SteadyDialogFooter, SteadyDialogSection } from './dialog-layout'
import assets from '../generated/dialog-assets.generated.json'

export type SteadyDeleteThread = { threadId: string; hostId?: string }
export type SteadyDeleteNotice = {
  tone: 'danger' | 'info'
  message: string
  count: number
  errors?: readonly { thread: SteadyDeleteThread; error: unknown }[]
}
type CommonProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Kept for existing callers; the source confirmation does not insert the chat name. */ title?: string
  returnFocusTo?: HTMLElement | null
  onDeleted?: () => void
  onNotice?: (notice: SteadyDeleteNotice) => void
  /** Ask the host to restore its active composer, matching jEN2.RL. Return true when handled. */ restoreActiveComposer?: () => boolean
}
export type SteadyDeleteDialogProps = CommonProps &
  (
    | {
        threads: readonly SteadyDeleteThread[]
        deleteConversation: (thread: SteadyDeleteThread) => void | Promise<void>
        onConfirm?: never
      }
    | { threads?: undefined; deleteConversation?: never; onConfirm: () => void | Promise<void> }
  )
type DialogMessage = 'cancel' | 'confirm' | 'description' | 'error' | 'success' | 'title'
function dialogMessage(name: DialogMessage, english: boolean, count = 1, bulk = count !== 1) {
  if (english) {
    const chats = count === 1 ? '1 chat' : count + ' chats'
    return {
      title: bulk ? 'Delete ' + chats + '?' : 'Delete chat?',
      cancel: 'Cancel',
      confirm: 'Delete',
      description: 'Permanently delete ' + (bulk ? 'the selected chats' : 'this chat') +
        ', including subagent chats and related side chats? This cannot be undone.',
      error: 'Could not delete ' + (bulk ? chats : 'the chat') + '. Try again.',
      success: bulk ? chats + ' deleted' : 'Chat deleted',
    }[name]
  }
  const text =
    (assets.messages as Record<string, string>)[
      `sidebarElectron.${bulk ? 'deleteThreadsDialog' : 'deleteThreadDialog'}.${name}`
    ] ?? (assets.messages as Record<string, string>)[`sidebarElectron.deleteThreadDialog.${name}`]
  return text.replace(
    /\{count, plural, one \{([^}]*)\} other \{([^}]*)\}\}/g,
    (_, one: string, other: string) => (count === 1 ? one : other).replaceAll('#', String(count)),
  )
}
function errorText(error: unknown) {
  if (error instanceof Error) return error.message
  if (typeof error === 'string') return error
  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof error.message === 'string' &&
    error.message.length
  )
    return error.message
  try {
    return JSON.stringify(error)
  } catch {
    return String(error)
  }
}

/** Nyht.DeleteThreadDialog. RPC, toast delivery and active-composer focus are host adapters. */
function DeleteSession(props: SteadyDeleteDialogProps) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const message = (name: DialogMessage, count = 1) => dialogMessage(name, isEnglish, count)
  const legacyThread = useRef([{ threadId: 'legacy-confirmation' }]).current
  const originalThreads = props.threads ?? legacyThread
  // Equivalent host renders and reorderings must preserve a partially failed batch.
  const selectionKey = props.threads && JSON.stringify(props.threads.map(
    ({ hostId, threadId }) => JSON.stringify([hostId, threadId]),
  ).sort())
  const selection = useMemo(() => Symbol(), [selectionKey])
  const liveSelection = useRef<symbol | null>(selection)
  const completedSelection = useRef<symbol | null>(null)
  useLayoutEffect(() => {
    liveSelection.current = selection
    return () => { liveSelection.current = null }
  }, [selection])
  const [retry, setRetry] = useState<{ selection: symbol; threads: readonly SteadyDeleteThread[] }>()
  const [inFlight, setInFlight] = useState<readonly SteadyDeleteThread[] | null>(null)
  const remaining = inFlight ?? (retry?.selection === selection ? retry.threads : originalThreads)
  const pending = inFlight !== null
  const pendingRef = useRef(false),
    confirm = useRef<HTMLButtonElement | null>(null)
  const focus = useRef<{
    target: HTMLElement | null
    list: HTMLElement | null
    sidebar: HTMLElement | null
  } | null>(null)
  if (focus.current === null) {
    const target =
      props.returnFocusTo === undefined
        ? typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null
        : props.returnFocusTo
    focus.current = {
      target,
      list: target?.closest<HTMLElement>('[role="list"]') ?? null,
      sidebar: target?.closest<HTMLElement>('nav') ?? null,
    }
  }
  async function submit() {
    if (pendingRef.current || completedSelection.current === selection || !remaining.length) return
    pendingRef.current = true
    setInFlight(remaining)
    const failures: { thread: SteadyDeleteThread; error: unknown }[] = []
    for (const thread of remaining)
      try {
        if (props.threads) await props.deleteConversation(thread)
        else await props.onConfirm()
      } catch (error) {
        if (
          originalThreads.length === 1 ||
          errorText(error) !== `thread not found: ${thread.threadId}`
        )
          failures.push({ thread, error })
      }
    if (failures.length) {
      setRetry({ selection, threads: failures.map(({ thread }) => thread) })
      pendingRef.current = false
      setInFlight(null)
      // The source chooses singular/bulk wording from the original selection.
      const errorMessage = dialogMessage('error', isEnglish, failures.length, originalThreads.length > 1)
      props.onNotice?.({
        tone: 'danger',
        message: errorMessage,
        count: failures.length,
        errors: failures,
      })
      return
    }
    // The host may change selection or reopen the dialog while the adapter awaits.
    if (liveSelection.current === selection) {
      completedSelection.current = selection
      props.onOpenChange(false)
    }
    setInFlight(null)
    setRetry(undefined)
    pendingRef.current = false
    props.onDeleted?.()
    props.onNotice?.({
      tone: 'info',
      message: message('success', originalThreads.length),
      count: originalThreads.length,
    })
  }
  return (
    <SourceDialogSurface
      variant="compact"
      open
      closeLabel={translate('Close dialog', "关闭对话框")}
      onOpenChange={(next) => {
        if (!next && !pendingRef.current) props.onOpenChange(false)
      }}
      restoreFocus={false}
      described
      contentProps={{
        onOpenAutoFocus: (event) => {
          event.preventDefault()
          confirm.current?.focus()
        },
        onCloseAutoFocus: (event) => {
          event.preventDefault()
          const { target, list, sidebar } = focus.current!
          if (
            !pendingRef.current && completedSelection.current !== selection &&
            target instanceof HTMLElement &&
            target !== document.body &&
            target.isConnected
          ) {
            target.focus()
            if (document.activeElement === target) return
          }
          if (props.restoreActiveComposer?.()) return
          const fallback = list?.isConnected ? list : sidebar?.querySelector('button')
          fallback?.focus()
        },
      }}
    >
      <SteadyDialogBody
        as="form"
        className="select-none"
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
      >
        <SteadyDialogSection>
          <SteadyDialogHeader
            title={<SourceDialogTitle>{message('title', remaining.length)}</SourceDialogTitle>}
            subtitle={
              <SourceDialogDescription>
                {message('description', remaining.length)}
              </SourceDialogDescription>
            }
          />
        </SteadyDialogSection>
        <SteadyDialogSection>
          <SteadyDialogFooter>
            <SteadyButton
              color="outline"
              disabled={pending}
              onClick={() => props.onOpenChange(false)}
            >
              {message('cancel')}
            </SteadyButton>
            <SteadyButton ref={confirm} color="danger" loading={pending} disabled={!remaining.length} type="submit">
              {message('confirm')}
            </SteadyButton>
          </SteadyDialogFooter>
        </SteadyDialogSection>
      </SteadyDialogBody>
    </SourceDialogSurface>
  )
}
export function SteadyDeleteDialog(props: SteadyDeleteDialogProps) {
  return props.open ? <DeleteSession {...props} /> : null
}
