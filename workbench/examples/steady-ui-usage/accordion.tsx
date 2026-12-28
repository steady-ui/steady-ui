import { Accordion, AccordionItem, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return <Theme windowType="browser">
    <Accordion label="回测说明" defaultValue="data">
      <AccordionItem value="data" title="数据范围">使用交易日收盘价计算收益。</AccordionItem>
      <AccordionItem value="unavailable" title="盘中数据" disabled>当前没有盘中数据。</AccordionItem>
      <AccordionItem value="cost" title="成交成本">按单边费用计算交易成本。</AccordionItem>
      <AccordionItem value="benchmark" title="对照基准">以沪深 300 作为收益对照。</AccordionItem>
    </Accordion>
  </Theme>
}
