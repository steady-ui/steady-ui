import { useId, useState, type ReactNode } from 'react'
import { SteadyInput, SteadyOptionMenu, SteadySearchField, SteadyButton } from './forms'
import { SteadyFilterBar } from './studio-layout'
import { useSteadyConfig } from '../tokens/provider'
import type { FilterGroup, FilterRule, FilterOperator } from './filter-rules'
import './business-line.css'
import './business.css'

export type FilterField = { key: string; label: string; type?: 'text' | 'number' }
export type FilterBuilderProps = {
  fields: readonly FilterField[]
  value: FilterGroup
  onChange: (value: FilterGroup) => void
  maxDepth?: number
  disabled?: boolean
}

export function SteadyFilterBuilder({ fields, value, onChange, disabled, maxDepth = 3 }: FilterBuilderProps) {
  const { messages: t } = useSteadyConfig()
  const choices = fields.map(({ key, label }) => ({ value: key, label }))
  function rule(field: FilterField): FilterRule {
    return { field: field.key, operator: field.type === 'number' ? 'eq' : 'contains', value: '' }
  }
  function group(node: FilterGroup, change: (next: FilterGroup) => void, depth: number, remove?: () => void) {
    function add(item: FilterRule | FilterGroup) { change({ ...node, children: [...node.children, item] }) }
    return <div className="cx-query-group" role="group" aria-label={t.filters}>
      <div className="cx-business-line">
        <SteadyOptionMenu label={t.logic} disabled={disabled} value={node.logic}
          options={[{ label: t.all, value: 'and' }, { label: t.any, value: 'or' }]}
          onChange={logic => change({ ...node, logic: logic as FilterGroup['logic'] })} />
        <SteadyButton size="toolbar" tone="ghost" disabled={disabled || !fields.length}
          onClick={() => add(rule(fields[0]))}>{t.rule}</SteadyButton>
        {depth < maxDepth && <SteadyButton size="toolbar" tone="ghost" disabled={disabled || !fields.length}
          onClick={() => add({ logic: 'or', children: [rule(fields[0])] })}>{t.group}</SteadyButton>}
        {remove && <SteadyButton size="toolbar" disabled={disabled} tone="ghost" onClick={remove}>{t.remove}</SteadyButton>}
      </div>
      {node.children.map((item, index) => {
        const replace = (next: FilterRule | FilterGroup) => change({ ...node, children: node.children.map((child, i) => i === index ? next : child) })
        const drop = () => change({ ...node, children: node.children.filter((_, i) => i !== index) })
        if ('logic' in item) return <div key={index}>{group(item, replace, depth + 1, drop)}</div>
        const numeric = fields.find(f => f.key === item.field)?.type === 'number'
        const ops: FilterOperator[] = numeric ? ['eq', 'ne', 'gt', 'lt'] : ['contains', 'eq', 'ne']
        return <div className="cx-query-rule" key={index}>
          <SteadyOptionMenu label={t.field} disabled={disabled} value={item.field} options={choices}
            onChange={key => replace(rule(fields.find(f => f.key === key)!))} />
          <SteadyOptionMenu label={t.operator} disabled={disabled} value={item.operator}
            options={ops.map(value => ({ value, label: t[value] }))}
            onChange={operator => replace({ ...item, operator: operator as FilterOperator })} />
          <SteadyInput aria-label={t.value} placeholder={t.value} inputMode={numeric ? 'decimal' : 'text'}
            value={item.value} disabled={disabled} onChange={e => replace({ ...item, value: e.currentTarget.value })} />
          <SteadyButton size="toolbar" disabled={disabled} tone="ghost" onClick={drop}>{t.remove}</SteadyButton>
        </div>
      })}
    </div>
  }
  return <div className="cx-query">{group(value, onChange, 1)}</div>
}

export type SavedView<T> = { id: string; name: string; value: T }
export type SavedViewsProps<T> = {
  views: readonly SavedView<T>[]
  value: T
  onViewsChange: (views: SavedView<T>[]) => void
  onApply: (value: T, id: string) => void
}

