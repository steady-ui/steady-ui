import { useSteadyText } from '../tokens/locale'
import { useState, type ReactNode } from 'react'
import { ArrowRightLeft, GripVertical, Plus } from 'lucide-react'
import { SteadyIconButton } from '../primitives/button'
import { SteadyBadge, type SteadyTone } from '../primitives/feedback'
import { SteadyMenu } from '../primitives/overlays'
import './kanban-board.css'

export type SteadyKanbanLane = {
  id: string
  title: string
  tone?: SteadyTone
  /** Optional work-in-progress limit for visual warning when exceeded. */
  limit?: number
}

export type SteadyKanbanTicket = {
  id: string
  title: string
  laneId: string
  code?: string
  labels?: readonly string[]
  assignee?: string
  priority?: string
  meta?: ReactNode
}

export type SteadyKanbanBoardProps = {
  lanes: readonly SteadyKanbanLane[]
  tickets: readonly SteadyKanbanTicket[]
  onOpen?: (ticket: SteadyKanbanTicket) => void
  onMove?: (ticketId: string, toLaneId: string) => void
  onAdd?: (laneId: string) => void
  renderCard?: (ticket: SteadyKanbanTicket, lane: SteadyKanbanLane) => ReactNode
  label?: string
  emptyLaneText?: ReactNode
  className?: string
}

export function SteadyKanbanBoard(inputProps: SteadyKanbanBoardProps) {
  const translate = useSteadyText()
  const {
  lanes,
  tickets,
  onOpen,
  onMove,
  onAdd,
  renderCard,
  label = translate('Task board', '任务看板'),
  emptyLaneText = translate('No tasks', '暂无任务'),
  className = '',
} = inputProps
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [targetLaneId, setTargetLaneId] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')

  function moveTicket(ticket: SteadyKanbanTicket, toLane: SteadyKanbanLane) {
    if (ticket.laneId === toLane.id || !onMove) return
    onMove(ticket.id, toLane.id)
    setAnnouncement(translate("{title} moved to {title2}", "{title} 已移动到 {title2}", { title: ticket.title, title2: toLane.title }))
  }

  return (
    <div className={['cx-kanban', className].filter(Boolean).join(' ')} role="region" aria-label={label}>
      <div className="cx-kanban-lanes">
        {lanes.map(lane => {
          const visible = tickets.filter(ticket => ticket.laneId === lane.id)
          const overLimit = lane.limit !== undefined && visible.length > lane.limit
          return (
            <section
              key={lane.id}
              className="cx-kanban-lane"
              aria-label={lane.title}
              data-drop-target={targetLaneId === lane.id || undefined}
              onDragOver={event => {
                if (!onMove || !draggingId) return
                event.preventDefault()
                event.dataTransfer.dropEffect = 'move'
                if (targetLaneId !== lane.id) setTargetLaneId(lane.id)
              }}
              onDragLeave={event => {
                if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
                  setTargetLaneId(prev => (prev === lane.id ? null : prev))
                }
              }}
              onDrop={event => {
                if (!onMove) return
                event.preventDefault()
                const droppedId = draggingId ?? event.dataTransfer.getData('text/plain')
                const ticket = tickets.find(item => item.id === droppedId)
                if (ticket) moveTicket(ticket, lane)
                setDraggingId(null)
                setTargetLaneId(null)
              }}
            >
              <header className="cx-kanban-lane-header">
                <div className="cx-kanban-lane-title-wrap">
                  <SteadyBadge tone={lane.tone ?? 'neutral'}>{lane.title}</SteadyBadge>
                  <span className="cx-kanban-lane-count" data-over-limit={overLimit || undefined}>
                    {lane.limit !== undefined ? `${visible.length}/${lane.limit}` : visible.length}
                  </span>
                </div>
                {onAdd && (
                  <SteadyIconButton
                    label={translate("Add task to {title}", "在 {title} 新增任务", { title: lane.title })}
                    icon={<Plus size={14} />}
                    onClick={() => onAdd(lane.id)}
                  />
                )}
              </header>

              {visible.length === 0 ? (
                <p className="cx-kanban-lane-empty">{emptyLaneText}</p>
              ) : (
                <ul className="cx-kanban-list">
                  {visible.map(ticket => {
                    const moveItems = lanes
                      .filter(target => target.id !== lane.id)
                      .map(target => ({
                        id: target.id,
                        label: translate("Move to “{title}”", "移至「{title}」", { title: target.title }),
                      }))

                    return (
                      <li
                        key={ticket.id}
                        className="cx-kanban-card"
                        draggable={Boolean(onMove)}
                        data-dragging={draggingId === ticket.id || undefined}
                        onDragStart={event => {
                          if (!onMove) return
                          event.dataTransfer.effectAllowed = 'move'
                          event.dataTransfer.setData('text/plain', ticket.id)
                          setDraggingId(ticket.id)
                        }}
                        onDragEnd={() => {
                          setDraggingId(null)
                          setTargetLaneId(null)
                        }}
                      >
                        {renderCard ? (
                          renderCard(ticket, lane)
                        ) : (
                          <>
                            <button
                              type="button"
                              className="cx-kanban-card-trigger"
                              onClick={() => onOpen?.(ticket)}
                              disabled={!onOpen}
                            >
                              <span className="cx-kanban-card-top">
                                <span className="cx-kanban-card-code">
                                  {onMove && <GripVertical size={13} className="cx-kanban-grip" aria-hidden="true" />}
                                  <span>{ticket.code ?? ticket.id}</span>
                                </span>
                                {ticket.priority && (
                                  <span className="cx-kanban-card-priority">{ticket.priority}</span>
                                )}
                              </span>
                              <strong className="cx-kanban-card-title">{ticket.title}</strong>
                              {!!ticket.labels?.length && (
                                <span className="cx-kanban-card-labels">
                                  {ticket.labels.map(tag => (
                                    <SteadyBadge key={tag} tone="neutral" outline>{tag}</SteadyBadge>
                                  ))}
                                </span>
                              )}
                            </button>
                            {(ticket.assignee || ticket.meta != null || (onMove && moveItems.length > 0)) && (
                              <footer className="cx-kanban-card-footer">
                                <span className="cx-kanban-card-assignee">
                                  {ticket.assignee}
                                  {ticket.meta}
                                </span>
                                {onMove && moveItems.length > 0 && (
                                  <SteadyMenu
                                    label={translate('Move {ticket}', '移动 {ticket}', { ticket: ticket.code ?? ticket.id })}
                                    trigger={
                                      <SteadyIconButton
                                        label={translate('Move {ticket}', '移动 {ticket}', { ticket: ticket.code ?? ticket.id })}
                                        icon={<ArrowRightLeft size={13} />}
                                      />
                                    }
                                    groups={[{ title: translate('Move to column', '移动到列'), items: moveItems }]}
                                    onAction={toLaneId => {
                                      const target = lanes.find(item => item.id === toLaneId)
                                      if (target) moveTicket(ticket, target)
                                    }}
                                  />
                                )}
                              </footer>
                            )}
                          </>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          )
        })}
      </div>
      <span className="cx-visually-hidden" role="status" aria-live="polite">{announcement}</span>
    </div>
  )
}

export {
  SteadyKanbanBoard as KanbanBoard,
  type SteadyKanbanBoardProps as KanbanBoardProps,
  type SteadyKanbanLane as KanbanLane,
  type SteadyKanbanTicket as KanbanTicket,
}
