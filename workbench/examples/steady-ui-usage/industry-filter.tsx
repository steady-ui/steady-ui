import { useState } from 'react'
import { MultiSelect, Table, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const stocks = [
  { name: '星河软件', sector: '软件', growth: 26 },
  { name: '东港精工', sector: '制造', growth: 9 },
  { name: '北辰装备', sector: '制造', growth: -5 },
]
const options = ['软件', '制造'].map(label => ({ label, value: label }))

export default function Example() {
  const [sectors, setSectors] = useState<string[]>(['软件'])
  const visible = stocks.filter(stock => !sectors.length || sectors.includes(stock.sector))
  return <Theme windowType="browser">
    <MultiSelect label="行业筛选" options={options} value={sectors} onChange={setSectors} />
    <Table caption="营收增长" captionHidden data={visible} rowKey={stock => stock.name} columns={[
      { key: 'name', header: '公司', render: stock => stock.name },
      { key: 'industry', header: '行业', render: stock => stock.sector },
      { key: 'growth', header: '增长率', render: stock => stock.growth + '%', align: 'end' },
    ]} />
  </Theme>
}
