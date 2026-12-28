import { Sparkline, StatCard, StatGrid, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return (
    <Theme theme="light" preset="studio">
      <StatGrid columns={3}>
        <StatCard
          label="总净值（CNY）"
          value="175,040.91"
          delta="+13.8%"
          deltaTone="positive"
          caption="年初至今累计收益"
          footer={<Sparkline data={[148, 152, 150, 159, 166, 171, 175]} label="净值走势" height={28} />}
        />
        <StatCard
          label="最大回撤"
          value="-4.12%"
          delta="-0.45%"
          deltaTone="negative"
          caption="近 90 个交易日"
        />
        <StatCard
          label="夏普比率"
          value="2.18"
          delta="稳健"
          deltaTone="neutral"
          caption="无风险利率 2.0%"
        />
      </StatGrid>
    </Theme>
  )
}
