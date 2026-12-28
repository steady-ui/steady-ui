import { Accordion, AccordionItem } from '../primitives/accordion'
import { SteadyExampleStage as Stage } from './demo-stage'
import { SteadyStrategyConfigEditor } from '../blocks/investment-strategy'
import { sampleStrategies } from '../blocks/investment-sample'

export function AccordionExample() {
  return <Stage id="accordion">
    <Accordion label="回测说明" defaultValue="data">
      <AccordionItem value="data" title="数据范围">使用交易日收盘价计算收益。</AccordionItem>
      <AccordionItem value="cost" title="成交成本">按单边费用计算交易成本。</AccordionItem>
      <AccordionItem value="benchmark" title="对照基准">以沪深 300 作为收益对照。</AccordionItem>
    </Accordion>
    <SteadyStrategyConfigEditor config={sampleStrategies[0].config} onSave={() => {}} />
  </Stage>
}
