/** Pure submit-state and block-priority resolvers for the task composer.
 * Host selectors are explicit inputs: this module performs no service calls and infers no readiness from text/running.
 */
export type ComposerSubmitKind = 'send' | 'stop' | 'queue' | 'steer' | 'resume' | 'voice' | 'end-voice' | 'send-dictation'
export type ComposerSubmitLoading = boolean | 'starting-turn'
export type ComposerTurnInput = {
  floatingSubmissionPending: boolean
  hasFloatingStopTarget: boolean
  serverInProgress: boolean
  hasMessageContent: boolean
  isAeon: boolean
  transitionBlocksSubmit: boolean
}
export type ComposerSubmitHostInput = {
  /** CiLO.XL: current local submission phase. */
  submissionPhase: string | null
  /** Y5Sy.Nk: host policy requesting stop mode even with draft content. */
  stopWhenMessageHasContent: boolean
  /** Whether tl5a.SG has an interruptible server-turn target. */
  hasInterruptibleServerTurn: boolean
  /** CiLO.mX / TQ / Fq. */
  stopBlocked: boolean
  globalSubmissionPending: boolean
  startTurnPending: boolean
  currentThreadId: string | null
  currentThreadHasVoiceSession: boolean
  currentThreadBlocksVoice: boolean
  /** Resolved from the host's last turn/error and voice state. */
  canResumeAfterLastTurn: boolean
}
export type ComposerSubmitStateInput = {
  turn: ComposerTurnInput
  host: ComposerSubmitHostInput
  interactionsEnabled: boolean
  submitDisabled: boolean
  acceptsBlockedDraft: boolean
  submitBlockReason: string | null
  historyBlocksSubmit: boolean
  followUpAction: 'send' | 'queue' | 'steer'
  dictation: 'starting' | 'ready' | 'sending' | null
  realtime: string | null
  voiceAvailable: boolean
  remoteVoiceUnsupported: boolean
  voiceStarting: boolean
  resumePending: boolean
  hasGoal: boolean
  isStopping: boolean
}
export type ComposerSubmitState = {
  kind: ComposerSubmitKind | 'unknown'
  disabled: boolean | 'explain'
  loading: ComposerSubmitLoading
  canStartVoice: boolean
  auxiliaryVoice: boolean
  blockedReason: string | null
  phase?: string
  missingFields?: readonly string[]
}
export type ComposerTurnState = { mode: 'stop' | 'submit'; canStop: boolean; responseInProgress: boolean }
  | { mode: 'unknown'; canStop: false; responseInProgress: false; missingFields: readonly string[] }

type RecordValue = Record<string, unknown>
function record(value: unknown): RecordValue { return value !== null && typeof value === 'object' ? value as RecordValue : {} }
function requiredBooleans(value: unknown, fields: readonly string[], prefix = '') {
  const source = record(value)
  return fields.filter(field => typeof source[field] !== 'boolean').map(field => prefix + field)
}
function nullableString(value: unknown) { return value === null || typeof value === 'string' && value.trim().length > 0 }
const turnBooleans = ['floatingSubmissionPending', 'hasFloatingStopTarget', 'serverInProgress', 'hasMessageContent', 'isAeon', 'transitionBlocksSubmit'] as const
const hostBooleans = ['stopWhenMessageHasContent', 'hasInterruptibleServerTurn', 'stopBlocked', 'globalSubmissionPending', 'startTurnPending', 'currentThreadHasVoiceSession', 'currentThreadBlocksVoice', 'canResumeAfterLastTurn'] as const
const rootBooleans = ['interactionsEnabled', 'submitDisabled', 'acceptsBlockedDraft', 'historyBlocksSubmit', 'voiceAvailable', 'remoteVoiceUnsupported', 'voiceStarting', 'resumePending', 'hasGoal', 'isStopping'] as const

