import { useSteadyText } from '../../tokens/locale'
import { useRef, useState, type ReactNode } from 'react'
import { AgentIcon as SteadyIcon } from './agent-icon'
import { SteadyButton, SteadyIconButton } from '../../primitives/button'
import { SourceDialog as SteadyDialog } from '../../primitives/dialog'
import { SteadyAlert } from '../../primitives/feedback'
import { SteadyOptionMenu } from '../../primitives/forms'
import { MenuCheckboxItem, MenuContent, MenuFlyout, MenuItem, MenuRoot, MenuSeparator, MenuTrigger } from '../../primitives/menu-primitives'
import type { MenuAction } from '../../primitives/overlays'
import { SteadyAgentComposer } from './composer'
import { AgentEmptySuggestions, SteadyAgentMessageList } from './message-list'
import type { SteadyAgentChatProps } from './types'
import './agent-chat.css'

function hasContent(slot: ReactNode) {
  return slot != null && typeof slot !== 'boolean' && slot !== ''
}

function HeaderMenuItems({ items, onAction }: { items: readonly MenuAction[]; onAction?: (id: string) => void }) {
  return items.map(({ id, label, children, checked, danger, shortcut, ...item }) => {
    if (children) return <MenuFlyout key={id} label={label} icon={item.icon} disabled={item.disabled}>
      <HeaderMenuItems items={children} onAction={onAction} />
    </MenuFlyout>
    if (checked !== undefined) return <MenuCheckboxItem key={id} {...item}
      checked={checked === 'mixed' ? 'indeterminate' : checked} onSelect={() => onAction?.(id)}>{label}</MenuCheckboxItem>
    return <MenuItem key={id} icon={item.icon} disabled={item.disabled} href={item.href}
      danger={danger} shortcut={shortcut} onSelect={() => onAction?.(id)}>{label}</MenuItem>
  })
}

