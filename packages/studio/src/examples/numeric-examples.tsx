import { useRef, useState } from 'react'
import { SteadyExampleStage as Stage } from './demo-stage'
import { SteadyButton } from '../primitives/button'
import { NumberInput } from '../primitives/number-input'
import { RangeSlider, type RangeSliderValue } from '../primitives/range-slider'
import { MultiSelect } from '../primitives/combobox'
import { ScatterChart } from '../charts/scatter-chart'
import { Table } from '../primitives/table'
import { valuationGrowth } from './finance-chart-examples-data'
import { reserveSwitchSpace } from '../tokens/switch-space'

const sectors = [...new Set(valuationGrowth.data.map(company => company.sector))]
const options = sectors.map(value => ({ value, label: value }))
const bounds: RangeSliderValue = [
  Math.min(...valuationGrowth.data.map(company => company.pe)),
  Math.max(...valuationGrowth.data.map(company => company.pe)),
]

export function NumberInputExample() {
  return <Stage id="number-input"><NumberInput label="单边费用（bp）" min={0} step={0.1} defaultValue={2} /></Stage>
}

export function ValuationRangeDemo() {
  const [range, setRange] = useState<RangeSliderValue>(bounds)
  const [industries, setIndustries] = useState<string[]>([])
  const region = useRef<HTMLDivElement>(null)
  const visible = valuationGrowth.data.filter(company =>
    (!industries.length || industries.includes(company.sector)) && company.pe >= range[0] && company.pe <= range[1])
  function changeRange(next: RangeSliderValue) {
    reserveSwitchSpace(region.current)
    setRange(next)
  }
  return <div ref={region} data-steady-switch-region="" className="cx-valuation-demo">
    <div className="cx-valuation-filters">
      <MultiSelect label="行业" options={options} value={industries} placeholder={industries.length ? '添加行业' : '全部行业'}
        onChange={next => { reserveSwitchSpace(region.current); setIndustries(next) }} />
      <RangeSlider withInputs label="市盈率" min={bounds[0]} max={bounds[1]} value={range} unit=" 倍" onChange={changeRange} />
      <SteadyButton tone="ghost" disabled={range[0] === bounds[0] && range[1] === bounds[1]}
        onClick={() => changeRange(bounds)}>重置区间</SteadyButton>
    </div>
    <ScatterChart {...valuationGrowth} data={visible} sample />
    <Table caption="估值增长明细" captionHidden data={visible} rowKey={company => company.name}
      emptyText="没有符合条件的公司" columns={[
        { key: 'name', header: '公司', render: company => company.name },
        { key: 'sector', header: '行业', render: company => company.sector },
        { key: 'pe', header: '市盈率', align: 'end', render: company => company.pe + ' 倍' },
        { key: 'growth', header: '营收增长率', align: 'end', render: company => company.growth + '%' },
      ]} />
  </div>
}

export function RangeSliderExample() {
  return <Stage id="range-slider"><ValuationRangeDemo /></Stage>
}
