import { useMemo, useState, type Key } from 'react'
import { ActionBar, Button, Card, Checkbox, DataTable, Drawer, Menu, PageHeader, PageShell, Pagination, SearchField, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const records = Array.from({ length: 50000 }, (_, i) => ({
  id: i + 1, name: '策略 ' + String(i + 1).padStart(5, '0'),
  market: i % 3 === 0 ? 'ETF' : 'A 股', trades: (i * 17) % 803, score: (i * 37) % 101,
}))

function LargeTableExample() {
  const [query, setQuery] = useState('')
  const [selected, select] = useState(1)
  const [descending, setDescending] = useState<boolean | null>(null)
  const [keys, setKeys] = useState(['name', 'market', 'trades', 'score', 'action'])
  const [saved, setSaved] = useState<number | null>(null)
  const rows = useMemo(() => {
    const result = records.filter(row => row.name.includes(query.trim()))
    if (descending !== null) result.sort((a, b) => descending ? b.score - a.score : a.score - b.score)
    return result
  }, [query, descending])

  return <Theme windowType="browser">
    <PageShell header={<PageHeader title="策略研究" />}>
      <Card padding="none" footer={<output>当前选择 {records[selected - 1].name}</output>}>
        <DataTable
          caption="策略筛选结果"
          toolbar={<SearchField label="搜索策略" placeholder="按策略编号筛选" value={query} onChange={setQuery} />}
          data={rows}
          rowKey={row => row.id}
          selectedRowKey={selected}
          onRowClick={row => select(row.id)}
          columnKeys={keys}
          onColumnKeysChange={setKeys}
          emptyText="未找到匹配策略"
          columns={[
            { key: 'name', header: '策略', render: row => row.name },
            { key: 'market', header: '市场', render: row => row.market, width: 100 },
            { key: 'trades', header: '交易笔数', align: 'end', render: row => row.trades },
            { key: 'score', header: '评分', align: 'end', render: row => row.score,
              onSort: () => setDescending(!descending),
              sortDirection: descending === null ? undefined : descending ? 'descending' : 'ascending' },
            { key: 'action', header: '操作', width: 108, render: row =>
              <Button size="compact" onClick={() => setSaved(row.id)}>{saved === row.id ? '已标记' : '标记'}</Button> },
          ]}
        />
      </Card>
    </PageShell>
  </Theme>
}

const initialFilter = { query: '', etfOnly: false }
const pageSize = 12

function BusinessTableExample() {
  const [filter, setFilter] = useState(initialFilter)
  const [draft, setDraft] = useState(initialFilter)
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState(1)
  const [selection, setSelection] = useState<Key[]>([])
  const [marked, setMarked] = useState<ReadonlySet<Key>>(new Set())
  const [active, setActive] = useState<Key | null>(null)
  const rows = useMemo(() => records.slice(0, 60).filter(row => row.name.includes(filter.query.trim()) &&
    (!filter.etfOnly || row.market === 'ETF')), [filter])
  const mark = (keys: readonly Key[]) => setMarked(previous => new Set([...previous, ...keys]))
  return <Theme windowType="browser" theme={matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'}>
    <PageShell header={<PageHeader title="策略研究" />}>
      <Card padding="none">
        <DataTable caption="策略清单" density="compact" maxHeight={240}
          data={rows.slice((page - 1) * pageSize, page * pageSize)} rowKey={row => row.id}
          selectedRowKey={active} onRowClick={row => setActive(row.id)}
          selectedRowKeys={selection} onSelectedRowKeysChange={setSelection} selectionLabel={row => `选择 ${row.name}`}
          toolbar={<Drawer title="筛选策略" description="应用后更新策略清单。" open={open}
            onOpenChange={next => { if (next) setDraft(filter); setOpen(next) }}
            trigger={<Button size="compact">筛选</Button>}
            footer={<>
              <Button tone="ghost" onClick={() => setDraft(initialFilter)}>重置</Button>
              <Button tone="outline" onClick={() => setOpen(false)}>取消</Button>
              <Button onClick={() => { setFilter(draft); setPage(1); setOpen(false) }}>应用</Button>
            </>}>
            <SearchField label="策略名称" value={draft.query} onChange={query => setDraft({ ...draft, query })} />
            <Checkbox label="仅 ETF" checked={draft.etfOnly} onChange={etfOnly => setDraft({ ...draft, etfOnly })} />
          </Drawer>}
          footer={<>
            <span>共 {rows.length} 条</span>
            <Pagination total={Math.ceil(rows.length / pageSize)} value={page} onChange={setPage} />
            <ActionBar open={selection.length > 0} count={selection.length} onClear={() => setSelection([])}
              actions={<Button size="compact" onClick={() => { mark(selection); setSelection([]) }}>批量标记</Button>} />
          </>}
          columns={[
            { key: 'name', header: '策略', render: row => row.name },
            { key: 'market', header: '市场', width: 100, render: row => row.market },
            { key: 'score', header: '评分', align: 'end', render: row => row.score },
            { key: 'action', header: '操作', width: 108, render: row =>
              <Menu label={`操作 ${row.name}`} trigger={<Button size="compact" aria-label={`操作 ${row.name}`}>操作</Button>}
                groups={[{ items: [{ id: 'mark', label: marked.has(row.id) ? '已标记' : '标记', disabled: marked.has(row.id) }] }]}
                onAction={() => mark([row.id])} /> },
          ]} />
      </Card>
      <output>当前记录 {active ?? '无'}</output>
    </PageShell>
  </Theme>
}

export default LargeTableExample
