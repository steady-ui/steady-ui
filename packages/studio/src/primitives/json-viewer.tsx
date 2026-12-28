import { useSteadyText } from '../tokens/locale'
import { useMemo, useState } from 'react'
import { PrimitiveIcon } from '../tokens/primitive-icons'
import { SteadyButton } from './button'
import { SteadyCopy } from './copy'
import './json-viewer.css'

export type JsonViewerProps = {
  data: unknown
  /** Number of open levels starting with the root. */
  defaultExpandDepth?: number
  className?: string
}

type Expansion = { depth: number; overrides: ReadonlyMap<string, boolean> }
type JsonNodeProps = {
  value: unknown
  name?: string
  path: string
  depth: number
  arrayIndex?: boolean
  ancestors: readonly object[]
  expansion: Expansion
  onToggle: (path: string, open: boolean) => void
}

function stringify(data: unknown, indent?: number) {
  try {
    return JSON.stringify(data, null, indent)
  } catch {
    return undefined
  }
}

function JsonNode({ value, name, path, depth, arrayIndex, ancestors, expansion, onToggle }: JsonNodeProps) {
  const translate = useSteadyText()
  const object = value !== null && typeof value === 'object' ? value : null
  const circular = object !== null && ancestors.includes(object)
  const entries = object && !circular ? Object.entries(object) : []
  const array = Array.isArray(value)
  const openBracket = array ? '[' : '{'
  const closeBracket = array ? ']' : '}'
  const open = expansion.overrides.get(path) ?? depth < expansion.depth
  const key = name === undefined ? null : <><span data-json-type="key">{arrayIndex ? name : JSON.stringify(name)}</span>{': '}</>
  const literal = circular ? translate('[Circular]', '[循环引用]') : object ? openBracket + closeBracket : stringify(value) ?? String(value)

  if (!object || entries.length === 0) {
    return <li><div className="cx-json-tree-line">
      {key}<span data-json-type={value === null ? 'null' : typeof value}>{literal}</span>
    </div></li>
  }

  const lineage = [...ancestors, object]
  return <li>
    <button type="button" className="cx-json-tree-toggle" aria-expanded={open}
      onClick={() => onToggle(path, !open)}>
      <PrimitiveIcon name={open ? 'chevronDown' : 'chevronRight'} size={13} />
      <span>{name === undefined && <span className="cx-json-tree-root-label">{translate('Root', '根节点')} </span>}
        {key}{openBracket}{open ? '' : `…${closeBracket}`}</span>
      {!open && <span className="cx-json-tree-count">{array ? value.length : entries.length} {translate(' items', '项')}</span>}
    </button>
    {open && <>
      <ul role="list">
        {entries.map(([childKey, child]) => {
          const childPath = path + '/' + childKey.replaceAll('~', '~0').replaceAll('/', '~1')
          return <JsonNode key={childKey} name={childKey} arrayIndex={array} value={child} path={childPath}
            depth={depth + 1} ancestors={lineage} expansion={expansion} onToggle={onToggle} />
        })}
      </ul>
      <div className="cx-json-tree-line" aria-hidden="true">{closeBracket}</div>
    </>}
  </li>
}

export function JsonViewer({ data, defaultExpandDepth = 2, className }: JsonViewerProps) {
  const translate = useSteadyText()
  const [expansion, setExpansion] = useState<Expansion>(() => ({ depth: defaultExpandDepth, overrides: new Map() }))
  const json = useMemo(() => stringify(data, 2), [data])

  function toggle(path: string, open: boolean) {
    setExpansion(current => ({ ...current, overrides: new Map(current.overrides).set(path, open) }))
  }

  return <div className={['cx-json-viewer', className].filter(Boolean).join(' ')}>
    <div className="cx-json-viewer-actions" role="group" aria-label={translate('JSON actions', "JSON 查看操作")}>
      <SteadyButton size="compact" tone="ghost"
        onClick={() => setExpansion({ depth: Infinity, overrides: new Map() })}>{translate('Expand all', '全部展开')}</SteadyButton>
      <SteadyButton size="compact" tone="ghost"
        onClick={() => setExpansion({ depth: 0, overrides: new Map() })}>{translate('Collapse all', '全部折叠')}</SteadyButton>
      {json !== undefined && <SteadyCopy text={json} label={translate('Copy JSON', "复制 JSON")} className="cx-json-viewer-copy" />}
    </div>
    <ul className="cx-json-tree" role="list" aria-label={translate('JSON data', "JSON 数据")}>
      <JsonNode value={data} path="" depth={0} ancestors={[]} expansion={expansion} onToggle={toggle} />
    </ul>
  </div>
}

export { JsonViewer as SteadyJsonViewer, type JsonViewerProps as SteadyJsonViewerProps }
