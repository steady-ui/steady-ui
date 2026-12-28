import { useSteadyText } from '../tokens/locale'
import { useMemo, type KeyboardEvent, type ReactNode } from 'react'
import {
  Button as AriaButton,
  Tree as AriaTree,
  TreeItem as AriaTreeItem,
  TreeItemContent,
  type Key,
  type Selection,
} from 'react-aria-components'
import { ChevronRight, FileText, Folder, FolderOpen } from 'lucide-react'
import './tree-view.css'

export type SteadyTreeViewSelectionMode = 'none' | 'single' | 'multiple'
export type SteadyTreeViewSize = 'sm' | 'md'

export type SteadyTreeViewNode = {
  id: string
  label: string
  /** Optional plain-text label for typeahead and screen readers; defaults to label. */
  textValue?: string
  /** Custom icon; pass null to hide the default folder/file icon. */
  icon?: ReactNode | null
  /** Optional icon shown when a branch is expanded. */
  expandedIcon?: ReactNode
  description?: string
  badge?: ReactNode
  /** Action controls or metadata placed at the end of the row. */
  trailing?: ReactNode
  disabled?: boolean
  children?: readonly SteadyTreeViewNode[]
}

export type SteadyTreeViewProps = {
  /** Accessible name for the tree view. */
  label: string
  items: readonly SteadyTreeViewNode[]
  selectionMode?: SteadyTreeViewSelectionMode
  selectedKeys?: Iterable<string>
  defaultSelectedKeys?: Iterable<string>
  onSelectionChange?: (keys: string[]) => void
  expandedKeys?: Iterable<string>
  defaultExpandedKeys?: Iterable<string>
  onExpandedChange?: (keys: string[]) => void
  onAction?: (id: string, node: SteadyTreeViewNode) => void
  size?: SteadyTreeViewSize
  showGuides?: boolean
  emptyText?: ReactNode
  className?: string
}

function indexTree(nodes: readonly SteadyTreeViewNode[]) {
  const map = new Map<string, SteadyTreeViewNode>()
  const enabledIds: string[] = []
  function visit(list: readonly SteadyTreeViewNode[]) {
    for (const node of list) {
      map.set(node.id, node)
      if (!node.disabled) enabledIds.push(node.id)
      if (node.children?.length) visit(node.children)
    }
  }
  visit(nodes)
  return { map, enabledIds }
}

function toKeySet(keys?: Iterable<string>): Set<Key> | undefined {
  if (keys === undefined) return undefined
  return new Set(Array.from(keys))
}

function TreeGuides({
  depth,
  ancestors,
  hasNextSibling,
  expanded,
  hasChildren,
}: {
  depth: number
  ancestors: readonly boolean[]
  hasNextSibling: boolean
  expanded: boolean
  hasChildren: boolean
}) {
  const step = 20
  const base = 18
  const axis = (level: number) => `${base + level * step}px`
  const branchWidth = hasChildren ? 10 : 14

  return (
    <span aria-hidden="true" className="cx-tree-view-guides">
      {ancestors.map((continues, level) => continues && (
        <span
          key={level}
          className="cx-tree-view-trunk"
          style={{ insetInlineStart: axis(level) }}
        />
      ))}
      {depth > 0 && (
        <span
          className="cx-tree-view-branch"
          style={{ insetInlineStart: axis(depth - 1), inlineSize: branchWidth }}
        >
          <span className="cx-tree-view-branch-top" />
          <svg
            width={branchWidth}
            height="7"
            viewBox={`0 0 ${branchWidth} 7`}
            fill="none"
            className="cx-tree-view-elbow"
          >
            <path d={`M0.5 0 Q0.5 6 6.5 6 H${branchWidth - 0.5}`} stroke="currentColor" strokeWidth="1" />
          </svg>
          {hasNextSibling && <span className="cx-tree-view-branch-tail" />}
        </span>
      )}
      {expanded && (
        <span
          className="cx-tree-view-bridge"
          style={{ insetInlineStart: axis(depth) }}
        />
      )}
    </span>
  )
}

