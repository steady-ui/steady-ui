import { SteadyDisclosure } from '../primitives/disclosure'
import { SteadySemanticDelta } from '../primitives/semantic-delta'
import { SteadyPipelineSteps, type SteadyPipelineStep } from '../blocks/pipeline-steps'
import { SteadyExampleStage as Stage } from './demo-stage'

const steps: readonly SteadyPipelineStep[] = [
  { id: 'context', label: '读取记忆', status: 'done', durationMs: 320 },
  { id: 'propose', label: '提出假设', status: 'done', durationMs: 8400 },
  { id: 'diff', label: '生成 Diff', status: 'done', durationMs: 650 },
  { id: 'probe', label: '防泄漏探针', status: 'running', detail: '验证 T+1 扰动一致性' },
  { id: 'backtest', label: '回测压测', status: 'pending' },
  { id: 'gate', label: '门禁裁决', status: 'pending' },
]

export function DisclosureExample() {
  return <Stage id="disclosure">
    <div style={{ display: 'grid', gap: 10, width: '100%' }}>
      <SteadyDisclosure summary="展开回测口径与交易费用说明" badge="3 条">
        <p style={{ margin: 0 }}>按 T+1 开盘价撮合，买入含佣金与滑点，卖出叠加印花税，2× 成本压测同步检验。</p>
      </SteadyDisclosure>
      <SteadyDisclosure summary="查看完整策略代码差异" tone="card" defaultOpen>
        <p style={{ margin: 0 }}>保留行业中性化约束并引入 20 日波动率倒数加权。</p>
      </SteadyDisclosure>
    </div>
  </Stage>
}

export function SemanticDeltaExample() {
  return <Stage id="semantic-delta">
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
      <span>A 股超额 <SteadySemanticDelta mode="market" format="percent" signed value={0.142} /> / <SteadySemanticDelta mode="market" format="percent" signed value={-0.068} /></span>
      <span>美股口径 <SteadySemanticDelta mode="market" convention="us" format="percent" signed value={0.085} /> / <SteadySemanticDelta mode="market" convention="us" format="percent" signed value={-0.032} /></span>
      <span>模型综合分 <SteadySemanticDelta mode="score" value={0.26} /> / <SteadySemanticDelta mode="score" value={-0.14} /></span>
    </div>
  </Stage>
}

export function PipelineStepsExample() {
  return <Stage id="pipeline-steps">
    <SteadyPipelineSteps label="策略迭代流水线" steps={steps} elapsedSeconds={14.6} repairCount={1} />
  </Stage>
}
