import { useSteadyText } from '../../tokens/locale'
import { ArrowUpRight, ExternalLink, FileSearch, Globe, Search } from 'lucide-react'
import { SteadyDisclosure } from '../../primitives/disclosure'
import type { AgentToolBlock, AgentWebSearchEntry, AgentWebSearchSource } from './types'
import './web-search.css'

export type SteadyAgentWebSearchProps = {
  entries: readonly AgentWebSearchEntry[]
  searching?: boolean
  title?: string
  defaultOpen?: boolean
  className?: string
}

export function sanitizeWebUrl(value?: string): URL | undefined {
  if (!value) return undefined
  try {
    const url = new URL(value.trim())
    return url.protocol === 'https:' || url.protocol === 'http:' ? url : undefined
  } catch {
    return undefined
  }
}

function hostOf(url: string, explicitDomain?: string) {
  if (explicitDomain?.trim()) return explicitDomain.trim().replace(/^www\./, '')
  return sanitizeWebUrl(url)?.hostname.replace(/^www\./, '') ?? ''
}

export function deduplicateWebSources(sources: readonly AgentWebSearchSource[]): AgentWebSearchSource[] {
  const seen = new Set<string>()
  const out: AgentWebSearchSource[] = []
  for (const source of sources) {
    const key = (sanitizeWebUrl(source.url)?.href ?? source.url.trim()).toLowerCase()
    if (!key || seen.has(key)) continue
    seen.add(key)
    out.push(source)
  }
  return out
}

function parseSourcesArray(raw: unknown): AgentWebSearchSource[] {
  if (!Array.isArray(raw)) return []
  const list: AgentWebSearchSource[] = []
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i]
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue
    const rec = item as Record<string, unknown>
    const url = typeof rec.url === 'string'
      ? rec.url
      : typeof rec.href === 'string'
        ? rec.href
        : typeof rec.link === 'string'
          ? rec.link
          : ''
    if (!url.trim()) continue
    const title = (typeof rec.title === 'string' && rec.title.trim())
      || (typeof rec.name === 'string' && rec.name.trim())
      || hostOf(url)
      || url
    const note = typeof rec.note === 'string'
      ? rec.note
      : typeof rec.snippet === 'string'
        ? rec.snippet
        : typeof rec.summary === 'string'
          ? rec.summary
          : typeof rec.description === 'string'
            ? rec.description
            : undefined
    const domain = typeof rec.domain === 'string' ? rec.domain : undefined
    const id = typeof rec.id === 'string' ? rec.id : `src-${i}`
    list.push({ id, title, url, note, domain })
  }
  return deduplicateWebSources(list)
}

