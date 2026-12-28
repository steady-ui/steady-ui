import { Descriptions } from '../primitives/business'
import { SteadyExampleStage } from './demo-stage'

export function DescriptionsExample() {
  return <SteadyExampleStage id="descriptions"><Example /></SteadyExampleStage>
}

function Example() {
  return <Descriptions items={[{ label: '项目', value: '策略研究' }, { label: '负责人', value: '林岚' }, { label: '备注', value: null }]} />
}
