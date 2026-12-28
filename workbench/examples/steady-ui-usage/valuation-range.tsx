import { useState } from 'react'
import { Button, MultiSelect, RangeSlider, ScatterChart, Table, Theme, type RangeSliderValue } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const companies = [
  { name: '星河软件', sector: '软件', pe: 38, growth: 26 },
  { name: '远山数据', sector: '软件', pe: 28, growth: 19 },
  { name: '东港精工', sector: '制造', pe: 17, growth: 9 },
]
const sectors = ['软件', '制造'].map(value => ({ value, label: value }))
const fullRange: RangeSliderValue = [0, 40]

export default function Example() {
  const [range, setRange] = useState<RangeSliderValue>(fullRange)
  const [industries, setIndustries] = useState<string[]>([])
  const data = companies.filter(row => row.pe >= range[0] && row.pe <= range[1]
    && (!industries.length || industries.includes(row.sector)))

  return <Theme windowType="browser">
    <MultiSelect label="行业" options={sectors} value={industries} onChange={setIndustries} />
    <RangeSlider withInputs label="市盈率" value={range} min={0} max={40} onChange={setRange} unit=" 倍" />
    <Button onClick={() => setRange(fullRange)}>重置区间</Button>
    <ScatterChart title="估值与增长" data={data} groupKey="sector" labelKey="name"
      xAxis={{ key: 'pe', label: '市盈率', unit: '倍' }} yAxis={{ key: 'growth', label: '营收增长率', unit: '%' }} />
    <Table caption="估值增长明细" captionHidden data={data} rowKey={row => row.name} columns={[
      { key: 'name', header: '公司', render: row => row.name },
      { key: 'pe', header: '市盈率', render: row => row.pe + ' 倍' },
      { key: 'growth', header: '营收增长率', render: row => row.growth + '%' },
    ]} />
  </Theme>
}
