import type { ReactNode } from 'react'
import type { ComposerModel, SteadyEffortControl } from '../model-picker'
import type { ComposerAddGroup } from '../composer-add-menu'
import type { ComposerSubmitKey } from '../../tokens/keyboard'
import type { MenuAction } from '../../primitives/overlays'
import type { SteadyAttachmentBarProps } from '../../primitives/controls'

export type AgentChatRole = 'user' | 'assistant' | 'system'
export type AgentChatDensity = 'full' | 'compact'
export type AgentActivityStatus = 'pending' | 'running' | 'completed' | 'failed' | 'stopped'
export type AgentToolKind =
  | 'command'
  | 'read'
  | 'edit'
  | 'search'
  | 'web'
  | 'subagent'
  | 'todo'
  | 'clarify'
  | 'tool'

export interface AgentDiffStats {
  added: number
  deleted: number
  countsKnown?: boolean
}

export interface AgentFileChange {
  path: string
  added: number
  deleted: number
  countsKnown?: boolean
  diff?: string
}

export interface AgentSubTool {
  id?: string
  name: string
  label?: string
  kind?: AgentToolKind
  preview?: string
  args?: Record<string, string>
  result?: string
  status?: AgentActivityStatus
  durationMs?: number
  exitCode?: number | null
}

export interface AgentThinkingBlock {
  id?: string
  type: 'thinking'
  text: string
  timestamp?: number
  durationMs?: number
  status?: AgentActivityStatus
}

export interface AgentWebSearchSource {
  id?: string
  title: string
  url: string
  note?: string
  domain?: string
}

export interface AgentWebSearchEntry {
  id: string
  type: 'query' | 'page' | 'sources'
  label: string
  sources?: readonly AgentWebSearchSource[]
}

export interface AgentToolBlock {
  id?: string
  type: 'tool'
  name: string
  label?: string
  kind?: AgentToolKind
  preview?: string
  args?: Record<string, string>
  command?: string
  result?: string
  diff?: string
  path?: string
  language?: string
  exitCode?: number | null
  status?: AgentActivityStatus
  durationMs?: number
  tokenCount?: number
  diffStats?: AgentDiffStats
  sources?: readonly AgentWebSearchSource[]
  searchEntries?: readonly AgentWebSearchEntry[]
  subTools?: readonly AgentSubTool[]
  timestamp?: number
}

export interface AgentTextBlock {
  id?: string
  type: 'text'
  text: string
  timestamp?: number
}

export interface AgentErrorBlock {
  id?: string
  type: 'error'
  title?: string
  message: string
  timestamp?: number
}

export type AgentActivityBlock =
  | AgentThinkingBlock
  | AgentToolBlock
  | AgentTextBlock
  | AgentErrorBlock

export interface AgentResourceChip {
  id: string
  label: string
  kind?: string
  detail?: string
  href?: string
}

export interface AgentMessageAction {
  id: string
  label: string
  icon?: ReactNode
  tone?: 'ghost' | 'outline' | 'solid' | 'danger-soft'
  disabled?: boolean
  title?: string
  onClick: () => void
}

export interface AgentChatMessage {
  id: string
  role: AgentChatRole
  content: string
  createdAt?: string | number
  senderName?: string
  senderKind?: 'human' | 'agent' | 'system'
  engineLabel?: string
  modelLabel?: string
  badge?: string
  status?: AgentActivityStatus
  startedAt?: number
  durationMs?: number
  blocks?: readonly AgentActivityBlock[]
  fileChanges?: readonly AgentFileChange[]
  resources?: readonly AgentResourceChip[]
  attachments?: readonly string[]
  error?: string | null
  editable?: boolean
  actions?: readonly AgentMessageAction[]
  meta?: Record<string, unknown>
}

export interface AgentTodoItem {
  id: string
  content: string
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled'
}

export interface AgentQueuedPrompt {
  id: string
  text: string
  sourceLabel?: string
  resources?: readonly AgentResourceChip[]
  createdAt?: string | number
}

export interface AgentMentionOption {
  id: string
  label: string
  kind?: string
  detail?: string
  insertText?: string
  data?: Record<string, unknown>
}

export interface AgentSlashCommand {
  id: string
  name: string
  description?: string
  hint?: string
  insertText?: string
  immediate?: boolean
}

export interface AgentSessionOption {
  id: string
  title: string
  subtitle?: string
  running?: boolean
  messageCount?: number
  updatedAt?: string | number
}

export interface AgentEmptySuggestion {
  id?: string
  label: string
  prompt: string
  description?: string
}

export interface AgentComposerSubmission {
  text: string
  mentions?: readonly AgentMentionOption[]
  slashCommand?: AgentSlashCommand | null
}

export interface SteadyAgentToolCardProps {
  tool: AgentToolBlock
  running?: boolean
  continuing?: boolean
  defaultOpen?: boolean
  onOpenPath?: (path: string) => void
}

