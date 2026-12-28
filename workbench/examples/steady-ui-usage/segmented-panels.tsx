import { useState } from 'react'
import { Button, Segmented, Table, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const tasks = Array.from({ length: 14 }, (_, index) => ({ id: index + 1, name: '任务 ' + (index + 1) }))

export default function Example() {
  const [view, setView] = useState('all')
  const [selected, setSelected] = useState(1)

  return <Theme windowType="browser">
    <section>
      <Segmented label="任务范围" value={view} onChange={setView}
        options={[{ label: '全部任务', value: 'all' }, { label: '已选任务', value: 'selected' }]} />
      <Table caption="任务明细" data={view === 'all' ? tasks : tasks.filter(task => task.id === selected)}
        selectedRowKey={selected} onRowClick={task => setSelected(task.id)} rowKey={task => task.id}
        columns={[
          { key: 'name', header: '任务名称', render: task => task.name },
          { key: 'action', header: '操作', align: 'end', render: task =>
            selected === task.id ? '当前任务' : <Button size="compact" onClick={() => setSelected(task.id)}>选择</Button> },
        ]} />
    </section>
  </Theme>
}
