import { useState } from 'react'
import { Checkbox, Input, Select } from '../core-entry'
import { SavedViews, type SavedView } from '../primitives/filter-builder'
import { SteadyExampleStage } from './demo-stage'

export function SavedViewsExample() {
  return <SteadyExampleStage id="saved-views"><Example /></SteadyExampleStage>
}

function Example() {
  const [value, setValue] = useState({ search: '研究组', sort: 'desc', showOwner: true })
  const [views, setViews] = useState<SavedView<typeof value>[]>([])
  return <>
    <Input label="搜索团队" value={value.search} onChange={e => setValue({ ...value, search: e.target.value })} />
    <div className="cx-business-line">
      <Select label="排序" value={value.sort} options={[{ value: 'desc', label: '最新优先' }, { value: 'asc', label: '最早优先' }]}
        onChange={sort => setValue({ ...value, sort })} />
      <Checkbox label="显示负责人列" checked={value.showOwner}
        onChange={showOwner => setValue({ ...value, showOwner })} />
    </div>
    <SavedViews value={value} views={views} onViewsChange={setViews} onApply={setValue} />
  </>
}