export interface SteadyAgentTurnChangeSummaryProps {
  changes: readonly AgentFileChange[]
  defaultExpanded?: boolean
  onInspectFile?: (change: AgentFileChange) => void
}

export interface SteadyAgentActivityTimelineProps {
  blocks: readonly AgentActivityBlock[]
  streaming?: boolean
  failed?: boolean
  startedAt?: number
  durationMs?: number | null
  defaultExpanded?: boolean
  collapseOnComplete?: boolean
  showTurnSummary?: boolean
  fileChanges?: readonly AgentFileChange[]
  onInspectFile?: (change: AgentFileChange) => void
  onOpenPath?: (path: string) => void
}

export interface SteadyAgentMessageRowProps {
  message: AgentChatMessage
  index: number
  isLatest?: boolean
  streaming?: boolean
  density?: AgentChatDensity
  userDisplayName?: string
  assistantDisplayName?: string
  showFeedback?: boolean
  collapseActivityOnComplete?: boolean
  onCopy?: (message: AgentChatMessage) => void | Promise<void>
  onEdit?: (message: AgentChatMessage, nextText: string) => void | Promise<void>
  onRetry?: (message: AgentChatMessage) => void | Promise<void>
  onFork?: (message: AgentChatMessage) => void | Promise<void>
  onFeedback?: (message: AgentChatMessage, value: 'like' | 'dislike' | null) => void
  onInspectFile?: (change: AgentFileChange, message: AgentChatMessage) => void
  onOpenPath?: (path: string) => void
  renderMessageExtras?: (message: AgentChatMessage) => ReactNode
}

export interface SteadyAgentMessageNavProps {
  messages: readonly AgentChatMessage[]
  onNavigate: (index: number) => void
  minEntries?: number
  presentation?: 'turn-rail' | 'floating'
  scrollContainerRef?: React.RefObject<HTMLDivElement | null>
}

export interface SteadyAgentMessageListProps {
  messages: readonly AgentChatMessage[]
  streaming?: boolean
  loading?: boolean
  density?: AgentChatDensity
  scrollKey?: string
  hasOlder?: boolean
  loadingOlder?: boolean
  olderError?: string | null
  onLoadOlder?: () => void | Promise<void>
  emptyTitle?: string
  emptyDescription?: string
  emptyIcon?: ReactNode
  suggestions?: readonly AgentEmptySuggestion[]
  onSelectSuggestion?: (prompt: string) => void
  showMessageNav?: boolean
  messageNavPresentation?: 'turn-rail' | 'floating'
  messageNavMinEntries?: number
  userDisplayName?: string
  assistantDisplayName?: string
  showFeedback?: boolean
  collapseActivityOnComplete?: boolean
  onCopy?: (message: AgentChatMessage) => void | Promise<void>
  onEdit?: (message: AgentChatMessage, nextText: string) => void | Promise<void>
  onRetry?: (message: AgentChatMessage) => void | Promise<void>
  onFork?: (message: AgentChatMessage) => void | Promise<void>
  onFeedback?: (message: AgentChatMessage, value: 'like' | 'dislike' | null) => void
  onInspectFile?: (change: AgentFileChange, message: AgentChatMessage) => void
  onOpenPath?: (path: string) => void
  renderMessageExtras?: (message: AgentChatMessage) => ReactNode
}

export interface SteadyAgentTodoFloatProps {
  todos: readonly AgentTodoItem[]
  title?: string
}

export interface SteadyAgentQueuedPromptsProps {
  prompts: readonly AgentQueuedPrompt[]
  canSteer?: boolean
  canInsert?: boolean
  disabled?: boolean
  onSendNow?: (id: string, index: number) => void | Promise<void>
  onRemove?: (id: string, index: number) => void | Promise<void>
  onEdit?: (id: string, nextText: string) => void | Promise<void>
  onReorder?: (nextPrompts: AgentQueuedPrompt[]) => void | Promise<void>
}

export interface AgentComposerProviderOption {
  id: string
  label: string
  icon?: ReactNode
  detail?: string
  badge?: string
  disabled?: boolean
}

export interface AgentComposerSpeedOption {
  id: string
  label: string
  description?: string
  fast?: boolean
}

export interface AgentComposerSpeedControl {
  value: string
  options: readonly AgentComposerSpeedOption[]
  onChange: (id: string) => void
}

export interface AgentComposerAgentPicker {
  value: string
  options: readonly AgentComposerProviderOption[]
  onChange: (id: string) => void
  label?: string
  disabled?: boolean
}

