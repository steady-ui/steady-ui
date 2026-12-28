import { Spoiler, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return <Theme windowType="browser">
    <Spoiler maxHeight={40}>
      <p>本次回测使用沪深 300 作为基准，每月最后一个交易日收盘后重新计算权重。</p>
      <p>样本剔除停牌、新股与缺少近六十个交易日价格的标的。</p>
      <p>收益已扣除佣金和印花税，最大回撤按日收盘净值计算。</p>
    </Spoiler>
  </Theme>
}
