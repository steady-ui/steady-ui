import { useState } from 'react'
import { DataList } from '../primitives/data-list'
import { SteadyExampleStage as Stage } from './demo-stage'
import { ScrollArea } from '../primitives/scroll-area'
import { Scroller } from '../primitives/scroller'
import './panel-examples.css'

const researchEvents = [
  '读取收盘行情', '校验交易日历', '更新研究标的池', '复核停牌和退市标记',
  '计算因子暴露', '处理缺失因子值', '构建等权基准', '生成策略目标权重',
  '估算调仓成交成本', '计算策略净值', '对照基准收益', '保存本轮研究证据',
]

const strategies = [
  { name: '质量与动量', rule: '双因子排名' }, { name: 'ETF 相对强弱', rule: '相对动量排名' },
  { name: '低波动组合', rule: '波动率倒数加权' }, { name: '行业轮动', rule: '行业强度排名' },
  { name: '等权基准', rule: '每期等权再平衡' }, { name: '趋势确认', rule: '均线与成交量确认' },
  { name: '高股息策略', rule: '股息率和支付率排名' }, { name: '防御组合', rule: '最大回撤约束' },
]

export function ScrollAreaExample() {
  return <Stage id="scroll-area">
    <ScrollArea label="研究运行日志" axis="y" className="cx-panel-log" style={{ maxHeight: 175, overscrollBehavior: 'contain' }}>
      <ol>
        {researchEvents.map((event, i) => <li key={event}><time>{'09:' + String(30 + i)}</time>{event}</li>)}
      </ol>
    </ScrollArea>
  </Stage>
}

export function ScrollerExample() {
  const [strategy, setStrategy] = useState(strategies[0])
  return <Stage id="scroller">
    <Scroller label="研究策略">
      {strategies.map(item => <button key={item.name} type="button" className="cx-panel-strategy"
        aria-pressed={item === strategy} onClick={() => setStrategy(item)}>{item.name}</button>)}
    </Scroller>
    <DataList aria-label="选中策略" items={[
      { label: '策略', value: strategy.name },
      { label: '选股规则', value: strategy.rule },
    ]} />
  </Stage>
}

export function DataListExample() {
  return <Stage id="data-list">
    <DataList aria-label="回测冻结参数" withDivider labelWidth={112} items={[
      { label: '策略', value: <strong>质量与动量</strong> },
      { label: '调仓间隔', value: '20 个交易日' },
      { label: '持仓数量', value: 10 },
      { label: '单边费用（bp）', value: 0 },
      { label: '回测期间', value: '2021-01-04 至 2025-12-31' },
    ]} />
  </Stage>
}
