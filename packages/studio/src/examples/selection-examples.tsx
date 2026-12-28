import { useState } from 'react'
import { Combobox, MultiSelect } from '../primitives/combobox'
import { Table } from '../primitives/table'
import { SteadyExampleStage as Stage } from './demo-stage'
import { valuationGrowth } from './finance-chart-examples-data'
import { sampleStrategies } from '../blocks/investment-sample'
import { numberText } from '../charts/finance-chart'

const strategies = sampleStrategies.map(s => ({ value: s.id, label: s.config.name }))
const sectors = Array.from(new Set(valuationGrowth.data.map(s => s.sector)), sector => ({ value: sector, label: sector }))

export function ComboboxExample() {
  const [id, setId] = useState<string | null>(null)
  const strategy = sampleStrategies.find(s => s.id === id)
  return <Stage id="combobox">
    <Combobox label="查找策略" options={strategies} value={id} onChange={setId} placeholder="输入策略名称" />
    {strategy && <p>{strategy.config.name} · {strategy.config.market} · 每 {strategy.config.rebalanceDays} 日调仓</p>}
  </Stage>
}

export function MultiSelectExample() {
  const [ids, setIds] = useState<string[]>(['quality'])
  const [industries, setIndustries] = useState<string[]>(['软件'])
  return <Stage id="multi-select">
    <section>
      <MultiSelect label="比较策略" options={strategies} value={ids} onChange={setIds} />
      <Table caption="策略比较" captionHidden data={sampleStrategies.filter(s => ids.includes(s.id))}
        rowKey={s => s.id} emptyText="请选择要比较的策略" columns={[
          { key: 'name', header: '策略', render: s => s.config.name },
          { key: 'annual', header: '年化收益率', align: 'end', render: s => numberText(s.metrics?.annual) + '%' },
          { key: 'drawdown', header: '最大回撤', align: 'end', render: s => numberText(s.metrics?.drawdown) + '%' },
        ]} />
    </section>
    <section>
      <MultiSelect label="行业筛选" options={sectors} value={industries} onChange={setIndustries} />
      <Table caption="估值与增长" captionHidden data={valuationGrowth.data.filter(s => !industries.length || industries.includes(s.sector))}
        rowKey={s => s.name} columns={[
          { key: 'name', header: '公司', render: s => s.name },
          { key: 'sector', header: '行业', render: s => s.sector },
          { key: 'pe', header: '市盈率', align: 'end', render: s => s.pe + ' 倍' },
          { key: 'growth', header: '营收增长率', align: 'end', render: s => s.growth + '%' },
        ]} />
    </section>
  </Stage>
}
