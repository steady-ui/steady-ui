import { useSteadyText } from '../tokens/locale'
import { createElement, isValidElement } from 'react'
import type { HTMLAttributes, ReactNode } from 'react'
import { SteadyTheme } from '../tokens/theme'
import type { SteadyThemeMode } from '../tokens/theme'
import type { SteadyChromeTheme, SteadyTypography } from '../tokens/theme-model'
import type { SteadyAccentOptions } from '../tokens/theme-accent'
import './desktop-shell.css'

function ShellSlot({ tag, className, label, children }: { tag: 'header' | 'nav' | 'aside' | 'main'; className: string; label?: string; children: ReactNode }) {
  if (isValidElement<{ className?: string }>(children) && children.type === tag && children.props.className?.split(/\s+/).includes(className)) return children
  return createElement(tag, { className, 'aria-label': label, ...(tag === 'main' ? { tabIndex: -1 } : {}) }, children)
}

/** Desktop shell structural slots, shared by templates and package consumers.
 * Window controls and native materials belong to the embedding host. */
export function SteadyDesktopShell({ theme = 'dark', chromeTheme, typography, accountAccent, coloredUserMessages, titleBar, navigation, sidebar, content, inspector, overlays, className = '', style, ...props }: Omit<HTMLAttributes<HTMLDivElement>, 'content'> & SteadyAccentOptions & {
  theme?: SteadyThemeMode; chromeTheme?: Partial<SteadyChromeTheme>; typography?: SteadyTypography; titleBar: ReactNode; navigation?: ReactNode; sidebar?: ReactNode; content: ReactNode; inspector?: ReactNode; overlays?: ReactNode
}) {
  const translate = useSteadyText()
  return <SteadyTheme data-sidebar-hidden={sidebar == null || undefined} data-inspector-hidden={inspector == null || undefined} {...props} theme={theme} chromeTheme={chromeTheme} typography={typography} accountAccent={accountAccent} coloredUserMessages={coloredUserMessages} className={`cx-desktop ${className}`} data-app-shell-page-surface="true" style={{ ...(navigation == null ? { '--cx-desktop-rail': '0px' } : {}), ...style }}>
    <ShellSlot tag="header" className="cx-desktop-titlebar">{titleBar}</ShellSlot>
    <div className="cx-desktop-body" data-app-shell-workspace-layout="default">
      {navigation != null && <ShellSlot tag="nav" className="cx-desktop-rail" label={translate('App navigation', "应用导航")}>{navigation}</ShellSlot>}
      {sidebar != null && <ShellSlot tag="aside" className="cx-desktop-sidebar" label={translate('Project navigation', "项目导航")}>{sidebar}</ShellSlot>}
      <ShellSlot tag="main" className="cx-desktop-chat" label={translate('Main content', "主内容")}>{content}</ShellSlot>
      {inspector != null && <ShellSlot tag="aside" className="cx-desktop-inspector" label={translate('Chat context', "会话上下文")}>{inspector}</ShellSlot>}
    </div>{overlays}
  </SteadyTheme>
}