export interface SteadyAgentComposerProps {
  value: string
  onChange: (value: string) => void
  onSubmit: (submission: AgentComposerSubmission) => void | Promise<void>
  onStop?: () => void | Promise<void>
  running?: boolean
  stopping?: boolean
  disabled?: boolean
  disabledReason?: string
  allowQueueWhileRunning?: boolean
  placeholder?: string
  submitKey?: ComposerSubmitKey
  density?: AgentChatDensity
  draftKey?: string
  model?: string
  models?: readonly ComposerModel[]
  onModelChange?: (id: string) => void
  effort?: SteadyEffortControl
  agentPicker?: AgentComposerAgentPicker
  speed?: AgentComposerSpeedControl
  /** Defaults to the end of trailingTools, beside Send. */
  modelPickerPlacement?: 'trailing' | 'leading'
  /** Use the compact combined menu by default ('afk'), or opt into the reasoning slider ('slider'). */
  modelMenuVariant?: 'afk' | 'slider'
  addMenuGroups?: readonly ComposerAddGroup[]
  onAddMenuAction?: (id: string) => void
  onAttachFiles?: (files: FileList) => void
  attachments?: SteadyAttachmentBarProps['attachments']
  onRemoveAttachment?: SteadyAttachmentBarProps['onRemove']
  onRetry?: SteadyAttachmentBarProps['onRetry']
  contextChips?: readonly AgentResourceChip[]
  onRemoveContextChip?: (id: string) => void
  mentions?: readonly AgentMentionOption[]
  slashCommands?: readonly AgentSlashCommand[]
  onSlashCommand?: (command: AgentSlashCommand) => void
  todos?: readonly AgentTodoItem[]
  queuedPrompts?: readonly AgentQueuedPrompt[]
  canSteerQueued?: boolean
  canInsertQueued?: boolean
  onSendQueued?: (id: string, index: number) => void | Promise<void>
  onRemoveQueued?: (id: string, index: number) => void | Promise<void>
  onEditQueued?: (id: string, nextText: string) => void | Promise<void>
  onReorderQueued?: (nextPrompts: AgentQueuedPrompt[]) => void | Promise<void>
  leadingTools?: ReactNode
  trailingTools?: ReactNode
  dockBanner?: ReactNode
  metaLeft?: ReactNode
  metaRight?: ReactNode
  focusRevision?: number
}

export interface SteadyAgentChatProps {
  messages: readonly AgentChatMessage[]
  value: string
  onChange: (value: string) => void
  onSubmit: (submission: AgentComposerSubmission) => void | Promise<void>
  onStop?: () => void | Promise<void>
  running?: boolean
  stopping?: boolean
  loading?: boolean
  error?: string | null
  onRetryLoad?: () => void
  density?: AgentChatDensity
  /** Defaults to canvas in full density and flat in compact density. */
  surface?: 'canvas' | 'flat'
  /** Defaults to minimal in full density and default in compact density. */
  headerStyle?: 'minimal' | 'default'
  className?: string
  ariaLabel?: string
  title?: string
  icon?: ReactNode
  statusBadge?: ReactNode
  headerActions?: ReactNode
  headerMenuActions?: readonly MenuAction[]
  onHeaderMenuAction?: (id: string) => void
  sessions?: readonly AgentSessionOption[]
  activeSessionId?: string
  onSelectSession?: (id: string) => void
  onCreateSession?: () => void
  onDeleteSession?: (id: string) => void
  sessionBusy?: boolean
  pinnedBanner?: ReactNode
  footerNotice?: ReactNode
  scrollKey?: string
  hasOlder?: boolean
  loadingOlder?: boolean
  olderError?: string | null
  onLoadOlder?: () => void | Promise<void>
  /** Defaults to centered-composer in full density and bottom-composer in compact density. */
  emptyLayout?: 'centered-composer' | 'bottom-composer'
  emptyContextLine?: ReactNode
  emptyTitle?: string
  emptyDescription?: string
  emptyIcon?: ReactNode
  suggestions?: readonly AgentEmptySuggestion[]
  onSelectSuggestion?: (prompt: string) => void
  showMessageNav?: boolean
  messageNavPresentation?: 'turn-rail' | 'floating'
  messageNavMinEntries?: number
  userDisplayName?: string
  assistantDisplayName?: string
  showFeedback?: boolean
  collapseActivityOnComplete?: boolean
  onCopy?: (message: AgentChatMessage) => void | Promise<void>
  onEdit?: (message: AgentChatMessage, nextText: string) => void | Promise<void>
  onRetry?: (message: AgentChatMessage) => void | Promise<void>
  onFork?: (message: AgentChatMessage) => void | Promise<void>
  onFeedback?: (message: AgentChatMessage, value: 'like' | 'dislike' | null) => void
  onInspectFile?: (change: AgentFileChange, message: AgentChatMessage) => void
  onOpenPath?: (path: string) => void
  renderMessageExtras?: (message: AgentChatMessage) => ReactNode
  composer?: Omit<SteadyAgentComposerProps, 'value' | 'onChange' | 'onSubmit' | 'onStop' | 'running' | 'stopping' | 'density'>
}
