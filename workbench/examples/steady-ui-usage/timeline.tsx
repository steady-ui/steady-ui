import { Timeline, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return <Theme windowType="browser">
    <Timeline label="调仓运行记录" activeId="orders" items={[
      { id: 'signals', title: '生成交易信号', time: '09:30', description: '读取最近一个交易日的因子得分。' },
      { id: 'weights', title: '检查持仓权重', time: '09:32', description: '过滤停牌标的并校验集中度。' },
      { id: 'orders', title: '生成成交计划', time: '09:35', description: '按目标权重计算计划成交金额。' },
    ]} />
  </Theme>
}
