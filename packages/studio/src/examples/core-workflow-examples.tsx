import { useState } from 'react'
import { Breadcrumbs } from '../primitives/breadcrumbs'
import { TagsInput } from '../primitives/combobox'
import { SteadyExampleStage as Stage } from './demo-stage'
import { Cascader, TreeSelect, type HierarchyOption } from '../primitives/hierarchy-select'
import { LoadingOverlay } from '../primitives/loading-overlay'
import { Progress } from '../primitives/progress'
import { Splitter } from '../primitives/splitter'
import { SteadyButton as Button } from '../primitives/forms'

export function TagsInputExample() {
  return <Stage id="tags-input">
    <TagsInput label="策略标签" placeholder="输入后按 Enter 添加" defaultValue={['低波动']}
      suggestions={['低波动', '动量', '质量', '等权']} />
    <TagsInput label="研究关键词" placeholder="输入或粘贴关键词" defaultValue={['流动性']}
      suggestions={['资金流', '成交量', '交易成本']} />
  </Stage>
}

export function ProgressExample() {
  const [count, setCount] = useState(32)
  return <Stage id="progress">
    <Progress label="成交记录导入" value={count} max={80} formatValue={(value, max) => `${value} / ${max} 条`} />
    <div className="cx-demo-row">
      <Button disabled={count === 80} onClick={() => setCount(Math.min(count + 16, 80))}>导入下一批</Button>
      <Button onClick={() => setCount(0)}>重置</Button>
    </div>
  </Stage>
}

export function LoadingOverlayExample() {
  const [busy, setBusy] = useState(false)
  const [symbol, setSymbol] = useState('沪深 300')
  return <Stage id="loading-overlay">
    <div><Button onClick={() => setBusy(!busy)}>{busy ? '结束模拟' : '模拟回测'}</Button></div>
    <LoadingOverlay visible={busy} label="正在回测…">
      <div style={{ padding: 16, minHeight: 120, border: '1px solid var(--cx-border)', borderRadius: 8 }}>
        <label>收益对照基准 <input value={symbol} onChange={event => setSymbol(event.target.value)} /></label>
      </div>
    </LoadingOverlay>
  </Stage>
}

export function BreadcrumbsExample() {
  const [selected, setSelected] = useState('')
  return <Stage id="breadcrumbs">
    <Breadcrumbs label="策略报告路径" maxItems={3} items={[
      { label: '组件库', href: '#steady-ui/components' },
      { label: '策略列表', onClick: () => setSelected('策略列表') },
      { label: '月度报告', onClick: () => setSelected('月度报告') },
      { label: '轮动策略报告' },
    ]} />
    {selected && <output>{selected}</output>}
  </Stage>
}

const securities: readonly HierarchyOption[] = [
  { label: 'A股', value: 'cn', children: [
    { label: '软件', value: 'software', children: [
      { label: '星河软件', value: 'star' },
      { label: '远山数据', value: 'mountain' },
    ] },
    { label: '制造', value: 'industrial', children: [{ label: '华辰制造', value: 'huachen' }] },
  ] },
  { label: 'ETF', value: 'etf', children: [{ label: '沪深 300 ETF', value: 'csi300' }] },
  { label: '已归档', value: 'archived', disabled: true },
]

export function TreeSelectExample() {
  const [value, setValue] = useState<string | null>(null)
  return <Stage id="tree-select">
    <TreeSelect label="市场、行业与标的" options={securities} value={value} onChange={setValue} />
  </Stage>
}

export function CascaderExample() {
  return <Stage id="cascader">
    <Cascader label="逐级筛选标的" options={securities} />
  </Stage>
}

export function SplitterExample() {
  return <Stage id="splitter">
    <div style={{ height: 220 }}>
      <Splitter label="标的列表宽度" min={25} max={70} defaultValue={38}
        first={<section><h3>自选标的</h3><p>星河软件</p><p>远山数据</p><p>华辰制造</p></section>}
        second={<section><h3>研究记录</h3><p>跟踪本周成交量和行业涨幅。</p><p>核对调仓后的持仓权重。</p></section>} />
    </div>
  </Stage>
}
