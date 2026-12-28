import { useSteadyText } from '../../tokens/locale'
import { useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { AgentIcon as SteadyIcon } from './agent-icon'
import {
  SteadyMenuContent, SteadyMenuFlyout, SteadyMenuGroup, SteadyMenuItem, SteadyMenuRoot, SteadyMenuSectionLabel,
  SteadyMenuSeparator, SteadyMenuTrigger,
} from '../../primitives/overlays'
import type { ComposerModel, SteadyEffortControl } from '../model-picker'
import type { AgentComposerAgentPicker, AgentComposerSpeedControl } from './types'
import './composer-selectors.css'

function BrandIcon({ children }: { children: ReactNode }) {
  return children == null ? null : <span aria-hidden className="cx-agent-picker-brand">{children}</span>
}

function FastIcon() {
  return <SteadyIcon name="zap" size={13} className="cx-agent-picker-zap" />
}

function Choice({ label, icon, detail, badge, selected, disabled, onSelect }: {
  label: string
  icon?: ReactNode
  detail?: string
  badge?: string
  selected: boolean
  disabled?: boolean
  onSelect: () => void
}) {
  return <SteadyMenuItem role="menuitemradio" aria-checked={selected} textValue={label} disabled={disabled}
    icon={icon} onSelect={onSelect} trailing={<>
      {badge && <span className="cx-agent-picker-badge">{badge}</span>}
      <span className="cx-agent-picker-check" aria-hidden>{selected && <SteadyIcon name="check" size={14} />}</span>
    </>}>
    <span className="cx-agent-picker-option-label">{label}</span>
    {detail && <span className="cx-agent-picker-detail">{detail}</span>}
  </SteadyMenuItem>
}

export function AgentProviderPicker(inputProps: AgentComposerAgentPicker) {
  const translate = useSteadyText()
  const { value, options, onChange, label = translate('Choose engine', '选择引擎'), disabled } = inputProps
  const current = options.find(option => option.id === value)
  const unavailable = disabled || !options.length
  return <SteadyMenuRoot disabled={unavailable}>
    <SteadyMenuTrigger disabled={unavailable}>
      <button type="button" className="cx-agent-provider-trigger" aria-label={current ? `${label}：${current.label}` : label}>
        <BrandIcon>{current?.icon}</BrandIcon>
        <span className="cx-agent-picker-trigger-label">{current?.label ?? label}</span>
        <SteadyIcon name="chevronDown" size={12} className="cx-agent-picker-chevron" />
      </button>
    </SteadyMenuTrigger>
    <SteadyMenuContent className="cx-agent-picker-menu" side="top" align="start" sideOffset={6}>
      <SteadyMenuGroup>
        {options.map(option => <Choice key={option.id} label={option.label} detail={option.detail} badge={option.badge}
          icon={option.icon == null ? undefined : <BrandIcon>{option.icon}</BrandIcon>}
          selected={value === option.id} disabled={option.disabled}
          onSelect={() => { if (option.id !== value) onChange(option.id) }} />)}
      </SteadyMenuGroup>
    </SteadyMenuContent>
  </SteadyMenuRoot>
}

type Pane = 'model' | 'speed'

export function AgentModelPicker({ model, models, onModelChange, effort, speed, disabled }: {
  model: string
  models: readonly ComposerModel[]
  onModelChange: (id: string) => void
  effort?: SteadyEffortControl
  speed?: AgentComposerSpeedControl
  disabled?: boolean
}) {
  const translate = useSteadyText()
  const [open, setOpen] = useState(false)
  const [inline, setInline] = useState(false)
  const [pane, setPane] = useState<Pane | null>(null)
  const returnTo = useRef<Pane | null>(null)
  const content = useRef<HTMLDivElement>(null)
  const current = models.find(option => option.id === model)
  const modelLabel = current?.label ?? translate('Select model', '选择模型')
  const levels = current?.efforts ?? []
  const level = effort && (levels.find(item => item.id === effort.value)
    ?? levels.find(item => item.id === current?.defaultEffort) ?? levels[0])
  const hasSpeed = Boolean(speed?.options.length)
  const currentSpeed = speed?.options.find(option => option.id === speed.value)
  const combined = Boolean(level) || hasSpeed
  const activePane = combined && (pane !== 'speed' || hasSpeed) ? pane : null

  useLayoutEffect(() => {
    if (!disabled) return
    setOpen(false)
    setPane(null)
  }, [disabled])

  useLayoutEffect(() => {
    if (!open || disabled || !combined) return
    // The portal has its own viewport collision rules. Switch panes only when
    // neither side of the positioned parent fits a 200px flyout and its gap.
    const update = () => {
      const menu = content.current
      if (!menu) return
      observer?.observe(menu)
      const { left, right } = menu.getBoundingClientRect()
      const available = document.documentElement.clientWidth
      setInline(Math.max(left, available - right) < 212)
    }
    let frame: number
    const scheduleUpdate = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(update)
    }
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(scheduleUpdate)
    scheduleUpdate()
    window.addEventListener('resize', scheduleUpdate)
    window.addEventListener('scroll', scheduleUpdate, true)
    return () => {
      cancelAnimationFrame(frame)
      observer?.disconnect()
      window.removeEventListener('resize', scheduleUpdate)
      window.removeEventListener('scroll', scheduleUpdate, true)
    }
  }, [open, disabled, combined])

  useLayoutEffect(() => {
    const menu = content.current
    if (activePane) {
      menu?.querySelector<HTMLElement>('[data-agent-menu-back]')?.focus({ preventScroll: true })
    } else if (returnTo.current) {
      menu?.querySelector<HTMLElement>(`[data-agent-menu-pane="${returnTo.current}"]`)?.focus({ preventScroll: true })
      returnTo.current = null
    }
  }, [activePane])

  function selectModel(next: ComposerModel) {
    if (next.id !== model) onModelChange(next.id)
    const nextLevel = next.efforts?.find(item => item.id === level?.id)
      ?? next.efforts?.find(item => item.id === next.defaultEffort) ?? next.efforts?.[0]
    if (effort && nextLevel && nextLevel.id !== effort.value) effort.onChange(nextLevel.id)
  }

  function returnToSettings() {
    returnTo.current = activePane
    setPane(null)
  }

  const lists = {
    model: <SteadyMenuGroup>{models.map(option => <Choice key={option.id} label={option.label}
      detail={option.detail} selected={option.id === model} onSelect={() => selectModel(option)} />)}</SteadyMenuGroup>,
    speed: <SteadyMenuGroup>{speed?.options.map(option => <Choice key={option.id} label={option.label}
      detail={option.description} icon={option.fast ? <FastIcon /> : undefined} selected={option.id === speed.value}
      onSelect={() => { if (option.id !== speed.value) speed.onChange(option.id) }} />)}</SteadyMenuGroup>,
  }

  function submenu(id: Pane, label: string, value: ReactNode) {
    const summary = <span className="cx-agent-picker-summary">{value}</span>
    if (!inline) return <SteadyMenuFlyout label={label} trailing={summary} alignToMenuEnd contentClassName="cx-agent-picker-menu">
      <SteadyMenuSectionLabel>{label}</SteadyMenuSectionLabel>
      {lists[id]}
    </SteadyMenuFlyout>
    return <SteadyMenuItem data-agent-menu-pane={id} aria-haspopup="menu" aria-expanded={false}
      trailing={<>{summary}<SteadyIcon name="chevronRight" size={12} className="cx-agent-picker-chevron" /></>}
      onKeyDown={event => {
        if (event.key !== 'ArrowRight') return
        event.preventDefault()
        setPane(id)
      }}
      onSelect={event => { event.preventDefault(); setPane(id) }}>{label}</SteadyMenuItem>
  }

  return <SteadyMenuRoot disabled={disabled} open={open && !disabled} onOpenChange={next => {
    setOpen(next)
    setPane(null)
  }}>
    <SteadyMenuTrigger disabled={disabled}>
      <button type="button" className="cx-agent-model-trigger"
        aria-label={[translate('Select model', '选择模型'), current?.label, level?.label, currentSpeed?.label].filter(Boolean).join(' · ')}>
        {currentSpeed?.fast && <FastIcon />}
        <span className="cx-agent-picker-trigger-label">{modelLabel}</span>
        {level && <span className="cx-agent-model-effort" data-ultra={level.id === 'ultra' || undefined}>{level.label}</span>}
        <SteadyIcon name="chevronDown" size={12} className="cx-agent-picker-chevron" />
      </button>
    </SteadyMenuTrigger>
    <SteadyMenuContent ref={content} className="cx-agent-picker-menu" side="top" align="end" sideOffset={6}
      onEscapeKeyDown={event => {
        if (!activePane) return
        event.preventDefault()
        returnToSettings()
      }}
      onKeyDown={event => {
        if (!activePane || event.key !== 'ArrowLeft') return
        event.preventDefault()
        returnToSettings()
      }}>
      {activePane ? <>
        <SteadyMenuItem data-agent-menu-back icon={<SteadyIcon name="chevronLeft" size={12} />}
          onSelect={event => { event.preventDefault(); returnToSettings() }}>{translate('Back', '返回')}</SteadyMenuItem>
        <SteadyMenuSectionLabel>{activePane === 'model' ? translate('Model', '模型') : translate('Speed', '速度')}</SteadyMenuSectionLabel>
        {lists[activePane]}
      </> : combined ? <>
        {level && effort && <>
          <SteadyMenuSectionLabel>{translate('Reasoning', '推理')}</SteadyMenuSectionLabel>
          <SteadyMenuGroup>{levels.map(option => <Choice key={option.id} label={option.label}
            selected={level.id === option.id} onSelect={() => effort.onChange(option.id)} />)}</SteadyMenuGroup>
          <SteadyMenuSeparator />
        </>}
        {submenu('model', translate('Model', '模型'), <span>{modelLabel}</span>)}
        {hasSpeed && submenu('speed', translate('Speed', '速度'), <>
          {currentSpeed?.fast && <FastIcon />}
          <span>{currentSpeed?.label ?? speed?.value}</span>
        </>)}
      </> : <>
        <SteadyMenuSectionLabel>{translate('Select model', '选择模型')}</SteadyMenuSectionLabel>
        {lists.model}
      </>}
    </SteadyMenuContent>
  </SteadyMenuRoot>
}