/** The host resolves selector inputs; incomplete turn inputs remain explicitly unavailable. */
export function resolveComposerTurnState(turn: ComposerTurnInput, host: ComposerSubmitHostInput): ComposerTurnState {
  const missingFields = [...requiredBooleans(turn, turnBooleans, 'turn.'),
    ...requiredBooleans(host, ['stopWhenMessageHasContent', 'hasInterruptibleServerTurn'], 'host.')]
  if (!nullableString(record(host).submissionPhase)) missingFields.push('host.submissionPhase')
  if (missingFields.length) return { mode: 'unknown', canStop: false, responseInProgress: false, missingFields }
  const responseInProgress = turn.serverInProgress || host.submissionPhase !== null
  if (turn.floatingSubmissionPending) return { mode: 'submit', canStop: false, responseInProgress }
  if (turn.hasFloatingStopTarget) return { mode: 'stop', canStop: true, responseInProgress }
  const phase = turn.isAeon ? null : host.submissionPhase
  return {
    mode: !turn.transitionBlocksSubmit && responseInProgress && (!turn.hasMessageContent || host.stopWhenMessageHasContent || phase === 'submitting') ? 'stop' : 'submit',
    canStop: phase === null || turn.serverInProgress && host.hasInterruptibleServerTurn,
    responseInProgress,
  }
}

/** Missing host state is explicitly unavailable; it never falls through to an enabled send button. */
export function resolveComposerSubmitState(input: ComposerSubmitStateInput): ComposerSubmitState {
  const source = record(input), turn = record(source.turn), host = record(source.host)
  const missingFields = [
    ...requiredBooleans(source, rootBooleans), ...requiredBooleans(turn, turnBooleans, 'turn.'),
    ...requiredBooleans(host, hostBooleans, 'host.'),
  ]
  for (const field of ['submissionPhase', 'currentThreadId']) if (!nullableString(host[field])) missingFields.push('host.' + field)
  for (const field of ['submitBlockReason', 'realtime']) if (!nullableString(source[field])) missingFields.push(field)
  if (!['send', 'queue', 'steer'].includes(String(source.followUpAction))) missingFields.push('followUpAction')
  if (source.dictation !== null && !['starting', 'ready', 'sending'].includes(String(source.dictation))) missingFields.push('dictation')
  if (missingFields.length) return { kind: 'unknown', disabled: true, loading: false, canStartVoice: false, auxiliaryVoice: false, blockedReason: null, missingFields }

  const { turn: t, host: h } = input
  const turnState = resolveComposerTurnState(t, h)
  if (turnState.mode === 'unknown') return { kind: 'unknown', disabled: true, loading: false, canStartVoice: false, auxiliaryVoice: false, blockedReason: null, missingFields: turnState.missingFields }
  const { mode, canStop, responseInProgress } = turnState
  const blocked = t.floatingSubmissionPending || h.globalSubmissionPending || t.transitionBlocksSubmit || input.historyBlocksSubmit
  const canOfferVoice = input.interactionsEnabled && !blocked && !input.submitDisabled && !t.hasMessageContent && (h.currentThreadId === null || !h.currentThreadBlocksVoice)
  const auxiliaryVoice = input.voiceAvailable && canOfferVoice && h.currentThreadId !== null && h.currentThreadHasVoiceSession
  const canStartVoice = canOfferVoice && !auxiliaryVoice && !responseInProgress
  const state = (kind: ComposerSubmitKind, disabled: boolean, loading: ComposerSubmitLoading): ComposerSubmitState => ({
    kind, disabled: !input.interactionsEnabled || disabled, loading,
    canStartVoice: canStartVoice && (kind === 'send' || kind === 'voice') && !loading && !input.remoteVoiceUnsupported,
    auxiliaryVoice, blockedReason: input.submitBlockReason,
  })
  if (input.dictation !== null) return state('send-dictation', input.dictation !== 'ready', input.dictation === 'sending')
  if (t.floatingSubmissionPending) return state('send', true, true)
  const submission = (disabled: boolean) => {
    const next = state(responseInProgress && !t.isAeon ? input.followUpAction : 'send', input.submitDisabled || h.startTurnPending || disabled,
      blocked || h.startTurnPending && 'starting-turn')
    return next.disabled || next.loading || input.submitBlockReason === null || input.acceptsBlockedDraft ? next : { ...next, disabled: 'explain' as const }
  }
  if (input.realtime !== null) return input.realtime === 'active' && t.hasMessageContent ? submission(false)
    : { kind: 'end-voice', phase: input.realtime, disabled: false, loading: false, canStartVoice: false, auxiliaryVoice, blockedReason: input.submitBlockReason }
  if (mode === 'stop' && !t.isAeon) {
    const disabled = h.stopBlocked || !canStop
    return state('stop', disabled, input.isStopping || disabled && 'starting-turn')
  }
  const resuming = input.resumePending && !t.hasMessageContent
  if (resuming || !responseInProgress && !input.hasGoal && !input.submitDisabled && input.submitBlockReason === 'empty-message' && h.canResumeAfterLastTurn) return state('resume', false, resuming)
  if (input.voiceAvailable && canStartVoice) return state('voice', input.remoteVoiceUnsupported, input.voiceStarting)
  return submission(mode === 'stop')
}

