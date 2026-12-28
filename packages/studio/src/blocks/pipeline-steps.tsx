import { useSteadyText } from '../tokens/locale'
import type { ReactNode } from 'react'
import './pipeline-steps.css'

export type SteadyPipelineStepStatus = 'pending' | 'running' | 'done' | 'failed'

export type SteadyPipelineStep = {
  id: string
  label: ReactNode
  status: SteadyPipelineStepStatus
  detail?: string
  durationMs?: number
}

export type SteadyPipelineStepsProps = {
  steps: readonly SteadyPipelineStep[]
  label?: string
  repairCount?: number
  elapsedSeconds?: number
  className?: string
}

const zhStatusLabels: Record<SteadyPipelineStepStatus, string> = {
  pending: '待开始',
  running: '进行中',
  done: '完成',
  failed: '失败',
}
const enStatusLabels: Record<SteadyPipelineStepStatus, string> = {
  pending: 'Not started',
  running: 'In progress',
  done: 'Done',
  failed: 'Failed',
}

function isMetric(value: number | undefined): value is number {
  return value !== undefined && Number.isFinite(value) && value >= 0
}

function formatSeconds(seconds: number) {
  return `${Number(seconds.toFixed(1))} s`
}

function formatDuration(milliseconds: number) {
  return milliseconds < 1000 ? `${Math.round(milliseconds)} ms` : formatSeconds(milliseconds / 1000)
}

export function SteadyPipelineSteps({ steps, label, repairCount, elapsedSeconds, className = '' }: SteadyPipelineStepsProps) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const statusLabels = isEnglish ? enStatusLabels : zhStatusLabels
  const hasRepairs = isMetric(repairCount)
  const hasElapsed = isMetric(elapsedSeconds)

  return (
    <div className={`cx-pipeline-steps ${className}`.trim()}>
      {(label || hasRepairs || hasElapsed) && (
        <div className="cx-pipeline-summary">
          {label && <span className="cx-pipeline-label">{label}</span>}
          {(hasRepairs || hasElapsed) && (
            <div className="cx-pipeline-metrics">
              {hasElapsed && <span>{translate('Total time', '总耗时')} {formatSeconds(elapsedSeconds)}</span>}
              {hasRepairs && <span>{translate('Repairs', '修复')} {repairCount} {!isEnglish && '次'}</span>}
            </div>
          )}
        </div>
      )}
      <ol className="cx-pipeline-grid" role="list" aria-label={label || translate('Pipeline steps', '流水线步骤')}>
        {steps.map(({ id, label: stepLabel, status, durationMs, detail }, index) => (
          <li key={id} className="cx-pipeline-step" data-status={status}>
            <div className="cx-pipeline-step-heading">
              <span className="cx-pipeline-step-number" aria-hidden="true">{index + 1}.</span>
              <span className="cx-pipeline-step-label">{stepLabel}</span>
            </div>
            <div className="cx-pipeline-step-meta">
              <span className="cx-pipeline-step-status" role="status">{statusLabels[status]}</span>
              {isMetric(durationMs) && <span>{formatDuration(durationMs)}</span>}
            </div>
            {detail && <div className="cx-pipeline-step-detail">{detail}</div>}
          </li>
        ))}
      </ol>
    </div>
  )
}

export { SteadyPipelineSteps as PipelineSteps }
export type {
  SteadyPipelineStep as PipelineStep,
  SteadyPipelineStepStatus as PipelineStepStatus,
  SteadyPipelineStepsProps as PipelineStepsProps,
}
