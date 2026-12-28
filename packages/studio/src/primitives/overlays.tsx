import { useSteadyConfig } from '../tokens/provider'
import { useEffect, useId, useRef, useState } from 'react'
import type { ReactElement, ReactNode } from 'react'
import * as Popover from '@radix-ui/react-popover'
import { SteadyDialog } from './controls'
import {SteadyButton} from './forms'
import {MenuRoot,MenuTrigger,MenuContent,MenuGroup,MenuSectionLabel,MenuItem,MenuFlyout,MenuCheckboxItem} from './menu-primitives'
import { isComposerImeEvent } from '../tokens/keyboard'
import { OverlayTransition } from '../tokens/overlay-transition'
import { useSteadyPortalTheme } from '../tokens/theme'
import {SourceTooltip} from './overlay-primitives'
import './overlays.css'
export {MenuCheckboxItem as SteadyMenuCheckboxItem,MenuItemIcon as SteadyMenuItemIcon,MenuRoot as SteadyMenuRoot,MenuTrigger as SteadyMenuTrigger,MenuContent as SteadyMenuContent,MenuItem as SteadyMenuItem,MenuFlyout as SteadyMenuFlyout,MenuGroup as SteadyMenuGroup,MenuTitle as SteadyMenuTitle,MenuSeparator as SteadyMenuSeparator,MenuSectionLabel as SteadyMenuSectionLabel} from './menu-primitives'

export type MenuAction = { id: string; label: ReactNode; shortcut?: string; icon?: ReactNode; danger?: boolean; disabled?: boolean; children?: readonly MenuAction[];checked?:boolean|'mixed';description?:ReactNode;indicator?:'checkmark'|'switch';closeOnSelect?:boolean;href?:string;tooltipText?:ReactNode;switchClassName?:string;switchThumbClassName?:string }
export type SteadyMenuProps = {
  label: string; groups: readonly { title?: string; items: readonly MenuAction[] }[]; onAction: (id: string) => void;onCheckedChange?:(id:string,checked:boolean|'mixed')=>void
  trigger?: ReactElement
}
export function SteadyMenu({ label, groups, onAction,onCheckedChange, trigger }: SteadyMenuProps) {
  const rows = (items: readonly MenuAction[]) => items.map((item): ReactNode => {
    if (item.children) return <MenuFlyout key={item.id} label={item.label} icon={item.icon} disabled={item.disabled}>{rows(item.children)}</MenuFlyout>
    if(item.checked!==undefined)return <MenuCheckboxItem key={item.id} checked={item.checked==='mixed'?'indeterminate':item.checked} disabled={item.disabled} icon={item.icon} description={item.description} indicator={item.indicator} closeOnSelect={item.closeOnSelect} href={item.href} tooltipText={item.tooltipText} switchClassName={item.switchClassName} switchThumbClassName={item.switchThumbClassName}
      onSelect={()=>onAction(item.id)} onCheckedChange={checked=>onCheckedChange?.(item.id,checked)}>{item.label}</MenuCheckboxItem>
    return <MenuItem key={item.id} icon={item.icon} shortcut={item.shortcut} disabled={item.disabled} danger={item.danger} href={item.href} onSelect={() => onAction(item.id)}>{item.label}</MenuItem>
  })
  return <MenuRoot><MenuTrigger>{trigger ?? <SteadyButton>{label}</SteadyButton>}</MenuTrigger><MenuContent align="start" className="cx-thread-menu" aria-label={label}>
    {groups.map((group,index)=><MenuGroup key={index}>{group.title&&<MenuSectionLabel>{group.title}</MenuSectionLabel>}{rows(group.items)}</MenuGroup>)}
  </MenuContent></MenuRoot>
}

export type SteadyPopoverProps = {
  label?: string
  title?: string
  /** A single trigger element that forwards its props and ref to the DOM. */
  trigger?: ReactElement
  size?: 'sm' | 'md' | 'lg' | 'content'
  side?: 'top' | 'right' | 'bottom' | 'left'
  align?: 'start' | 'center' | 'end'
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  children: ReactNode | ((close: () => void) => ReactNode)
}