export function SteadyAgentChat({
  messages, value, onChange, onSubmit, onStop, running, stopping, loading, error, onRetryLoad,
  density = 'full', surface = density === 'full' ? 'canvas' : 'flat',
  headerStyle = density === 'full' ? 'minimal' : 'default',
  className, ariaLabel, title, icon, statusBadge, headerActions, headerMenuActions = [], onHeaderMenuAction,
  sessions, activeSessionId, onSelectSession, onCreateSession, onDeleteSession, sessionBusy,
  pinnedBanner, footerNotice, scrollKey, hasOlder, loadingOlder, olderError, onLoadOlder,
  emptyLayout = density === 'full' ? 'centered-composer' : 'bottom-composer',
  emptyContextLine, emptyTitle, emptyDescription, emptyIcon, suggestions, onSelectSuggestion,
  showMessageNav,
  messageNavPresentation = density === 'full' ? 'turn-rail' : 'floating',
  messageNavMinEntries, userDisplayName, assistantDisplayName, showFeedback,
  collapseActivityOnComplete, onCopy, onEdit, onRetry, onFork, onFeedback, onInspectFile, onOpenPath,
  renderMessageExtras, composer,
}: SteadyAgentChatProps) {
  const translate = useSteadyText()
  const [pendingDeleteId, setPendingDeleteId] = useState<string>()
  const deleteButton = useRef<HTMLButtonElement>(null)
  const openingDeleteDialog = useRef(false)
  const cancelDeleteButton = useRef<HTMLButtonElement>(null)
  const chat = useRef<HTMLElement>(null)
  const activeSession = sessions?.find(session => session.id === activeSessionId)
  const activeSessionRunning = activeSession != null && (activeSession.running || running || stopping)
  const deleteDisabled = !activeSession || sessionBusy || activeSessionRunning
  const deleteTarget = sessions?.find(session => session.id === pendingDeleteId)
  const confirmDeleteDisabled = !deleteTarget || sessionBusy || deleteTarget.running ||
    (deleteTarget.id === activeSessionId && (running || stopping))
  const hasIcon = hasContent(icon)
  const hasHeaderActions = hasContent(statusBadge) || hasContent(headerActions)
  const deleteInMenu = headerStyle === 'minimal' && !!onDeleteSession
  const hasMenu = headerMenuActions.length > 0 || deleteInMenu
  const hasHeader = Boolean(title || hasIcon || sessions != null || hasHeaderActions || onCreateSession || onDeleteSession || hasMenu)
  const hasHistoryControl = !!(hasOlder || loadingOlder || olderError)
  const centered = emptyLayout === 'centered-composer' && !loading && !running && !messages.length && !hasHistoryControl

  return (
    <section
      ref={chat}
      tabIndex={-1}
      className={['cx-agent-chat', className].filter(Boolean).join(' ')}
      data-density={density}
      data-surface={surface}
      data-header-style={headerStyle}
      aria-label={ariaLabel ?? title ?? translate('Agent chat', 'Agent 对话')}
    >
      {hasHeader && (
        <header className="cx-agent-chat-header">
          {(title || hasIcon) && (
            <div className="cx-agent-chat-heading">
              {hasIcon && <span className="cx-agent-chat-icon" aria-hidden="true">{icon}</span>}
              {title && <h2 className="cx-agent-chat-title" title={title}>{title}</h2>}
            </div>
          )}
          {sessions != null && (
            <div className="cx-agent-chat-session">
              {activeSessionRunning && <span className="cx-agent-chat-session-pulse" aria-hidden="true" />}
              <SteadyOptionMenu
                label={translate('Switch chat', "切换会话")}
                options={sessions.map(session => ({
                  value: session.id,
                  label: (session.running || (session.id === activeSessionId && activeSessionRunning))
                    ? translate("{title} (running)", "{title}（运行中）", { title: session.title })
                    : session.title,
                }))}
                value={activeSession?.id ?? ''}
                disabled={sessionBusy || !onSelectSession || sessions.length === 0}
                onChange={id => onSelectSession?.(id)}
              />
            </div>
          )}
          {(onCreateSession || (onDeleteSession && !deleteInMenu)) && (
            <div className="cx-agent-chat-session-controls">
              {onCreateSession && (
                <SteadyIconButton label={translate('New chat', "新建会话")} title={translate('New chat', "新建会话")} size="toolbar" uniform
                  icon={<SteadyIcon name="plus" size={16} />} disabled={sessionBusy} onClick={onCreateSession} />
              )}
              {onDeleteSession && !deleteInMenu && (
                <SteadyIconButton ref={deleteButton} label={translate('Delete current chat', "删除当前会话")}
                  title={activeSessionRunning ? translate('Cannot delete a running chat', '运行中的会话无法删除') : translate('Delete current chat', '删除当前会话')} size="toolbar" uniform
                  icon={<SteadyIcon name="trash" size={16} />} disabled={deleteDisabled}
                  onClick={() => setPendingDeleteId(activeSession?.id)} />
              )}
            </div>
          )}
          {hasHeaderActions && (
            <div className="cx-agent-chat-header-actions">{statusBadge}{headerActions}</div>
          )}
          {hasMenu && (
            <div className="cx-agent-chat-menu">
              <MenuRoot>
                <MenuTrigger>
                  <SteadyIconButton ref={deleteInMenu ? deleteButton : undefined} label={translate('More chat actions', "更多会话操作")}
                    title={translate('More chat actions', "更多会话操作")} size="toolbar" uniform icon={<SteadyIcon name="moreHorizontal" size={16} />} />
                </MenuTrigger>
                <MenuContent aria-label={translate('More chat actions', "更多会话操作")} onCloseAutoFocus={event => {
                  if (openingDeleteDialog.current) {
                    openingDeleteDialog.current = false
                    event.preventDefault()
                  }
                }}>
                  <HeaderMenuItems items={headerMenuActions} onAction={onHeaderMenuAction} />
                  {deleteInMenu && headerMenuActions.length > 0 && <MenuSeparator />}
                  {deleteInMenu && <MenuItem danger disabled={deleteDisabled} icon={<SteadyIcon name="trash" size={16} />}
                    onSelect={() => {
                      openingDeleteDialog.current = true
                      setPendingDeleteId(activeSession?.id)
                    }}>
                    {activeSessionRunning ? translate('Cannot delete a running chat', '运行中的会话无法删除') : translate('Delete current chat', '删除当前会话')}
                  </MenuItem>}
                </MenuContent>
              </MenuRoot>
            </div>
          )}
        </header>
      )}
      {hasContent(pinnedBanner) && <div className="cx-agent-chat-pinned">{pinnedBanner}</div>}
      {error && (
        <div className="cx-agent-chat-error">
          <SteadyAlert
            tone="danger"
            fullWidth
            actionsInline
            actions={onRetryLoad && <SteadyButton size="toolbar" onClick={onRetryLoad} disabled={loading}>{translate('Retry', '重试')}</SteadyButton>}
          >
            {error}
          </SteadyAlert>
        </div>
      )}
      {!centered && <div className="cx-agent-chat-body">
        <SteadyAgentMessageList
          messages={messages}
          streaming={running}
          loading={loading}
          density={density}
          scrollKey={scrollKey ?? activeSessionId}
          hasOlder={hasOlder}
          loadingOlder={loadingOlder}
          olderError={olderError}
          onLoadOlder={onLoadOlder}
          emptyTitle={emptyTitle}
          emptyDescription={emptyDescription}
          emptyIcon={emptyIcon}
          suggestions={suggestions}
          onSelectSuggestion={onSelectSuggestion ?? onChange}
          showMessageNav={showMessageNav}
          messageNavPresentation={messageNavPresentation}
          messageNavMinEntries={messageNavMinEntries}
          userDisplayName={userDisplayName}
          assistantDisplayName={assistantDisplayName}
          showFeedback={showFeedback}
          collapseActivityOnComplete={collapseActivityOnComplete}
          onCopy={onCopy}
          onEdit={onEdit}
          onRetry={onRetry}
          onFork={onFork}
          onFeedback={onFeedback}
          onInspectFile={onInspectFile}
          onOpenPath={onOpenPath}
          renderMessageExtras={renderMessageExtras}
        />
      </div>}
      <div className="cx-agent-chat-composer-region" data-centered={centered || undefined}>
        <div className={centered ? 'cx-agent-chat-dock cx-agent-chat-empty-stage' : 'cx-agent-chat-dock'}
          data-fade={!centered && !loading && (messages.length > 0 || running) || undefined}>
          {centered && <div className="cx-agent-chat-empty-context" title={emptyDescription}>
            {emptyContextLine ?? <>{emptyIcon}<span>{emptyTitle ?? translate('Start a new chat', '开始新的对话')}</span></>}
          </div>}
          <SteadyAgentComposer
            key={activeSessionId}
            {...composer}
            value={value}
            onChange={onChange}
            onSubmit={onSubmit}
            onStop={onStop}
            running={running}
            stopping={stopping}
            density={density}
          />
          {centered && !!suggestions?.length && (
            <AgentEmptySuggestions suggestions={suggestions} onSelect={onSelectSuggestion ?? onChange} />
          )}
          {hasContent(footerNotice) && <div className="cx-agent-chat-footer">{footerNotice}</div>}
        </div>
      </div>
      {onDeleteSession && (
        <SteadyDialog
          open={pendingDeleteId != null}
          onOpenChange={open => { if (!open) setPendingDeleteId(undefined) }}
          size="sm"
          title={translate('Delete chat?', "删除会话？")}
          contentProps={{
            onOpenAutoFocus(event) {
              event.preventDefault()
              cancelDeleteButton.current?.focus()
            },
            onCloseAutoFocus(event) {
              event.preventDefault()
              const target = deleteButton.current?.disabled === false ? deleteButton.current : chat.current
              target?.focus({ preventScroll: true })
            },
          }}
          actions={<>
            <SteadyButton ref={cancelDeleteButton} onClick={() => setPendingDeleteId(undefined)}>{translate('Cancel', '取消')}</SteadyButton>
            <SteadyButton
              tone="danger"
              disabled={confirmDeleteDisabled}
              onClick={() => {
                if (!deleteTarget || confirmDeleteDisabled) return
                setPendingDeleteId(undefined)
                onDeleteSession(deleteTarget.id)
              }}
            >
              {translate('Delete chat', '删除会话')}
            </SteadyButton>
          </>}
        >
          {deleteTarget ? translate("“{title}” and its messages will be deleted.", "会话「{title}」及其消息将被删除。", { title: deleteTarget.title }) : translate('This chat no longer exists.', '此会话已不存在。')}
        </SteadyDialog>
      )}
    </section>
  )
}
