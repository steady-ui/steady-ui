import { useState } from 'react'
import { FilterBuilder } from '../primitives/filter-builder'
import { matchesFilter, type FilterGroup } from '../primitives/filter-rules'
import { SteadyExampleStage } from './demo-stage'

export function FilterBuilderExample() {
  return <SteadyExampleStage id="filter-builder"><Example /></SteadyExampleStage>
}

function Example() {
  const [filter, setFilter] = useState<FilterGroup>({ logic: 'and', children: [
    { field: 'count', operator: 'gt', value: '5' },
  ] })
  const rows = [{ team: '平台组', count: 4 }, { team: '研究组', count: 8 }]
  const result = rows.filter(row => matchesFilter(row, filter))
  return <>
    <FilterBuilder value={filter} onChange={setFilter}
      fields={[{ key: 'team', label: '团队' }, { key: 'count', label: '任务数', type: 'number' }]} />
    <output>{result.map(r => r.team).join('、') || '无匹配结果'}</output>
  </>
}
