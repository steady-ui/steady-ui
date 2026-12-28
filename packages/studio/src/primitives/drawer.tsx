import { useSteadyConfig } from '../tokens/provider'
import type { ReactElement, ReactNode } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { useSteadyPortalTheme } from '../tokens/theme'
import './drawer.css'

export type DrawerProps = {
  title: string
  /** A focusable trigger that accepts button props and a ref. */
  trigger: ReactElement
  children: ReactNode
  description?: ReactNode
  footer?: ReactNode
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  position?: 'left' | 'right'
  size?: 'sm' | 'md' | 'lg'
}

export function Drawer({ title, trigger, children, description, footer, open, defaultOpen, onOpenChange, position = 'right', size }: DrawerProps) {
  const theme = useSteadyPortalTheme(), config = useSteadyConfig()
  return <Dialog.Root open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
    <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
    <Dialog.Portal container={config.portalContainer}>
      <Dialog.Overlay className="cx-drawer-overlay" />
      <Dialog.Content {...theme} className={theme.className + ' cx-drawer'} data-position={position} data-size={size}
        aria-modal="true" {...(description == null ? { 'aria-describedby': undefined } : {})}
        onEscapeKeyDown={event => {
          const target = event.target
          if (event.isComposing || event.keyCode === 229 || (target instanceof Element &&
            target.matches('[data-cx-composing], [role="combobox"][aria-expanded="true"]'))) event.preventDefault()
        }}>
        <header className="cx-drawer-header">
          {description == null ? <Dialog.Title>{title}</Dialog.Title> : <div className="cx-drawer-heading">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Description asChild><div className="cx-drawer-description">{description}</div></Dialog.Description>
          </div>}
          <Dialog.Close type="button" className="cx-drawer-close" aria-label={config.messages.close}><X size={16} aria-hidden /></Dialog.Close>
        </header>
        <div className="cx-drawer-body">{children}</div>
        {footer != null && <footer className="cx-drawer-footer">{footer}</footer>}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
}

export { Drawer as SteadyDrawer }
