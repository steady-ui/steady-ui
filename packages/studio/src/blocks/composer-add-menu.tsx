import { useSteadyText } from '../tokens/locale'
import { useEffect, useState } from 'react'
import type { CSSProperties, RefObject, ReactNode } from 'react'
import { Plus } from 'lucide-react'
import { Button, Header, Menu, MenuItem, MenuSection, MenuTrigger, Popover, Text } from 'react-aria-components'
import { useSteadyPortalTheme } from '../tokens/theme'
import '../tokens/tokens.css'
import '../primitives/controls.css'
import './composer-add-menu.css'

export type ComposerAddAction = {
  id: string
  label: string
  description?: string
  icon?: ReactNode
  disabled?: boolean
}
export type ComposerAddGroup = { id: string; title: string; items: readonly ComposerAddAction[] }
type AddMenuContentProps = {
  groups: readonly ComposerAddGroup[]
  onAction: (id: string) => void
  label?: string
}

/** Inline content and anchored menu share the same rows and keyboard behavior. */
export function SteadyComposerAddMenuPanel(inputProps: AddMenuContentProps) {
  const translate = useSteadyText()
  const { groups, onAction, label = translate('Add to tasks', '添加到任务') } = inputProps
  const portalTheme = useSteadyPortalTheme()
  return <Menu {...portalTheme} className={`${portalTheme.className} cx-add-menu`} aria-label={label} onAction={(id) => onAction(String(id))}>
    {groups.filter((group) => group.items.length > 0).map((group) => <MenuSection className="cx-add-menu-group" key={group.id}>
      <Header>{group.title}</Header>
      {group.items.map((item) => <MenuItem className="cx-add-menu-item" id={item.id} key={item.id}
        textValue={item.label} isDisabled={item.disabled}>
        <span className="cx-add-menu-icon" aria-hidden="true">{item.icon}</span>
        <span className="cx-add-menu-copy" title={[item.label, item.description].filter(Boolean).join(' · ')}><Text slot="label" className="cx-add-menu-label">{item.label}</Text>
          {item.description && <Text slot="description" className="cx-add-menu-description">{item.description}</Text>}
        </span>
      </MenuItem>)}
    </MenuSection>)}
  </Menu>
}

/** Pass the composer ref to align the popover with the whole input surface. */
export function SteadyComposerAddMenu(inputProps: AddMenuContentProps & {
  anchorRef?: RefObject<HTMLElement | null>
}) {
  const translate = useSteadyText()
  const { groups, onAction, label = translate('Add to tasks', '添加到任务'), anchorRef } = inputProps
  const portalTheme = useSteadyPortalTheme()
  const [width, setWidth] = useState<number>()
  useEffect(() => {
    const anchor = anchorRef?.current
    if (!anchor) { setWidth(undefined); return }
    const measure = () => setWidth(anchor.getBoundingClientRect().width)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(anchor)
    return () => observer.disconnect()
  }, [anchorRef])

  return <MenuTrigger>
    <Button className="cx-icon cx-add-menu-trigger" aria-label={label}><Plus aria-hidden /></Button>
    <Popover {...portalTheme} className={`${portalTheme.className} cx-add-menu-popover`} triggerRef={anchorRef} placement="top start" offset={6} containerPadding={12} maxHeight={320}
      style={{ ...portalTheme.style, '--cx-add-menu-width': width ? `${width}px` : undefined } as CSSProperties}>
      <SteadyComposerAddMenuPanel groups={groups} onAction={onAction} label={label} />
    </Popover>
  </MenuTrigger>
}
