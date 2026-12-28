import { useState } from 'react'
import { Checkbox } from '../core-entry'
import { SearchFilterBar } from '../primitives/filter-builder'
import { SteadyExampleStage } from './demo-stage'

export function SearchFilterBarExample() {
  return <SteadyExampleStage id="search-filter-bar"><Example /></SteadyExampleStage>
}

function Example() {
  const [search, setSearch] = useState('')
  const [archived, setArchived] = useState(false)
  return <SearchFilterBar value={search} onChange={setSearch} onReset={() => { setSearch(''); setArchived(false) }}>
    <Checkbox label="包含归档" checked={archived} onChange={setArchived} />
  </SearchFilterBar>
}
