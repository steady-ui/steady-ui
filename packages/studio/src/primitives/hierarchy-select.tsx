import { useSteadyText } from '../tokens/locale'
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import {
  Button, Dialog, Popover, Tree, TreeItem, TreeItemContent, type Key,
} from 'react-aria-components'
import { ArrowLeft, Check, ChevronDown, ChevronRight, X } from 'lucide-react'
import { useSteadyPortalTheme } from '../tokens/theme'
import './hierarchy-select.css'

export type HierarchyOption = {
  value: string
  label: string
  children?: readonly HierarchyOption[]
  disabled?: boolean
}

export type TreeSelectProps = {
  label: string
  options: readonly HierarchyOption[]
  value?: string | null
  defaultValue?: string | null
  onChange?: (value: string | null) => void
  placeholder?: string
  disabled?: boolean
}

export type CascaderProps = TreeSelectProps

function optionsByValue(options: readonly HierarchyOption[]) {
  const index = new Map<string, HierarchyOption[]>()
  function visit(nodes: readonly HierarchyOption[], path: HierarchyOption[]) {
    for (const node of nodes) {
      const next = [...path, node]
      index.set(node.value, next)
      if (node.children) visit(node.children, next)
    }
  }
  visit(options, [])
  return index
}

type ChooserProps = {
  label: string
  options: readonly HierarchyOption[]
  optionPaths: ReadonlyMap<string, readonly HierarchyOption[]>
  selected: string | null
  selectedPath: readonly HierarchyOption[]
  select: (value: string) => void
}

function TreeChooser({ label, options, selected, selectedPath, select }: ChooserProps) {
  const translate = useSteadyText()
  const [expanded, setExpanded] = useState<ReadonlySet<Key>>(
    () => new Set(selectedPath.slice(0, -1).map(node => node.value)),
  )
  function renderItems(nodes: readonly HierarchyOption[], parentDisabled = false) {
    return nodes.map(node => {
      const branch = !!node.children?.length
      const disabled = parentDisabled || node.disabled
      const current = node.value === selected
      return <TreeItem key={node.value} id={node.value} textValue={node.label}
        className="cx-hierarchy-option cx-hierarchy-tree-item" isDisabled={disabled} aria-current={current || undefined}
        onAction={() => {
          if (!branch) {
            select(node.value)
            return
          }
          const next = new Set(expanded)
          if (next.has(node.value)) next.delete(node.value)
          else next.add(node.value)
          setExpanded(next)
        }}>
        <TreeItemContent>
          {({ level }) => <span className="cx-hierarchy-tree-row" style={{ paddingInlineStart: (level - 1) * 16 }}>
            {branch ? <Button slot="chevron" className="cx-hierarchy-chevron" isDisabled={disabled}><ChevronRight size={14} aria-hidden /></Button>
              : <span className="cx-hierarchy-chevron-spacer" />}
            <span>{node.label}</span>
            {current && <Check size={15} aria-hidden />}
          </span>}
        </TreeItemContent>
        {branch && renderItems(node.children!, disabled)}
      </TreeItem>
    })
  }
  return <Tree aria-label={label} className="cx-hierarchy-collection" autoFocus="first"
    expandedKeys={expanded} onExpandedChange={setExpanded} renderEmptyState={() => <p>{translate('No options', '暂无选项')}</p>}>
    {renderItems(options)}
  </Tree>
}

