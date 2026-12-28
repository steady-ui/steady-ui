import { useState } from 'react'
import { SteadyActionBar } from '../primitives/action-bar'
import { SteadyButton } from '../primitives/button'
import { SteadyCheckbox } from '../primitives/forms'
import { SteadyPinInput } from '../primitives/pin-input'
import { SteadyRating } from '../primitives/rating'
import { SteadyRingProgress, SteadySemiCircleProgress } from '../primitives/ring-progress'
import { SteadySpoiler } from '../primitives/spoiler'
import { SteadyExampleStage as Stage } from './demo-stage'

export function RingProgressExample() {
  const [indexed, setIndexed] = useState(48)
  return <Stage id="ring-progress">
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <SteadyRingProgress aria-label="文档索引进度" roundCaps label={`${indexed + 24}%`}
        sections={[{ value: indexed, tooltip: `已更新 ${indexed}%` }, { value: 24, tooltip: '无需变更 24%' }]} />
      <SteadyButton size="compact" onClick={() => setIndexed(indexed === 48 ? 76 : 48)}>
        {indexed === 48 ? '继续索引' : '重新演示'}
      </SteadyButton>
    </div>
  </Stage>
}

export function SemiCircleProgressExample() {
  const [flipped, setFlipped] = useState(false)
  return <Stage id="semi-circle-progress">
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <SteadySemiCircleProgress aria-label="研究存储使用率" value={64} label="64%"
        sections={[{ value: 46, tooltip: '行情 46%' }, { value: 18, tooltip: '研究 18%' }]} roundCaps
        fillDirection={flipped ? 'right-to-left' : 'left-to-right'} orientation={flipped ? 'down' : 'up'} />
      <SteadyButton size="compact" onClick={() => setFlipped(!flipped)}>切换方向</SteadyButton>
    </div>
  </Stage>
}

export function SpoilerExample() {
  return <Stage id="spoiler">
    <div style={{ maxWidth: 360 }}>
      <SteadySpoiler maxHeight={60}>
        <div style={{ display: 'grid', gap: 8 }}>
          <p>本次回测使用沪深 300 作为基准，每月最后一个交易日收盘后重新计算权重。</p>
          <p>样本剔除停牌、新股与缺少近六十个交易日价格的标的。未成交的订单在当日收盘后撤销。</p>
          <p>收益已扣除佣金和印花税，最大回撤按日收盘净值计算。</p>
        </div>
      </SteadySpoiler>
    </div>
  </Stage>
}

const reports = ['持仓日报', '因子回测', '公司财务摘要']

export function ActionBarExample() {
  const [selected, setSelected] = useState<string[]>([reports[0]])
  const [archived, setArchived] = useState<string[]>([])
  return <Stage id="action-bar">
    <div style={{ display: 'grid', gap: 10 }}>
      {reports.map(report => <SteadyCheckbox key={report} label={archived.includes(report) ? `${report}（已归档）` : report}
        disabled={archived.includes(report)} checked={selected.includes(report)}
        onChange={checked => setSelected(prev => checked ? [...prev, report] : prev.filter(item => item !== report))} />)}
      <div style={{ minHeight: 44 }}>
        <SteadyActionBar embedded open={selected.length > 0} count={selected.length} onClear={() => setSelected([])}
          actions={<SteadyButton size="compact" tone="solid" onClick={() => {
            setArchived(prev => [...prev, ...selected])
            setSelected([])
          }}>归档</SteadyButton>} />
      </div>
    </div>
  </Stage>
}

export function PinInputExample() {
  const [complete, setComplete] = useState(false)
  return <Stage id="pin-input">
    <SteadyPinInput type="number" label="验证码" description={complete ? '已填满 6 位。' : '输入或粘贴 6 位数字。'}
      onChange={code => setComplete(code.length === 6)} />
  </Stage>
}

export function RatingExample() {
  const [rating, setRating] = useState(3.5)
  return <Stage id="rating">
    <div style={{ display: 'grid', gap: 4 }}>
      <SteadyRating label="研究报告评分" fractions={2} value={rating} onChange={setRating} />
      <output>{rating} / 5</output>
    </div>
  </Stage>
}