export function SteadyTreeView(inputProps: SteadyTreeViewProps) {
  const translate = useSteadyText()
  const {
  label,
  items,
  selectionMode = 'single',
  selectedKeys,
  defaultSelectedKeys,
  onSelectionChange,
  expandedKeys,
  defaultExpandedKeys,
  onExpandedChange,
  onAction,
  size = 'md',
  showGuides = true,
  emptyText = translate('No nodes', '暂无节点'),
  className = '',
} = inputProps
  const { map, enabledIds } = useMemo(() => indexTree(items), [items])
  const disabledKeys = useMemo(
    () => Array.from(map.values()).filter(node => node.disabled).map(node => node.id),
    [map],
  )

  function handleSelectionChange(selection: Selection) {
    if (!onSelectionChange) return
    if (selection === 'all') {
      onSelectionChange(enabledIds)
      return
    }
    onSelectionChange(Array.from(selection, String))
  }

  function handleExpandedChange(keys: Set<Key>) {
    onExpandedChange?.(Array.from(keys, String))
  }

  function handleAction(key: Key) {
    const id = String(key)
    const node = map.get(id)
    if (node && !node.disabled) onAction?.(id, node)
  }

  function handleKeyDownCapture(event: KeyboardEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const target = event.target
    if (!(target instanceof HTMLElement)) return
    if (target.closest('.cx-tree-view-trailing')) return
    const rtl = getComputedStyle(target).direction === 'rtl'
    if (event.key !== (rtl ? 'ArrowLeft' : 'ArrowRight')) return
    if (target.getAttribute('role') !== 'row' || target.getAttribute('aria-expanded') !== 'true') return

    const level = Number(target.getAttribute('aria-level'))
    const tree = target.closest('[role="treegrid"]')
    const rows = Array.from(tree?.querySelectorAll<HTMLElement>('[role="row"][data-key]') ?? [])
      .filter(row => row.closest('[role="treegrid"]') === tree)
    for (let i = rows.indexOf(target) + 1; i < rows.length; i++) {
      const child = rows[i]
      if (Number(child.getAttribute('aria-level')) <= level) break
      if (child.getAttribute('aria-disabled') !== 'true') {
        event.preventDefault()
        event.stopPropagation()
        child.focus()
        return
      }
    }
  }

  function renderNodes(
    nodes: readonly SteadyTreeViewNode[],
    depth: number,
    ancestors: readonly boolean[],
  ): ReactNode {
    return nodes.map((node, index) => {
      const hasChildren = Boolean(node.children?.length)
      const hasNextSibling = index < nodes.length - 1
      const nextAncestors = depth === 0 ? [] : [...ancestors, hasNextSibling]

      return (
        <AriaTreeItem
          key={node.id}
          id={node.id}
          textValue={node.textValue ?? node.label}
          isDisabled={node.disabled}
          className="cx-tree-view-item"
          style={{ paddingInlineStart: `${8 + depth * 20}px` }}
        >
          <TreeItemContent>
            {({ hasChildItems, isExpanded, isDisabled }) => {
              const icon = node.icon === null
                ? null
                : isExpanded && node.expandedIcon !== undefined
                  ? node.expandedIcon
                  : node.icon !== undefined
                    ? node.icon
                    : hasChildItems
                      ? (isExpanded ? <FolderOpen size={15} aria-hidden="true" /> : <Folder size={15} aria-hidden="true" />)
                      : <FileText size={15} aria-hidden="true" />

              return (
                <>
                  {showGuides && (
                    <TreeGuides
                      depth={depth}
                      ancestors={ancestors}
                      hasNextSibling={hasNextSibling}
                      expanded={hasChildItems && isExpanded}
                      hasChildren={hasChildItems}
                    />
                  )}
                  <span className="cx-tree-view-lead">
                    {hasChildItems ? (
                      <AriaButton
                        slot="chevron"
                        isDisabled={isDisabled}
                        className="cx-tree-view-chevron"
                      >
                        <ChevronRight size={14} aria-hidden="true" />
                      </AriaButton>
                    ) : (
                      <span
                        aria-hidden="true"
                        className={depth > 0 ? 'cx-tree-view-leaf-spacer is-nested' : 'cx-tree-view-leaf-spacer'}
                      />
                    )}
                    {icon !== null && (
                      <span className="cx-tree-view-icon" data-branch={hasChildItems || undefined} aria-hidden="true">
                        {icon}
                      </span>
                    )}
                  </span>
                  <span className="cx-tree-view-main">
                    <span className="cx-tree-view-label">{node.label}</span>
                    {node.description && (
                      <span className="cx-tree-view-description">{node.description}</span>
                    )}
                  </span>
                  {node.badge != null && (
                    <span className="cx-tree-view-badge">{node.badge}</span>
                  )}
                  {node.trailing != null && (
                    <span
                      className="cx-tree-view-trailing"
                      onPointerDown={event => event.stopPropagation()}
                      onClick={event => event.stopPropagation()}
                      onKeyDown={event => {
                        if (event.key === 'Enter' || event.key === ' ') event.stopPropagation()
                      }}
                    >
                      {node.trailing}
                    </span>
                  )}
                </>
              )
            }}
          </TreeItemContent>
          {hasChildren ? renderNodes(node.children!, depth + 1, nextAncestors) : null}
        </AriaTreeItem>
      )
    })
  }

  return (
    <div
      className={['cx-tree-view-shell', className].filter(Boolean).join(' ')}
      onKeyDownCapture={handleKeyDownCapture}
    >
      <AriaTree
        aria-label={label}
        selectionMode={selectionMode}
        selectedKeys={toKeySet(selectedKeys)}
        defaultSelectedKeys={toKeySet(defaultSelectedKeys)}
        onSelectionChange={handleSelectionChange}
        expandedKeys={toKeySet(expandedKeys)}
        defaultExpandedKeys={toKeySet(defaultExpandedKeys)}
        onExpandedChange={handleExpandedChange}
        disabledKeys={disabledKeys}
        onAction={onAction ? handleAction : undefined}
        data-size={size}
        data-guides={showGuides || undefined}
        className="cx-tree-view"
        renderEmptyState={() => <div className="cx-tree-view-empty">{emptyText}</div>}
      >
        {renderNodes(items, 0, [])}
      </AriaTree>
    </div>
  )
}

export {
  SteadyTreeView as TreeView,
  type SteadyTreeViewProps as TreeViewProps,
  type SteadyTreeViewNode as TreeViewNode,
  type SteadyTreeViewSelectionMode as TreeViewSelectionMode,
  type SteadyTreeViewSize as TreeViewSize,
}