function CascadeChooser({ label, options, optionPaths, selected, selectedPath, select }: ChooserProps) {
  const translate = useSteadyText()
  const [level, setLevel] = useState(() => selectedPath.at(-2)?.value)
  const path = (level === undefined ? undefined : optionPaths.get(level)) ?? []
  const current = path.at(-1)
  const choices = current?.children ?? options
  const firstEnabled = choices.find(node => !node.disabled)
  function navigate(event: KeyboardEvent<HTMLUListElement>) {
    if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return
    const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('button:enabled')]
    const focused = buttons.indexOf(event.target as HTMLButtonElement)
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
      : Math.min(buttons.length - 1, Math.max(0, focused + (event.key === 'ArrowDown' ? 1 : -1)))
    buttons[next]?.focus()
    event.preventDefault()
  }
  return <>
    {current && <Button className="cx-hierarchy-back" onPress={() => setLevel(path.at(-2)?.value)}>
      <ArrowLeft size={14} aria-hidden />{translate('Back', '返回')}<span>{path.map(node => node.label).join(' / ')}</span>
    </Button>}
    {choices.length ? <ul key={current?.value ?? -1} aria-label={current ? current.label + translate(' options', '下的选项') : label}
      className="cx-hierarchy-collection cx-hierarchy-level" onKeyDown={navigate}>
      {choices.map(node => <li key={node.value}>
        <button type="button" className="cx-hierarchy-option" disabled={node.disabled}
          autoFocus={node === firstEnabled} aria-current={node.value === selected || undefined}
          onClick={() => { if (node.children?.length) setLevel(node.value); else select(node.value) }}>
          <span>{node.label}</span>
          {node.children?.length ? <ChevronRight size={14} aria-hidden />
            : node.value === selected && <Check size={15} aria-hidden />}
        </button>
      </li>)}
    </ul> : <p className="cx-hierarchy-empty">{translate('No options', '暂无选项')}</p>}
  </>
}

function HierarchySelect(inputProps: TreeSelectProps & {
  variant: 'tree' | 'cascade'
}) {
  const translate = useSteadyText()
  const { variant, label, options, value, defaultValue = null, onChange, placeholder = translate('Select', '请选择'), disabled } = inputProps
  const [local, setLocal] = useState(defaultValue)
  const [container, setContainer] = useState<Element>()
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const labelId = useId()
  const readingId = useId()
  const popupId = useId()
  const theme = useSteadyPortalTheme()
  const selected = value === undefined ? local : value
  const index = useMemo(() => optionsByValue(options), [options])
  const path = (selected === null ? undefined : index.get(selected)) ?? []
  const Chooser = variant === 'tree' ? TreeChooser : CascadeChooser
  useEffect(() => {
    setContainer(trigger.current?.closest('[role="dialog"][aria-modal="true"]') ?? undefined)
  }, [])
  function change(next: string | null) {
    if (next === selected) return
    if (value === undefined) setLocal(next)
    onChange?.(next)
  }
  function closeOnEscape(event: KeyboardEvent) {
    if (!open || event.key !== 'Escape') return
    event.preventDefault()
    event.stopPropagation()
    setOpen(false)
  }
  return <div className="cx-hierarchy" data-disabled={disabled || undefined}>
    <span id={labelId} className="cx-hierarchy-label">{label}</span>
    <div className="cx-hierarchy-field">
      <button type="button" ref={trigger} aria-labelledby={labelId + ' ' + readingId} disabled={disabled}
        aria-haspopup="dialog" aria-expanded={open && !disabled} aria-controls={open && !disabled ? popupId : undefined}
        className="cx-hierarchy-trigger" onClick={() => setOpen(!open)} onKeyDown={closeOnEscape}>
        <span id={readingId} data-placeholder={!path.length || undefined}>{path.length ? path.map(node => node.label).join(' / ') : placeholder}</span>
        <ChevronDown size={15} aria-hidden />
      </button>
      <Popover {...theme} className={theme.className + ' cx-hierarchy-popover'} offset={4} placement="bottom start"
        isOpen={open && !disabled} onOpenChange={setOpen} triggerRef={trigger} UNSTABLE_portalContainer={container}>
        <Dialog id={popupId} aria-labelledby={labelId} className="cx-hierarchy-dialog">
          <div onKeyDownCapture={closeOnEscape}>
            <Chooser label={label} options={options} selected={selected} selectedPath={path} optionPaths={index} select={key => {
              const next = index.get(key)
              if (!next || next.some(node => node.disabled) || next.at(-1)?.children?.length) return
              change(key)
              setOpen(false)
            }} />
          </div>
        </Dialog>
      </Popover>
      {selected !== null && <Button isDisabled={disabled} aria-label={translate('Clear ', '清空') + label} className="cx-hierarchy-clear"
        onPress={() => { change(null); trigger.current?.focus() }}><X size={14} aria-hidden /></Button>}
    </div>
  </div>
}

export function TreeSelect(props: TreeSelectProps) {
  return <HierarchySelect {...props} variant="tree" />
}

export function Cascader(props: CascaderProps) {
  return <HierarchySelect {...props} variant="cascade" />
}

export { TreeSelect as SteadyTreeSelect, Cascader as SteadyCascader }
