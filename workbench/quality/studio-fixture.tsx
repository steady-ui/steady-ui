import { HomeIcon, FolderIcon, HistoryIcon, SettingsIcon, PlusIcon } from '@steady-ui/studio/icons/common'
import { useState, type Key } from 'react'
import {
  Alert, EmptyState, Badge, Meter, Progress, Descriptions, StatCard, Sparkline, RadialBarChart,
  Breadcrumbs, Segmented, Timeline, Avatar, MessageBubble, IconButton, AgentWebSearch,
  Provider, Button, Checkbox, DataGrid, DataTable, DateInput, DatePickerInput, Dropzone, FileUploadList,
  Input, NumberInput, Pagination, Select, TimeInput, FilterBuilder, type FilterGroup, useFormat,
  MonthPickerInput, QuarterPickerInput, YearPickerInput, WeekPickerInput,
} from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-600.css'

const initial = [{ id:'A', name:'Alpha', units:1234.5 }, { id:'B', name:'Beta', units:925 }]
function Metrics() {
  const fmt = useFormat()
  return <output id="metrics">{fmt.currency(1250)} · {fmt.date(new Date('2026-01-01T02:00:00Z'))}</output>
}

export default function Fixture() {
  const [locale, setLocale] = useState('en-US')
  const [rows, setRows] = useState(initial)
  const [selected, setSelected] = useState<Key[]>([])
  const [filter, setFilter] = useState<FilterGroup>({logic:'and',children:[{field:'units',operator:'gt',value:'1000'}]})
  const dark = new URLSearchParams(location.search).get('theme') === 'dark'
  return <Provider locale={locale} timeZone="America/New_York" currency="USD" theme={dark ? 'dark' : 'light'}
    motion="reduced" windowType="browser" portalContainer={document.getElementById('portal')}
    messages={locale === 'en-US' ? {nextPage:'Advance'} : undefined}>
    <style>{`
      [data-sample], [data-sample] * { font-family: Inter, sans-serif !important; font-synthesis: none }
      [data-sample] { display:grid; grid-template-columns:minmax(0,1fr); gap:12px; padding:18px;
        background:var(--cx-card-surface); color:var(--cx-ink); max-width:810px; margin:auto }
    `}</style>
    <h1>Studio</h1>
    <Button onClick={() => setLocale(locale === 'en-US' ? 'zh-CN' : 'en-US')}>Language</Button>
    <Metrics />
    <section data-sample="fields">
      <Input label="Report" defaultValue="Annual review" />
      <NumberInput label="Quantity" defaultValue={24} controls />
      <Select label="Status" options={[{label:'Active',value:'active'}]} value="active" onChange={()=>{}} />
      <Checkbox label="Include archive" checked onChange={()=>{}} />
    </section>
    <section data-sample="dates">
      <DateInput defaultValue="2026-09-12" clearable />
      <TimeInput defaultValue="14:35" clearable />
      <DatePickerInput defaultValue={['2026-01-01','2026-03-31']} />
    </section>
    <section data-sample="filters">
      <FilterBuilder value={filter} onChange={setFilter} fields={[{key:'units',label:'Units',type:'number'}]} />
    </section>
    <section data-sample="table">
      <DataTable caption="Projects" columns={[
        {key:'name', header:'Team', render:row => row.name},
        {key:'units', header:'Units', align:'end', render:row => row.units},
      ]} data={rows} rowKey={row => row.id} selectedRowKeys={selected} onSelectedRowKeysChange={setSelected} />
      <Pagination total={4} />
    </section>
    <section data-sample="grid">
      <DataGrid label="Inventory" columns={[
        {key:'name',header:'Team',type:'text',width:128},
        {key:'units',header:'Units',type:'number',min:0,summary:'sum',width:136},
      ]} data={rows} height={230} getRowId={row => row.id} onDataChange={setRows} />
    </section>
    <section data-sample="files">
      <Dropzone accept=".csv" onDrop={()=>{}} />
      <FileUploadList items={[{id:'1',name:'orders.csv',size:4096,status:'error'}]}
        onRetry={()=>{}} onRemove={()=>{}} />
    </section>
    <section data-sample="actions">
      <div style={{display:'flex', alignItems:'center', gap:6}}>
        <IconButton label="Home" icon={<HomeIcon size={16}/>} />
        <IconButton label="Files" icon={<FolderIcon size={16}/>} />
        <IconButton label="History" icon={<HistoryIcon size={16}/>} />
        <IconButton label="Settings" icon={<SettingsIcon size={16}/>} />
        <Button size="compact" tone="solid"><PlusIcon size={14}/>New task</Button>
      </div>
      <Segmented label="Mode" value="changes" options={[
        {value:'chat',label:'Chat'},{value:'changes',label:'Changes'},{value:'files',label:'Files'},
      ]} onChange={()=>{}}/>
    </section>
    <section data-sample="navigation">
      <Breadcrumbs label="Path" items={[{label:'Studio',href:'#studio'},{label:'Research',href:'#research'},{label:'Report'}]}/>
      <Timeline label="History" activeId="b" items={[
        {id:'a',title:'Validate inputs',time:'09:30'},{id:'b',title:'Calculate totals',time:'09:35',description:'Two portfolios selected.'},
      ]}/>
    </section>
    <section data-sample="feedback">
      <Alert title="Draft changes" tone="warning">Save before closing the workspace.</Alert>
      <EmptyState title="No matching files" description="Change the filters to try again." />
    </section>
    <section data-sample="progress">
      <Progress label="Import" value={42} max={80}/>
      <Meter label="Storage" value={72} max={100} low={60} high={85} optimum={20}/>
    </section>
    <section data-sample="details">
      <Descriptions items={[{label:'Project',value:'Research'},{label:'Status',value:<Badge tone="success">Ready</Badge>},{label:'Notes',value:null}]} />
      <div style={{display:'flex',gap:8}}><Avatar name="Lin Qiao" tone="info"/><Avatar name="Alex Chen" tone="success"/></div>
    </section>
    <section data-sample="metrics">
      <StatCard label="Completed" value="128" delta="+12.5%" deltaTone="positive" caption="Compared with last month"/>
      <Sparkline label="Daily visits" data={[12,18,null,14,21]}/>
    </section>
    <section data-sample="goals">
      <RadialBarChart title="Release targets" data={[{label:'Documentation',value:72},{label:'Tests',value:96}]} max={100} unit="%" valueLabel="Progress"/>
    </section>
    <section data-sample="conversation">
      <MessageBubble message={{id:'reply', role:'assistant',text:'Both checks passed.'}} />
      <AgentWebSearch entries={[{id:'q1',type:'query',label:'Keyboard controls'}]} />
    </section>
    <section id="periods">
      <MonthPickerInput defaultValue="2026-03" />
      <QuarterPickerInput defaultValue="2026-Q2" />
      <YearPickerInput defaultValue={2026} />
      <WeekPickerInput defaultValue="2026-W10" />
    </section>
  </Provider>
}
