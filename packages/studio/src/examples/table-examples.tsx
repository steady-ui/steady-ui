import { useState, type Key } from 'react'
import { SteadyExampleStage as Stage } from './demo-stage'
import { Table } from '../primitives/table'
import { DataTable } from '../primitives/data-table'
import { Pagination } from '../primitives/pagination'
import { SteadyActionBar } from '../primitives/action-bar'
import { SteadyButton, SteadyCheckbox, SteadySearchField } from '../primitives/forms'
import { Drawer } from '../primitives/drawer'
import { SteadyMenu } from '../primitives/overlays'
import { Card } from '../primitives/studio-layout'
import { sampleAccounts } from '../blocks/investment-sample'
import { numberText } from '../charts/finance-chart'

const snapshots = sampleAccounts[0].snapshots
const positions = snapshots.at(-1)?.positions ?? []
const executions = snapshots.flatMap(snapshot =>
  snapshot.trades.map(trade => ({ ...trade, day: snapshot.day }))
).sort((a, b) => b.day.localeCompare(a.day) || b.time.localeCompare(a.time))

export function TableExample() {
  const [descending, setDescending] = useState(true)
  const ordered = [...positions].sort((a, b) => {
    if (a.value === null) return b.value === null ? 0 : 1
    if (b.value === null) return -1
    return descending ? b.value - a.value : a.value - b.value
  })
  return <Stage id="table">
    <Table caption="持仓明细" data={ordered} rowKey={p => p.account + '/' + p.symbol} groupBy={p => p.account}
      columns={[
        { key: 'stock', header: '标的', render: p => p.name + ' · ' + p.symbol },
        { key: 'quantity', header: '持仓数量', render: p => numberText(p.quantity), align: 'end' },
        { key: 'value', header: '持仓市值', render: p => numberText(p.value) + ' ' + (p.currency ?? sampleAccounts[0].currency), align: 'end',
          sortDirection: descending ? 'descending' : 'ascending', onSort: () => setDescending(!descending) },
      ]} />
  </Stage>
}

const candidates = Array.from({ length: 60 }, (_, i) => ({
  id: i + 1, name: '策略 ' + String(i + 1).padStart(5, '0'),
  market: i % 3 === 0 ? 'ETF' : 'A 股', trades: (i * 17) % 803, score: (i * 37) % 101,
}))

const initialFilter = { query: '', etfOnly: false }
const pageSize = 12

export function DataTableExample() {
  const [filter, setFilter] = useState(initialFilter)
  const [draft, setDraft] = useState(initialFilter)
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState(1)
  const [selected, select] = useState<Key[]>([])
  const [marked, setMarked] = useState<ReadonlySet<Key>>(new Set())
  const rows = candidates.filter(row => row.name.includes(filter.query.trim()) && (!filter.etfOnly || row.market === 'ETF'))
  const mark = (keys: readonly Key[]) => setMarked(previous => new Set([...previous, ...keys]))
  return <Stage id="data-table">
    <Card padding="none"><DataTable caption="策略清单" data={rows.slice((page - 1) * pageSize, page * pageSize)}
      rowKey={row => row.id} maxHeight={240} density="compact"
      selectedRowKeys={selected} onSelectedRowKeysChange={select} selectionLabel={row => `选择 ${row.name}`}
      toolbar={<Drawer title="筛选策略" description="应用后更新策略清单。" open={open}
        onOpenChange={next => { if (next) setDraft(filter); setOpen(next) }}
        trigger={<SteadyButton size="compact">筛选</SteadyButton>}
        footer={<>
          <SteadyButton tone="ghost" onClick={() => setDraft(initialFilter)}>重置</SteadyButton>
          <SteadyButton tone="outline" onClick={() => setOpen(false)}>取消</SteadyButton>
          <SteadyButton onClick={() => { setFilter(draft); setPage(1); setOpen(false) }}>应用</SteadyButton>
        </>}>
        <SteadySearchField label="策略名称" value={draft.query} onChange={query => setDraft({ ...draft, query })} />
        <SteadyCheckbox label="仅 ETF" checked={draft.etfOnly} onChange={etfOnly => setDraft({ ...draft, etfOnly })} />
      </Drawer>}
      footer={<>
        <span>共 {rows.length} 条</span>
        <Pagination total={Math.ceil(rows.length / pageSize)} value={page} onChange={setPage} />
        <SteadyActionBar open={selected.length > 0} count={selected.length} onClear={() => select([])}
          actions={<SteadyButton size="compact" onClick={() => { mark(selected); select([]) }}>批量标记</SteadyButton>} />
      </>}
      columns={[
        { key: 'name', header: '策略', render: row => row.name },
        { key: 'market', header: '市场', render: row => row.market },
        { key: 'score', header: '评分', align: 'end', render: row => row.score },
        { key: 'action', header: '操作', width: 108, render: row =>
          <SteadyMenu label={`操作 ${row.name}`} trigger={<SteadyButton size="compact" aria-label={`操作 ${row.name}`}>操作</SteadyButton>}
            groups={[{ items: [{ id: 'mark', label: marked.has(row.id) ? '已标记' : '标记', disabled: marked.has(row.id) }] }]}
            onAction={() => mark([row.id])} /> },
      ]} /></Card>
  </Stage>
}

export function PaginationExample() {
  const [page, setPage] = useState(1)
  const pageSize = 3
  return <Stage id="pagination">
    <Table caption="成交记录" data={executions.slice((page - 1) * pageSize, page * pageSize)}
      rowKey={trade => trade.day + '/' + trade.id}
      columns={[
        { key: 'date', header: '成交时间', render: trade => trade.time },
        { key: 'stock', header: '标的', render: trade => trade.name ?? trade.symbol },
        { key: 'side', header: '方向', render: trade => trade.side },
        { key: 'quantity', header: '成交数量', render: trade => numberText(trade.quantity), align: 'end' },
      ]} />
    <Pagination label="成交记录分页" total={Math.ceil(executions.length / pageSize)} value={page} onChange={setPage} />
  </Stage>
}
