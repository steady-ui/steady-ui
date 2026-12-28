import { useId, useRef, useState } from 'react'
import { SteadyExampleStage as Stage } from './demo-stage'
import { Timeline, Stepper, TableOfContents } from '../primitives/process-navigation'
import { NumberFormatter, Chip, Toolbar, Fieldset, Pill, PillsInput } from '../primitives/compact-controls'
import { HoverCard, OverflowList, ComboboxPopover } from '../primitives/anchored-tools'
import { ScrollArea } from '../primitives/scroll-area'
import { DataList } from '../primitives/data-list'
import { SteadyButton as Button, SteadyInput as Input } from '../primitives/forms'

export function TimelineExample() {
  return <Stage id="timeline">
    <Timeline label="调仓运行记录" activeId="orders" items={[
      { id: 'signals', title: '生成交易信号', time: '09:30', description: '读取最近一个交易日的因子得分。' },
      { id: 'weights', title: '检查持仓权重', time: '09:32', description: '过滤停牌标的并校验集中度。' },
      { id: 'orders', title: '生成成交计划', time: '09:35', description: '按目标权重计算计划成交金额。' },
    ]} />
  </Stage>
}

export function StepperExample() {
  const steps = [
    { id: 'data', label: '选择数据' },
    { id: 'rules', label: '配置规则' },
    { id: 'review', label: '核对参数' },
  ]
  const [index, setIndex] = useState(0)
  return <Stage id="stepper">
    <Stepper label="策略创建流程" steps={steps} active={steps[index].id}
      onChange={id => setIndex(steps.findIndex(step => step.id === id))} />
    <Button disabled={index === 2} onClick={() => setIndex(index + 1)}>下一步</Button>
  </Stage>
}

export function TableOfContentsExample() {
  const prefix = useId()
  const items = [
    { id: prefix + '-summary', label: '策略摘要' },
    { id: prefix + '-results', label: '收益结果' },
    { id: prefix + '-risk', label: '风险检查' },
  ]
  const scrollRoot = useRef<HTMLDivElement>(null)
  return <Stage id="table-of-contents">
    <TableOfContents items={items} label="策略报告目录" scrollRoot={scrollRoot} />
    <ScrollArea ref={scrollRoot} label="策略报告正文" axis="y" style={{ height: 164 }}>
      {items.map(item => <section key={item.id} style={{ minHeight: 148 }}>
        <h3 id={item.id}>{item.label}</h3>
        <p>研究期间 2021-01-04 至 2025-12-31</p>
      </section>)}
    </ScrollArea>
  </Stage>
}

export function HoverCardExample() {
  return <Stage id="hover-card">
    <div>
      <HoverCard trigger="最大回撤" label="最大回撤说明">
        <strong>最大回撤</strong>
        <p style={{ marginBlock: '6px 0' }}>回测期间净值从历史高点到随后低点的最大下跌幅度。</p>
      </HoverCard>
    </div>
  </Stage>
}

export function OverflowListExample() {
  const industries = ['软件服务', '先进制造', '公用事业', '高端装备', '居民消费', '医疗服务', '可再生能源']
  const [industry, setIndustry] = useState(industries[0])
  return <Stage id="overflow-list">
    <div style={{ maxWidth: 360 }}>
      <OverflowList label="行业筛选" items={industries.map(label => ({ id: label, label }))} onSelect={setIndustry} />
    </div>
    <output aria-label="当前行业">{industry}</output>
  </Stage>
}

export function NumberFormatterExample() {
  return <Stage id="number-formatter">
    <DataList aria-label="持仓读数" items={[
      { label: '组合市值', value: <NumberFormatter value={1253468.2} options={{ style: 'currency', currency: 'CNY' }} /> },
      { label: '仓位', value: <NumberFormatter value={0.628} options={{ style: 'percent', maximumFractionDigits: 1 }} /> },
      { label: '费用', value: <NumberFormatter value={0} /> },
      { label: '区间收益', value: <NumberFormatter value={null} /> },
    ]} />
  </Stage>
}

export function ChipExample() {
  const [selected, setSelected] = useState(true)
  return <Stage id="chip">
    <div role="group" aria-label="标的筛选" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      <Chip checked={selected} onChange={event => setSelected(event.target.checked)}>软件</Chip>
      <Chip defaultChecked>制造</Chip>
      <Chip disabled>已归档</Chip>
    </div>
  </Stage>
}

export function ToolbarExample() {
  const [range, setRange] = useState('近一月')
  return <Stage id="toolbar">
    <Toolbar label="收益区间操作">
      {['近一月', '近一季', '近一年'].map(period => <Button key={period}
        tone={period === range ? 'solid' : 'outline'} aria-pressed={period === range}
        onClick={() => setRange(period)}>{period}</Button>)}
    </Toolbar>
    <output aria-label="当前区间">{range}</output>
  </Stage>
}

export function FieldsetExample() {
  const [locked, setLocked] = useState(false)
  return <Stage id="fieldset">
    <Chip checked={locked} onChange={event => setLocked(event.target.checked)}>锁定参数</Chip>
    <Fieldset legend="回测配置" disabled={locked}>
      <Input label="策略名称" defaultValue="质量与动量" />
      <Input label="对照基准" defaultValue="沪深 300" />
    </Fieldset>
  </Stage>
}

export function PillExample() {
  const [items, setItems] = useState(['低波动', '等权基准', '高股息'])
  return <Stage id="pill">
    <div role="group" aria-label="研究标签" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', minHeight: 26 }}>
      {items.map(item => <Pill key={item} onRemove={() => setItems(items.filter(value => value !== item))}>{item}</Pill>)}
    </div>
  </Stage>
}

export function PillsInputExample() {
  const [pills, setPills] = useState(['低波动'])
  const [draft, setDraft] = useState('')
  return <Stage id="pills-input">
    <PillsInput label="研究关键词" placeholder="输入后按 Enter 添加" value={draft}
      pills={pills.map(label => ({ id: label, label }))} onChange={event => setDraft(event.target.value)}
      onRemove={id => setPills(pills.filter(label => label !== id))}
      onKeyDown={event => {
        if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.keyCode === 229) return
        event.preventDefault()
        const word = draft.trim()
        if (word && !pills.includes(word)) setPills([...pills, word])
        setDraft('')
      }} />
  </Stage>
}

export function ComboboxPopoverExample() {
  const [symbol, setSymbol] = useState('CSI300')
  return <Stage id="combobox-popover">
    <div>
      <ComboboxPopover label="切换对照基准" searchLabel="搜索基准" value={symbol} onChange={setSymbol} options={[
        { value: 'CSI300', label: '沪深 300' },
        { value: 'CSI500', label: '中证 500' },
        { value: 'STAR50', label: '科创 50' },
        { value: 'ARCHIVED', label: '旧基准', disabled: true },
      ]} />
    </div>
    <output aria-label="基准代码">{symbol}</output>
  </Stage>
}
