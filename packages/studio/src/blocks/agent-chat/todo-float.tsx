import { useSteadyText } from '../../tokens/locale'
import { useEffect, useId, useRef, useState } from 'react'
import { AgentIcon as SteadyIcon } from './agent-icon'
import type { AgentTodoItem, SteadyAgentTodoFloatProps } from './types'
import './composer.css'

const todoStates = {
  completed: { icon: 'check', label: '已完成' },
  in_progress: { icon: 'activity', label: '进行中' },
  pending: { icon: 'clock', label: '待处理' },
  cancelled: { icon: 'x', label: '已取消' },
} as const satisfies Record<AgentTodoItem['status'], { icon: string; label: string }>

export function SteadyAgentTodoFloat(inputProps: SteadyAgentTodoFloatProps) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const { todos, title = translate('Tasks', '任务清单') } = inputProps
  const [hovered, setHovered] = useState(false)
  const [pinned, setPinned] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const listId = useId()
  const total = todos.length
  const open = total > 0 && (hovered || pinned)

  useEffect(() => {
    if (!total) { setHovered(false); setPinned(false) }
  }, [total])

  useEffect(() => {
    if (!open) return
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && root.current?.contains(event.target)) return
      setPinned(false)
      setHovered(false)
    }
    document.addEventListener('pointerdown', dismiss, true)
    return () => document.removeEventListener('pointerdown', dismiss, true)
  }, [open])

  if (!total) return null
  const completed = todos.filter(todo => todo.status === 'completed').length
  const current = todos.find(todo => todo.status === 'in_progress')

  return <div ref={root} className="cx-agent-todo"
    onPointerEnter={event => { if (event.pointerType === 'mouse') setHovered(true) }}
    onPointerLeave={() => setHovered(false)}
    onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) { setPinned(false); setHovered(false) }
    }}
    onKeyDown={event => {
      if (event.key !== 'Escape' || !open) return
      event.preventDefault()
      event.stopPropagation()
      setPinned(false)
      setHovered(false)
      trigger.current?.focus({ preventScroll: true })
    }}>
    <button ref={trigger} type="button" className="cx-agent-todo-bar" aria-expanded={open} aria-controls={listId}
      aria-label={(isEnglish ? `${title}, ${completed}/${total} completed${current ? `, in progress: ${current.content}` : ''}` : `${title}，已完成 ${completed}/${total}${current ? `，进行中：${current.content}` : ''}`)}
      onClick={() => { if (pinned) setHovered(false); setPinned(!pinned) }}>
      <SteadyIcon name="listTodo" size={15} />
      <span className="cx-agent-todo-track" aria-hidden="true">
        <span className="cx-agent-todo-fill" style={{ width: `${completed / total * 100}%` }} />
      </span>
      <span className="cx-agent-todo-count">{completed}/{total}</span>
      {current && <span className="cx-agent-todo-current" title={current.content}>{current.content}</span>}
    </button>
    <div className="cx-agent-todo-panel" hidden={!open}>
      <ul id={listId} className="cx-agent-todo-detail" role="list" aria-label={title} tabIndex={open ? 0 : undefined}>
        {todos.map(todo => {
          const state = todoStates[todo.status]
          return <li key={todo.id} className="cx-agent-todo-item" data-status={todo.status}>
            <SteadyIcon name={state.icon} size={13} />
            <span><span className="cx-agent-sr-only">{isEnglish ? ({completed:'Done',in_progress:'In progress',pending:'Pending',cancelled:'Canceled'}[todo.status]) + ': ' : state.label + '：'}</span>{todo.content}</span>
          </li>
        })}
      </ul>
    </div>
  </div>
}
