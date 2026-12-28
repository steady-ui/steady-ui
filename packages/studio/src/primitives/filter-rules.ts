export type FilterOperator = 'eq' | 'ne' | 'contains' | 'gt' | 'lt'
export type FilterRule = { field: string; operator: FilterOperator; value: string }
export type FilterGroup = { logic: 'and' | 'or'; children: readonly (FilterRule | FilterGroup)[] }

/** Blank rules are drafts. An entirely empty filter includes every row. */
export function matchesFilter<T extends object>(row: T, group: FilterGroup): boolean {
  function match(node: FilterGroup | FilterRule): boolean | undefined {
    if ('logic' in node) {
      let any = false
      for (const child of node.children) {
        const result = match(child)
        if (result === undefined) continue
        any = true
        if (node.logic === 'and' && !result) return false
        if (node.logic === 'or' && result) return true
      }
      return any ? node.logic === 'and' : undefined
    }
    const query = node.value.trim()
    if (!query) return undefined
    if (!Object.hasOwn(row, node.field)) return false
    const raw = row[node.field as keyof T]
    if (raw == null) return false
    const actual = String(raw).trim()
    if (node.operator === 'contains') return actual.toLowerCase().includes(query.toLowerCase())
    if (node.operator === 'eq') return actual === query
    if (node.operator === 'ne') return actual !== query
    if (!actual || !Number.isFinite(Number(actual)) || !Number.isFinite(Number(query))) return false
    return node.operator === 'gt' ? Number(actual) > Number(query) : Number(actual) < Number(query)
  }
  return match(group) ?? true
}
export { matchesFilter as steadyMatchesFilter }
export type { FilterOperator as SteadyFilterOperator, FilterGroup as SteadyFilterGroup, FilterRule as SteadyFilterRule }
