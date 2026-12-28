import { useState } from 'react'
import { DataGrid, Theme, type DataGridColumn } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

type BudgetRow = {
  id: string
  item: string
  owner: string
  status: string
  budget: number
  spent: number
}

const initialRows: BudgetRow[] = [
  { id: 'b1', item: '行情数据订阅', owner: '投研组', status: '执行中', budget: 48000, spent: 31200 },
  { id: 'b2', item: 'GPU 算力节点', owner: '模型组', status: '已审批', budget: 120000, spent: 84500 },
  { id: 'b3', item: '回测存储归档', owner: '平台组', status: '待核对', budget: 26000, spent: 19400 },
  { id: 'b4', item: '因子研究外采', owner: '投研组', status: '执行中', budget: 35000, spent: 22000 },
]

const columns: readonly DataGridColumn<BudgetRow>[] = [
  { key: 'item', header: '预算项', width: 170, summary: 'count', formatSummary: n => `${n} 项` },
  { key: 'owner', header: '负责团队', width: 120, type: 'select', options: ['投研组', '模型组', '平台组'], filterable: true },
  { key: 'status', header: '状态', width: 110, type: 'select', options: ['待核对', '已审批', '执行中'], filterable: true },
  { key: 'budget', header: '预算 (元)', width: 130, type: 'number', min: 0, summary: 'sum', format: v => `¥${Number(v).toLocaleString('zh-CN')}`, formatSummary: n => `¥${n.toLocaleString('zh-CN')}` },
  { key: 'spent', header: '已支出 (元)', width: 130, type: 'number', min: 0, summary: 'average', format: v => `¥${Number(v).toLocaleString('zh-CN')}`, formatSummary: n => `¥${Math.round(n).toLocaleString('zh-CN')}` },
]

export default function Example() {
  const [rows, setRows] = useState(initialRows)
  const theme = typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  return (
    <Theme theme={theme} style={{ padding: 12, background: 'var(--cx-workspace-surface)' }}>
      <DataGrid
        label="季度研发预算网格"
        data={rows}
        columns={columns}
        getRowId={row => row.id}
        onDataChange={setRows}
        height={280}
        exportFileName="budget-grid.csv"
      />
    </Theme>
  )
}
