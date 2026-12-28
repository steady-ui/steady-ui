/** Keyboard submission policies for the Studio task composer and textareas. */
export type ComposerSubmitKey = 'enter' | 'cmdIfMultiline' | 'cmdAlways'
export type ComposerPlatform = 'mac' | 'windows' | 'linux'
export type ComposerSubmission = { gesture: 'primary' | 'alternate' }
export type ComposerMode = 'default' | 'plan'
export type ComposerEscapeAction =
  | 'stop-dictation' | 'stop-realtime-session' | 'close-template-picker'
  | 'close-reply-chain' | 'stop-turn' | 'confirm-stop-turn'
  | 'cancel-pending-worktree' | 'focus-composer'

export type ComposerEscapeState = {
  isComposing?: boolean
  isDictating?: boolean
  realtimeSessionPhase?: string | null
  followUpType?: 'local' | 'cloud' | null
  isResponseInProgress?: boolean
  canStopFromEscape?: boolean
  canCancelPendingWorktree?: boolean
  hasFocusedComposer?: boolean
  hasActiveMentionMenu?: boolean
  hasActiveTemplatePicker?: boolean
  hasActiveReplyChain?: boolean
  isTerminalTarget?: boolean
  hasActiveApprovalSurface?: boolean
  isStopTurnConfirmationVisible?: boolean
}

type KeyEvent = {
  key: string; metaKey?: boolean; ctrlKey?: boolean; altKey?: boolean; shiftKey?: boolean
  isComposing?: boolean; keyCode?: number; repeat?: boolean; defaultPrevented?: boolean
}

export function isComposerImeEvent(event: { isComposing?: boolean; keyCode?: number }, compositionActive = false) {
  return compositionActive || event.isComposing === true || event.keyCode === 229
}

export function resolveComposerEscapeAction(state: ComposerEscapeState): ComposerEscapeAction | null {
  if (state.isComposing) return null
  if (state.isDictating) return 'stop-dictation'
  if (state.realtimeSessionPhase === 'starting' || state.realtimeSessionPhase === 'active') return 'stop-realtime-session'
  if (state.hasActiveTemplatePicker) return 'close-template-picker'
  if (state.isTerminalTarget || state.hasActiveApprovalSurface) return null
  if (state.hasActiveReplyChain && !state.hasActiveMentionMenu) return 'close-reply-chain'
  if ((state.followUpType === 'local' || state.followUpType === 'cloud') && state.isResponseInProgress &&
      state.canStopFromEscape && !state.hasActiveMentionMenu) {
    return state.isStopTurnConfirmationVisible ? 'stop-turn' : 'confirm-stop-turn'
  }
  if (state.canCancelPendingWorktree && !state.hasActiveMentionMenu) return 'cancel-pending-worktree'
  return state.hasFocusedComposer ? null : 'focus-composer'
}

export function isComposerEscapeBoundary(target: EventTarget | null) {
  return target instanceof Element && target.closest(
    '[data-codex-find-input],[data-codex-composer-request-navigation],[data-tooltip-keyboard-navigation],' +
    '[data-browser-sidebar-address-input],[data-codex-escape-boundary]',
  ) !== null
}

/** The host may supply a platform explicitly; an unidentified/SSR host has no inferred Mod key. */
export function detectComposerPlatform(): ComposerPlatform | null {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return null
  const identity = `${navigator.platform} ${navigator.userAgent}`
  if (/Mac|iPhone|iPad|iPod/i.test(identity)) return 'mac'
  if (/Win/i.test(identity)) return 'windows'
  if (/Linux|Android|X11/i.test(identity)) return 'linux'
  return null
}

/** Resolve platform-specific CmdOrCtrl submission gestures while ignoring IME composition. */
export function resolveComposerSubmission(event: KeyEvent, policy: ComposerSubmitKey, value: string,
  platform: ComposerPlatform | null = detectComposerPlatform()): ComposerSubmission | null {
  if (event.defaultPrevented || event.repeat || isComposerImeEvent(event) || event.key !== 'Enter' || event.altKey) return null
  const hasModifier = !!(event.metaKey || event.ctrlKey)
  const modified = platform === 'mac' ? !!event.metaKey && !event.ctrlKey
    : platform === 'windows' || platform === 'linux' ? !!event.ctrlKey && !event.metaKey : false
  if (hasModifier && !modified) return null
  if (event.shiftKey) return modified && policy !== 'enter' ? { gesture: 'alternate' } : null
  if (modified) return { gesture: policy === 'enter' ? 'alternate' : 'primary' }
  return policy === 'enter' || (policy === 'cmdIfMultiline' && !value.includes('\n')) ? { gesture: 'primary' } : null
}