export function SteadyPopover({
  label, title, trigger, size = 'md', side = 'bottom', align = 'start',
  open: controlledOpen, defaultOpen = false, onOpenChange, children,
}: SteadyPopoverProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen)
  const open = controlledOpen ?? uncontrolledOpen
  const theme = useSteadyPortalTheme(), config = useSteadyConfig()
  const content = useRef<HTMLDivElement>(null)
  const generatedTriggerId = useId()
  const triggerId = (trigger?.props as { id?: string } | undefined)?.id || generatedTriggerId

  function changeOpen(next: boolean) {
    if (next === open) return
    if (controlledOpen === undefined) setUncontrolledOpen(next)
    onOpenChange?.(next)
  }

  return <Popover.Root open={open} onOpenChange={changeOpen}>
    <Popover.Trigger asChild id={triggerId} role={trigger ? 'button' : undefined} tabIndex={trigger ? 0 : undefined}
      onKeyDown={event => {
        const target = event.currentTarget
        if (event.defaultPrevented || target.matches('button,input,[aria-disabled=true]')) return
        if (event.key === ' ' || (event.key === 'Enter' && !target.matches('a[href]'))) {
          event.preventDefault()
          if (!event.repeat) target.click()
        }
      }}>
      {trigger ?? <SteadyButton>{label ?? title}</SteadyButton>}
    </Popover.Trigger>
    <Popover.Portal forceMount container={config.portalContainer}>
      <div {...theme} style={{ ...theme.style, display: 'contents' }}>
        <OverlayTransition open={open} className="cx-popover-transition">
          <Popover.Content forceMount ref={content} className="cx-source-popover" data-size={size}
            aria-label={title ? undefined : label}
            {...(!title && !label ? { 'aria-labelledby': triggerId } : {})}
            side={side} align={align} sideOffset={8} alignOffset={align === 'start' ? -5 : 0}
            collisionPadding={10} hideWhenDetached
            onOpenAutoFocus={event => {
              event.preventDefault()
              content.current?.focus({ preventScroll: true })
            }}
            onKeyDown={event => {
              if (event.key !== 'Tab' || !event.shiftKey || event.target !== event.currentTarget) return
              event.preventDefault()
              event.stopPropagation()
              const targets = event.currentTarget.querySelectorAll<HTMLElement>('button,input,select,textarea,a[href],[tabindex="0"]')
              targets.item(targets.length - 1)?.focus()
            }}>
            {title && <Popover.Title asChild><h3>{title}</h3></Popover.Title>}
            {typeof children === 'function' ? children(() => changeOpen(false)) : children}
          </Popover.Content>
        </OverlayTransition>
      </div>
    </Popover.Portal>
  </Popover.Root>
}

export function SteadyTooltip({ label, icon, text, shortcut }: { label: string; icon: ReactNode; text: string; shortcut?: string }) {
  return <SourceTooltip label={label} icon={icon} text={text} shortcut={shortcut}/>
}

export type CommandItem = { id: string; label: string; group: string; detail?: string }
export function SteadyCommandPalette({ open, onOpenChange, commands, onSelect, vimBindings = true }: {
  open: boolean; onOpenChange: (open: boolean) => void; commands: readonly CommandItem[]; onSelect: (item: CommandItem) => void
  vimBindings?: boolean
}) {
  const { messages: t } = useSteadyConfig()
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState('')
  const [active, setActive] = useState(0)
  const [isComposing, setIsComposing] = useState(false)
  const compositionActive = useRef(false)
  const list = useId()
  const groups = [...new Set(commands.map((item) => item.group))]
  const matches = commands.filter((item) => (!group || item.group === group) &&
    `${item.label} ${item.detail ?? ''}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
  const current = Math.min(active, matches.length - 1)
  useEffect(() => {
    if (open && current >= 0) document.getElementById(`${list}-${current}`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [current, list, open])
  function close() {
    onOpenChange(false); setQuery(''); setGroup(''); setActive(0)
    compositionActive.current = false; setIsComposing(false)
  }
  function select(item: CommandItem) { onSelect(item); close() }
  return <SteadyDialog variant="command" title={t.commandPalette} open={open} isKeyboardDismissDisabled={isComposing}
    onOpenChange={(next) => { if (!next) close() }}>
    <div className="cx-command"
      onCompositionStart={() => { compositionActive.current = true; setIsComposing(true) }}
      onCompositionEnd={() => { compositionActive.current = false; setIsComposing(false) }}
      onKeyDownCapture={(event) => {
        if (isComposerImeEvent(event.nativeEvent, compositionActive.current)) event.stopPropagation()
      }}>
      <input autoFocus placeholder={t.commandPlaceholder} aria-label={t.searchCommands}
        onKeyDown={(event) => {
          if (event.defaultPrevented || isComposerImeEvent(event.nativeEvent, compositionActive.current)) return
          const down = event.key === 'ArrowDown' || (vimBindings && event.ctrlKey && (event.key === 'n' || event.key === 'j'))
          const up = event.key === 'ArrowUp' || (vimBindings && event.ctrlKey && (event.key === 'p' || event.key === 'k'))
          if (down || up) {
            event.preventDefault()
            if (matches.length) setActive(Math.max(0, Math.min(matches.length - 1, current + (down ? 1 : -1))))
          } else if (event.key === 'Home' || event.key === 'End') {
            event.preventDefault()
            if (matches.length) setActive(event.key === 'Home' ? 0 : matches.length - 1)
          } else if (event.key === 'Enter') {
            event.preventDefault()
            if (current >= 0) select(matches[current])
          }
        }}
        role="combobox" aria-expanded="true" aria-controls={list} aria-autocomplete="list"
        aria-activedescendant={current >= 0 ? `${list}-${current}` : undefined} value={query}
        onChange={(event) => { setQuery(event.currentTarget.value); setActive(0) }} />
      <div className="cx-command-results">
      <ul id={list} role="listbox" aria-label={t.matches}>{matches.map((item, index) =>
        <li id={`${list}-${index}`} data-command-id={item.id} role="option" aria-selected={current === index} key={item.id} onPointerMove={() => setActive(index)}
          onClick={() => select(item)}><span>{item.label}</span>{item.detail && <small>{item.detail}</small>}</li>)}</ul>
      {!matches.length && <p role="status">{t.noMatches}</p>}
      </div>
      <div className="cx-command-filters" role="group" aria-label={t.searchScope}>
        {['', ...groups].map((id) => <button type="button" key={id} aria-pressed={id === group}
          onClick={() => { setGroup(id); setActive(0) }}>{id || t.allItems}</button>)}
      </div>
    </div>
  </SteadyDialog>
}
