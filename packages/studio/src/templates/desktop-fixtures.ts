import type { ComposerModel } from '../blocks/model-picker'
import type { ComposerSubmitStateInput } from '../blocks/composer-submit-state'
import type { SteadyPreferences } from '../blocks/settings'
const reasoningLevels = [
  { id: 'low', label: '低' }, { id: 'medium', label: '中' }, { id: 'high', label: '高' },
  { id: 'xhigh', label: '极高' }, { id: 'max', label: '最大' }, { id: 'ultra', label: '超高' },
]
export const initialModel = 'gpt-6.1-sol'
export const initialEffort = 'xhigh'
// Preview data. Integrations supply the options available to their current session.
export const models: readonly ComposerModel[] = [
  { id: 'default', label: '默认', detail: '推荐模型集', efforts: reasoningLevels, defaultEffort: 'high' },
  { id: initialModel, label: 'GPT-6.1 Sol', efforts: reasoningLevels, defaultEffort: 'high' },
  { id: 'gpt-6-astra', label: 'GPT-6 Astra', efforts: reasoningLevels, defaultEffort: 'high' },
  { id: 'gpt-6-sol', label: 'GPT-6 Sol', efforts: reasoningLevels.slice(0, 5), defaultEffort: 'high' },
  { id: 'gpt-6-luna', label: 'GPT-6 Luna', efforts: reasoningLevels.slice(0, 3), defaultEffort: 'medium' },
  { id: 'gpt-5.6-sol', label: 'GPT-5.6 Sol', efforts: reasoningLevels.slice(0, 4), defaultEffort: 'high' },
  { id: 'gpt-6.1-terra', label: 'GPT-6.1 Terra', efforts: reasoningLevels.slice(0, 4), defaultEffort: 'high' },
  { id: 'gpt-5.6-terra', label: 'GPT-5.6 Terra', efforts: reasoningLevels.slice(0, 4), defaultEffort: 'medium' },
  { id: 'gpt-5.6-luna', label: 'GPT-5.6 Luna', efforts: reasoningLevels.slice(0, 3), defaultEffort: 'medium' },
  { id: 'gpt-5.5', label: 'GPT-5.5', efforts: reasoningLevels.slice(0, 4), defaultEffort: 'medium' },
]
const levels: Record<string, string> = { low: 'Low', medium: 'Medium', high: 'High', xhigh: 'Very high', max: 'Max', ultra: 'Ultra' }
export const englishModels: readonly ComposerModel[] = models.map(model => ({
  ...model,
  ...(model.id === 'default' ? { label: 'Default', detail: 'Recommended models' } : {}),
  efforts: model.efforts?.map(level => ({ ...level, label: levels[level.id] ?? level.label })),
}))

export const preferences: SteadyPreferences = { theme: 'system', language: '简体中文', alerts: true, sounds: false }
// Explicit demo host data. The settings component does not discover local applications.
export const settingsOpenTargets = [{ value: 'vscode', label: 'Visual Studio Code' }, { value: 'cursor', label: 'Cursor' }]

/** Explicit local demo state. A real consumer supplies these selectors from its own services. */
export function composerDemoSubmitState(value: string, hasAttachments: boolean, running: boolean, followUpAction: 'queue' | 'steer'): ComposerSubmitStateInput {
  const hasMessageContent = !!value.trim() || hasAttachments
  return {
    turn: { floatingSubmissionPending: false, hasFloatingStopTarget: false, serverInProgress: running, hasMessageContent, isAeon: false, transitionBlocksSubmit: false },
    host: { submissionPhase: null, stopWhenMessageHasContent: false, hasInterruptibleServerTurn: true, stopBlocked: false, globalSubmissionPending: false, startTurnPending: false,
      currentThreadId: 'local-demo', currentThreadHasVoiceSession: false, currentThreadBlocksVoice: false, canResumeAfterLastTurn: false },
    interactionsEnabled: true, submitDisabled: !hasMessageContent && !running, acceptsBlockedDraft: false, submitBlockReason: hasMessageContent ? null : 'empty-message',
    historyBlocksSubmit: false, followUpAction, dictation: null, realtime: null, voiceAvailable: false, remoteVoiceUnsupported: false,
    voiceStarting: false, resumePending: false, hasGoal: false, isStopping: false,
  }
}