/** Host-resolved submit-block flags; workspace, permission, remote and upload selectors remain host responsibilities. */
export type ComposerSubmitBlockInput = {
  isThreadHandoffInProgress: boolean
  isActiveThreadGoalTurnLoading: boolean
  hasWindowsSandboxRequirementError: boolean
  windowsSandboxRequirement: 'setup' | 'update' | null
  isPermissionSelectionError: boolean
  disableSubmitForPendingPermissionsMode: boolean
  isLocalConfigLoading: boolean
  isMissingWorkspaceRoots: boolean
  isRestorableWorkingDirectory: boolean
  isMissingWorkingDirectory: boolean
  isWorkspaceStatusUnavailable: boolean
  disableSubmitForMissingLocalConfig: boolean
  remoteBlockReason: string | null
  disableSubmitForUnsupportedImageInputs: boolean
  disableSubmitForImageUploads: boolean
  disableSubmitForFileUploads: boolean
  hasUnavailablePastedTextAttachments: boolean
  hasMessageContent: boolean
}
export type ComposerSubmitBlockResolution = { status: 'resolved'; reason: string | null } | { status: 'unknown'; missingFields: readonly string[] }

export function resolveComposerSubmitBlockReason(input: ComposerSubmitBlockInput): ComposerSubmitBlockResolution {
  const source = record(input)
  const fields = ['isThreadHandoffInProgress', 'isActiveThreadGoalTurnLoading', 'hasWindowsSandboxRequirementError', 'isPermissionSelectionError',
    'disableSubmitForPendingPermissionsMode', 'isLocalConfigLoading', 'isMissingWorkspaceRoots', 'isRestorableWorkingDirectory', 'isMissingWorkingDirectory',
    'isWorkspaceStatusUnavailable', 'disableSubmitForMissingLocalConfig', 'disableSubmitForUnsupportedImageInputs', 'disableSubmitForImageUploads',
    'disableSubmitForFileUploads', 'hasUnavailablePastedTextAttachments', 'hasMessageContent']
  const missingFields = requiredBooleans(source, fields)
  if (!nullableString(source.remoteBlockReason)) missingFields.push('remoteBlockReason')
  if (source.windowsSandboxRequirement !== null && !['setup', 'update'].includes(String(source.windowsSandboxRequirement))) missingFields.push('windowsSandboxRequirement')
  if (missingFields.length) return { status: 'unknown', missingFields }
  const e = input
  const reason = e.isThreadHandoffInProgress ? 'thread-handoff' : e.isActiveThreadGoalTurnLoading ? 'thread-goal-continuation'
    : e.remoteBlockReason === 'remote-disconnected' || e.remoteBlockReason === 'remote-login-required' ? e.remoteBlockReason
      : e.hasWindowsSandboxRequirementError ? 'windows-sandbox-readiness-error'
        : e.windowsSandboxRequirement === 'setup' ? 'windows-sandbox-required' : e.windowsSandboxRequirement === 'update' ? 'windows-sandbox-update-required'
          : e.isPermissionSelectionError ? 'permission-mode-unavailable'
            : e.disableSubmitForPendingPermissionsMode ? e.isLocalConfigLoading ? 'loading-local-config' : 'permission-mode-unavailable'
              : e.isMissingWorkspaceRoots ? 'missing-workspace' : e.isRestorableWorkingDirectory ? 'restorable-working-directory'
                : e.isMissingWorkingDirectory ? 'missing-working-directory' : e.isWorkspaceStatusUnavailable ? 'workspace-status-unavailable'
                  : e.disableSubmitForMissingLocalConfig ? 'loading-local-config' : e.remoteBlockReason !== null ? e.remoteBlockReason
                    : e.disableSubmitForUnsupportedImageInputs ? 'unsupported-image-inputs' : e.disableSubmitForImageUploads ? 'image-uploads'
                      : e.disableSubmitForFileUploads ? 'file-uploads' : e.hasUnavailablePastedTextAttachments ? 'pasted-text-unavailable'
                        : e.hasMessageContent ? null : 'empty-message'
  return { status: 'resolved', reason }
}