/** The host owns persistence. Values must be structured-cloneable snapshots. */
export function SteadySavedViews<T>({ views, value, onViewsChange, onApply }: SavedViewsProps<T>) {
  const { messages: t } = useSteadyConfig()
  const [id, setId] = useState('')
  const [name, setName] = useState('')
  const [creating, setCreating] = useState(false)
  const [removing, setRemoving] = useState(false)
  const selected = views.find(view => view.id === id)
  const duplicate = views.some(view => view.name === name.trim())
  const input = useId()
  function save() {
    if (duplicate || !name.trim()) return
    const next = { id: crypto.randomUUID(), name: name.trim(), value: structuredClone(value) }
    onViewsChange([...views, next])
    setId(next.id)
    setCreating(false)
  }
  if (creating) return <div className="cx-business-line">
    <SteadyInput autoFocus id={input} aria-label={t.name} placeholder={t.name} value={name} error={duplicate ? t.duplicate : undefined}
      onChange={e => setName(e.target.value)} onKeyDown={e => {
        if (e.nativeEvent.isComposing) return
        if (e.key === 'Enter') { e.preventDefault(); save() }
        if (e.key === 'Escape') { e.stopPropagation(); setCreating(false) }
      }} />
    <SteadyButton disabled={!name.trim() || duplicate} onClick={save}>{t.save}</SteadyButton>
    <SteadyButton tone="ghost" onClick={() => setCreating(false)}>{t.cancel}</SteadyButton>
  </div>
  return <div className="cx-business-line" role="group" aria-label={t.views}>
    {!!views.length && <SteadyOptionMenu label={t.views} value={selected?.id ?? ''} disabled={removing}
      options={views.map(view => ({ value: view.id, label: view.name }))}
      onChange={key => { setId(key); onApply(structuredClone(views.find(v => v.id === key)!.value), key) }} />}
    {removing && selected ? <>
      <SteadyButton tone="danger" onClick={() => {
        onViewsChange(views.filter(v => v.id !== id)); setId(''); setRemoving(false)
      }}>{t.remove} {selected.name}</SteadyButton>
      <SteadyButton tone="ghost" onClick={() => setRemoving(false)}>{t.cancel}</SteadyButton>
    </> : <>
      <SteadyButton onClick={() => { setName(''); setCreating(true) }}>{t.save}</SteadyButton>
      {selected && <>
        <SteadyButton tone="ghost" onClick={() => onApply(structuredClone(selected.value), id)}>{t.apply}</SteadyButton>
        <SteadyButton tone="ghost" onClick={() => onViewsChange(views.map(view => view.id === id
          ? { ...view, value: structuredClone(value) } : view))}>{t.overwrite}</SteadyButton>
        <SteadyButton tone="ghost" onClick={() => setRemoving(true)}>{t.remove}</SteadyButton>
      </>}
    </>}
  </div>
}

export type SearchFilterBarProps = {
  value: string
  onChange: (text: string) => void
  onReset?: () => void
  children?: ReactNode
  placeholder?: string
}
export function SteadySearchFilterBar({ value, onChange, onReset, children, placeholder }: SearchFilterBarProps) {
  const { messages: t } = useSteadyConfig()
  return <SteadyFilterBar aria-label={t.filters} actions={onReset && <SteadyButton tone="ghost" onClick={onReset}>{t.reset}</SteadyButton>}>
    <SteadySearchField value={value} onChange={onChange} placeholder={placeholder ?? t.search} />{children}
  </SteadyFilterBar>
}

export { SteadyFilterBuilder as FilterBuilder, SteadySavedViews as SavedViews, SteadySearchFilterBar as SearchFilterBar }
export type { FilterBuilderProps as SteadyFilterBuilderProps, FilterField as SteadyFilterField, SavedViewsProps as SteadySavedViewsProps,
  SavedView as SteadySavedView, SearchFilterBarProps as SteadySearchFilterBarProps }
