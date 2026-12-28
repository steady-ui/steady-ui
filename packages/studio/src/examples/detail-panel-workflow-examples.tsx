import { Button } from '../core-entry'
import { DetailPanel } from '../primitives/business'
import { SteadyExampleStage } from './demo-stage'

export function DetailPanelExample() {
  return <SteadyExampleStage id="detail-panel"><Example /></SteadyExampleStage>
}

function Example() {
  return <DetailPanel trigger={<Button>查看详情</Button>} title="任务详情"
    items={[{ label: '任务', value: '策略评审' }, { label: '状态', value: '待复核' }]} />
}
