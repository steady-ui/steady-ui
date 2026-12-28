import { useState } from 'react'
import { SteadyExampleStage as Stage } from './demo-stage'
import { SteadyBadge } from '../primitives/feedback'
import { SteadyPoolRanking, SteadyPoolTrend, marketRange } from '../blocks/investment-market'
import { SteadyAccountOverview, SteadyPortfolioCalendar, SteadyPortfolioLedger } from '../blocks/investment-portfolio'
import { SteadyStrategyList, SteadyStrategyConfigEditor, SteadyStrategyComparison } from '../blocks/investment-strategy'
import { SteadySelectionEvidence, SteadyRebalanceReplay } from '../blocks/investment-replay'
import { SteadyStrategyReport } from '../blocks/investment-report'
import { SteadyResearchCanvas } from '../blocks/investment-research'
import {
  sampleBoard,
  sampleAccounts,
  sampleStrategies,
  sampleExperiments,
  sampleResearch,
} from '../blocks/investment-sample'

function Example({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <Stage id={slug}>
      <div className="cx-invest-example">
        <SteadyBadge variant="outline">模拟数据</SteadyBadge>
        {children}
      </div>
    </Stage>
  )
}
const range = marketRange(sampleBoard.sessions, '近1月'),
  account = sampleAccounts[0],
  experiment = sampleExperiments.quality
export function PoolRankingExample() {
  const [id, setId] = useState('dividend')
  return (
    <Example slug="pool-ranking">
      <SteadyPoolRanking data={sampleBoard} range={range} selectedId={id} onSelect={setId} />
    </Example>
  )
}
export function PoolTrendExample() {
  return (
    <Example slug="pool-trend">
      <SteadyPoolTrend data={sampleBoard} range={range} />
    </Example>
  )
}
export function AccountOverviewExample() {
  const [day, setDay] = useState('')
  return (
    <Example slug="account-overview">
      <SteadyAccountOverview account={account} day={day || undefined} onDayChange={setDay} />
    </Example>
  )
}
export function PortfolioCalendarExample() {
  const [day, setDay] = useState(account.snapshots.at(-1)!.day)
  const [tab, setTab] = useState<'持仓' | '个股盈亏' | '成交'>('持仓')
  return (
    <Example slug="portfolio-calendar">
      <SteadyPortfolioCalendar
        account={account}
        day={day}
        onDayChange={(next) => {
          setDay(next)
          setTab('个股盈亏')
        }}
      />
      <SteadyPortfolioLedger
        history={account.snapshots}
        tab={tab}
        onTabChange={setTab}
        snapshot={account.snapshots.find((s) => s.day === day)}
      />
    </Example>
  )
}
export function AutocompleteExample() {
  return <Stage id="autocomplete">
    <section><SteadyPortfolioLedger history={account.snapshots} snapshot={account.snapshots.at(-1)} /></section>
    <section><SteadyStrategyList strategies={sampleStrategies} /></section>
  </Stage>
}
export function PortfolioLedgerExample() {
  return (
    <Example slug="portfolio-ledger">
      <SteadyPortfolioLedger
        history={account.snapshots}
        snapshot={[...account.snapshots].reverse().find((s) => s.trades.length > 0)}
      />
    </Example>
  )
}
export function StrategyListExample() {
  const [id, setId] = useState(sampleStrategies[0].id)
  return (
    <Example slug="strategy-list">
      <SteadyStrategyList strategies={sampleStrategies} selectedId={id} onSelect={setId} />
    </Example>
  )
}
export function StrategyConfigEditorExample() {
  const [config, save] = useState(sampleStrategies[0].config),
    [saved, setSaved] = useState('')
  return (
    <Example slug="strategy-config">
      <SteadyStrategyConfigEditor
        config={config}
        onSave={(c) => {
          save(c)
          setSaved(c.name)
        }}
      />
      {saved && <output>已保存草稿 · {saved}</output>}
    </Example>
  )
}
export function StrategyComparisonExample() {
  return (
    <Example slug="strategy-comparison">
      <SteadyStrategyComparison strategies={sampleStrategies} />
    </Example>
  )
}
export function SelectionEvidenceExample() {
  return (
    <Example slug="selection-evidence">
      <SteadySelectionEvidence rounds={experiment.rounds} />
    </Example>
  )
}
export function RebalanceReplayExample() {
  return (
    <Example slug="rebalance-replay">
      <SteadyRebalanceReplay rounds={experiment.rounds} />
    </Example>
  )
}
export function StrategyReportExample() {
  return (
    <Example slug="strategy-report">
      <SteadyStrategyReport days={experiment.report} />
    </Example>
  )
}
export function ResearchCanvasExample() {
  return (
    <Example slug="research-canvas">
      <SteadyResearchCanvas rounds={sampleResearch} />
    </Example>
  )
}