export function extractAgentWebSources(tool: AgentToolBlock): AgentWebSearchSource[] {
  if (tool.searchEntries?.length) {
    return deduplicateWebSources(tool.searchEntries.flatMap(entry => entry.sources ?? []))
  }
  if (tool.sources?.length) {
    return deduplicateWebSources(tool.sources)
  }
  const rawResult = tool.result ?? tool.args?.result ?? tool.args?.results ?? tool.args?.output
  if (rawResult?.trim()) {
    const fenced = rawResult.trim().match(/^(`{3,}|~{3,})\s*(?:json)?[ \t]*\r?\n([\s\S]*?)\r?\n\1$/i)
    try {
      const parsed = JSON.parse(fenced?.[2] ?? rawResult) as unknown
      if (Array.isArray(parsed)) return parseSourcesArray(parsed)
      if (parsed && typeof parsed === 'object') {
        const rec = parsed as Record<string, unknown>
        const nested = parseSourcesArray(rec.sources ?? rec.results ?? rec.citations ?? rec.items ?? rec.pages)
        if (nested.length) return nested
      }
    } catch {
      // Fallback to raw result rendering when not structured JSON.
    }
  }
  return []
}

export function AgentWebDomainStack({ sources }: { sources: readonly AgentWebSearchSource[] }) {
  const domains = Array.from(new Set(sources.map(source => hostOf(source.url, source.domain)).filter(Boolean)))
  if (!domains.length) return null
  return (
    <span className="cx-web-domain-stack" aria-label={domains.join(', ')}>
      {domains.slice(0, 3).map((domain, index) => (
        <span key={domain} className="cx-web-domain-chip" data-tone={index % 4} aria-hidden="true">
          {domain.slice(0, 1).toUpperCase()}
        </span>
      ))}
    </span>
  )
}

export function AgentWebSourceList({ sources }: { sources: readonly AgentWebSearchSource[] }) {
  const unique = deduplicateWebSources(sources)
  if (!unique.length) return null
  return (
    <ul className="cx-web-sources">
      {unique.map((source, index) => {
        const safeUrl = sanitizeWebUrl(source.url)
        const host = hostOf(source.url, source.domain)
        return (
          <li key={source.id ?? `${source.url}-${index}`} className="cx-web-source-item">
            <Globe size={13} className="cx-web-source-icon" aria-hidden="true" />
            <div className="cx-web-source-body">
              {safeUrl ? (
                <a href={safeUrl.href} target="_blank" rel="noreferrer noopener" className="cx-web-source-link">
                  <span>{source.title}</span>
                  <ExternalLink size={11} aria-hidden="true" />
                </a>
              ) : (
                <span className="cx-web-source-title">{source.title}</span>
              )}
              {(host || source.note) && (
                <span className="cx-web-source-meta">
                  {host}{host && source.note ? ' · ' : ''}{source.note}
                </span>
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

const zhEntryLabels: Record<AgentWebSearchEntry['type'], string> = {
  query: '查询',
  page: '访问页面',
  sources: '引用来源',
}
const enEntryLabels: Record<AgentWebSearchEntry['type'], string> = {
  query: 'Search',
  page: 'Open page',
  sources: 'Sources',
}

function EntryIcon({ type }: { type: AgentWebSearchEntry['type'] }) {
  switch (type) {
    case 'query': return <Search size={13} aria-hidden="true" />
    case 'page': return <ArrowUpRight size={13} aria-hidden="true" />
    case 'sources': return <FileSearch size={13} aria-hidden="true" />
  }
}

export function SteadyAgentWebSearch(inputProps: SteadyAgentWebSearchProps) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const entryLabels = isEnglish ? enEntryLabels : zhEntryLabels
  const {
  entries,
  searching = false,
  title = translate('Web search', '网页搜索'),
  defaultOpen = false,
  className = '',
} = inputProps
  const allSources = deduplicateWebSources(entries.flatMap(entry => entry.sources ?? []))
  const badge = searching ? translate('Searching', '搜索中') : allSources.length ? translate("{length} sources", "{length} 个来源", { length: allSources.length }) : undefined

  return (
    <section className={['cx-web-search', className].filter(Boolean).join(' ')} aria-label={title}>
      <header className="cx-web-search-header">
        <span className="cx-web-search-title-wrap">
          <Globe size={14} aria-hidden="true" />
          <strong className="cx-web-search-title">{title}</strong>
        </span>
        <span className="cx-web-search-header-meta">
          {allSources.length > 0 && <AgentWebDomainStack sources={allSources} />}
          {badge && (
            <span className="cx-web-search-badge" data-searching={searching || undefined}>
              {badge}
            </span>
          )}
        </span>
      </header>
      {entries.length === 0 ? (
        <p className="cx-web-search-empty">{searching ? translate('Preparing search queries…', '正在整理搜索查询…') : translate('No search history.', '暂无搜索记录。')}</p>
      ) : (
        <div className="cx-web-search-entries">
          {entries.map(entry => {
            const sources = deduplicateWebSources(entry.sources ?? [])
            const meta = (
              <span className="cx-web-entry-meta">
                {sources.length > 0 && <AgentWebDomainStack sources={sources} />}
                <span>{entryLabels[entry.type]}</span>
              </span>
            )
            if (sources.length > 0) {
              return (
                <SteadyDisclosure
                  key={entry.id}
                  tone="subtle"
                  defaultOpen={defaultOpen}
                  summary={
                    <span className="cx-web-entry-summary">
                      <EntryIcon type={entry.type} />
                      <span className="cx-web-entry-label">{entry.label}</span>
                    </span>
                  }
                  badge={meta}
                >
                  <AgentWebSourceList sources={sources} />
                </SteadyDisclosure>
              )
            }
            return (
              <div key={entry.id} className="cx-web-entry-static">
                <span className="cx-web-entry-summary">
                  <EntryIcon type={entry.type} />
                  <span className="cx-web-entry-label">{entry.label}</span>
                </span>
                {meta}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}

export { SteadyAgentWebSearch as AgentWebSearch, type SteadyAgentWebSearchProps as AgentWebSearchProps }
