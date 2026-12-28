import { numberFormat } from '../tokens/number-formats'
import { useSteadyConfig } from '../tokens/provider'
import { useSteadyText } from '../tokens/locale'
import type { ReactNode } from 'react'
import { SteadyDisclosure } from '../primitives/disclosure'
import { SteadyMeter, type SteadyMeterTone } from '../primitives/meter'
import './agent-limits-card.css'

export type SteadyAgentContextMember = {
  id: string
  label: string
  tokens: number
}

export type SteadyAgentContextSegment = {
  id: string
  label: string
  tokens: number
  color?: string
  deferred?: boolean
  members?: readonly SteadyAgentContextMember[]
}

export type SteadyAgentUsageLimit = {
  id: string
  label: string
  /** Current usage value. When max is omitted, interpreted as percentage 0..100. */
  used: number
  max?: number
  resetsAt?: string
  tone?: SteadyMeterTone
  formatValue?: (used: number, max: number) => string
}

export type SteadyAgentLimitsCardProps = {
  capacity: number
  segments: readonly SteadyAgentContextSegment[]
  limits?: readonly SteadyAgentUsageLimit[]
  title?: string
  plan?: string
  defaultExpanded?: boolean
  actions?: ReactNode
  className?: string
}

const compactFormat = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
const cleanNum = (value: number) => (Number.isFinite(value) ? Math.max(0, value) : 0)

const segmentPalette = [
  'var(--cx-finance-blue, #3b82f6)',
  'var(--cx-radial-teal, #0f766e)',
  'var(--cx-radial-purple, #6d5bd0)',
  'var(--cx-radial-amber, #c27803)',
  'var(--cx-secondary)',
]

export function SteadyAgentLimitsCard(inputProps: SteadyAgentLimitsCardProps) {
  const translate = useSteadyText()
  const { locale } = useSteadyConfig()
  const fullFormat = numberFormat(locale, 'default')
  const {
  capacity,
  segments,
  limits = [],
  title = translate('Context window', '上下文窗口'),
  plan,
  defaultExpanded = false,
  actions,
  className = '',
} = inputProps
  const max = cleanNum(capacity)
  const used = segments.reduce((sum, item) => sum + (item.deferred ? 0 : cleanNum(item.tokens)), 0)
  const percent = max > 0 ? Math.round((used / max) * 100) : undefined
  const remaining = max > 0 ? Math.max(0, max - used) : 0

  const colorOf = (item: SteadyAgentContextSegment, index: number) =>
    item.color ?? segmentPalette[index % segmentPalette.length]

  const activeSections = segments
    .filter(item => !item.deferred && cleanNum(item.tokens) > 0)
    .map((item, index) => ({
      id: item.id,
      label: item.label,
      value: cleanNum(item.tokens),
      color: colorOf(item, index),
      title: `${item.label}：${fullFormat.format(cleanNum(item.tokens))} tokens`,
    }))

  const summaryBadge = `${compactFormat.format(used)} / ${max ? compactFormat.format(max) : '—'}${percent !== undefined ? ` (${percent}%)` : ''}`

  return (
    <section className={['cx-agent-limits', className].filter(Boolean).join(' ')} aria-label={translate('Agent limits and context', "智能体额度与上下文")}>
      <div className="cx-agent-limits-section">
        <SteadyDisclosure
          tone="plain"
          defaultOpen={defaultExpanded}
          summary={<span className="cx-agent-limits-heading">{title}</span>}
          badge={<span className="cx-agent-limits-stat">{summaryBadge}</span>}
        >
          <ul className="cx-agent-limits-breakdown">
            {segments.map((item, index) => {
              const dotColor = colorOf(item, index)
              const rowSummary = (
                <span className="cx-agent-limits-row-label">
                  <i className="cx-agent-limits-dot" style={{ backgroundColor: item.deferred ? undefined : dotColor }} data-deferred={item.deferred || undefined} aria-hidden="true" />
                  <span>{item.label}{item.deferred ? translate(' (loaded on demand)', '（延迟载入）') : ''}</span>
                </span>
              )
              const tokenText = compactFormat.format(cleanNum(item.tokens))
              return (
                <li key={item.id} className="cx-agent-limits-breakdown-item">
                  {item.members?.length ? (
                    <SteadyDisclosure
                      tone="plain"
                      summary={rowSummary}
                      badge={<span className="cx-agent-limits-tokens">{tokenText}</span>}
                    >
                      <ul className="cx-agent-limits-members">
                        {item.members.map(member => (
                          <li key={member.id} className="cx-agent-limits-member">
                            <span>{member.label}</span>
                            <span className="cx-agent-limits-tokens">{compactFormat.format(cleanNum(member.tokens))}</span>
                          </li>
                        ))}
                      </ul>
                    </SteadyDisclosure>
                  ) : (
                    <div className="cx-agent-limits-leaf">
                      {rowSummary}
                      <span className="cx-agent-limits-tokens">{tokenText}</span>
                    </div>
                  )}
                </li>
              )
            })}
            {max > 0 && (
              <li className="cx-agent-limits-breakdown-item">
                <div className="cx-agent-limits-leaf">
                  <span className="cx-agent-limits-row-label">
                    <i className="cx-agent-limits-dot" data-remaining="true" aria-hidden="true" />
                    <span>{translate('Remaining', '剩余空间')}</span>
                  </span>
                  <span className="cx-agent-limits-tokens">{compactFormat.format(remaining)}</span>
                </div>
              </li>
            )}
          </ul>
        </SteadyDisclosure>

        <div className="cx-agent-limits-bar">
          <SteadyMeter
            label={title}
            hideLabel
            showValue={false}
            value={used}
            max={Math.max(1, max, used)}
            sections={activeSections}
            size="md"
            formatValue={() => `${fullFormat.format(used)} / ${fullFormat.format(max)} tokens`}
          />
        </div>
      </div>

      {limits.length > 0 && (
        <div className="cx-agent-limits-quotas">
          <header className="cx-agent-limits-quotas-head">
            <h4 className="cx-agent-limits-quotas-title">
              {translate('Plan usage', '套餐用量')}{plan ? <span className="cx-agent-limits-plan"> · {plan}</span> : null}
            </h4>
            {actions}
          </header>
          <ul className="cx-agent-limits-quota-list">
            {limits.map(limit => {
              const limitMax = limit.max !== undefined && Number.isFinite(limit.max) && limit.max > 0 ? limit.max : 100
              const limitUsed = cleanNum(limit.used)
              const ratio = limitUsed / limitMax
              const autoTone: SteadyMeterTone = limit.tone ?? (ratio >= 0.9 ? 'danger' : ratio >= 0.75 ? 'warning' : 'accent')
              const reading = limit.formatValue
                ? limit.formatValue(limitUsed, limitMax)
                : limit.max !== undefined
                  ? `${compactFormat.format(limitUsed)} / ${compactFormat.format(limitMax)}`
                  : `${Math.round(Math.min(100, ratio * 100))}%`
              return (
                <li key={limit.id} className="cx-agent-limits-quota-item">
                  <SteadyMeter
                    label={limit.label}
                    value={limitUsed}
                    max={limitMax}
                    tone={autoTone}
                    size="sm"
                    formatValue={() => reading}
                    description={limit.resetsAt}
                  />
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </section>
  )
}

export {
  SteadyAgentLimitsCard as AgentLimitsCard,
  type SteadyAgentLimitsCardProps as AgentLimitsCardProps,
  type SteadyAgentContextSegment as AgentContextSegment,
  type SteadyAgentContextMember as AgentContextMember,
  type SteadyAgentUsageLimit as AgentUsageLimit,
}
