import { PipelineSteps, Theme, type PipelineStep } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const steps: readonly PipelineStep[] = [
  { id: 'load', label: '读取记忆', status: 'done', durationMs: 280 },
  { id: 'propose', label: '提出假设', status: 'running', detail: '分析近期失效特征' },
  { id: 'verify', label: '门禁裁决', status: 'pending' },
]

export default function Example() {
  return <Theme windowType="browser">
    <PipelineSteps label="Agent 运行步骤" steps={steps} elapsedSeconds={9.4} repairCount={1} />
  </Theme>
}
