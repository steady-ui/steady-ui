type CatalogEntry = Record<string, any>
type TemplateSpec = Record<string, any>
import sourceManifest from '../source-files.generated.json'
import { chartExamples, holdingWeights, valuationGrowth } from '../examples/finance-chart-examples-data'
import { dailyActivity, dailyReturns } from '../examples/calendar-heatmap-examples-data'
import { conversionFlow, portfolioFlow } from '../examples/sankey-examples-data'
import { featureBreakdown, portfolioBreakdown } from '../examples/sunburst-examples-data'
import { planMix, strategyOutcomes } from '../examples/waffle-examples-data'
import { serviceHealthGauge, strategyRiskGauge } from '../examples/gauge-examples-data'
import { conversionGoal, strategyReturn } from '../examples/bullet-examples-data'
import { featureUsage, strategyAttainment } from '../examples/radial-bar-examples-data'
import { productCapabilities, strategyScores } from '../examples/radar-examples-data'
import { revenueGrowth, volumeClose } from '../examples/composite-examples-data'
import { stockScreen, userConversion } from '../examples/funnel-examples-data'

import { genericChartExamples } from '../examples/chart-examples-data'
import { investmentSpecs } from './investment-catalog'

const sourceGraph=sourceManifest.files as Record<string,{closure:string[];dependencies:string[];outsideClosure:string[]}>
const sourceByBasename=Object.fromEntries(Object.keys(sourceGraph).map(key=>[key.split('/').at(-1)!,key]))
const resolveSourceKey=(seed:string)=>sourceGraph[seed]?seed:sourceByBasename[seed]??seed
function sourceFiles(seeds:readonly string[]){
  const files=new Set<string>()
  for(const rawSeed of seeds){
    const seed=resolveSourceKey(rawSeed)
    const source=sourceGraph[seed]
    if(!source)throw Error(`Codex source manifest is missing ${rawSeed}; run npm run generate:codex-source`)
    if(source.outsideClosure.length)throw Error(`Codex source crosses its package boundary: ${source.outsideClosure.join(', ')}`)
    for(const file of source.closure)files.add(file)
  }
  return [...files]
}
const sourceDependencies=(files:readonly string[])=>[...new Set(files.flatMap(file=>sourceGraph[resolveSourceKey(file)].dependencies))].sort()

const modelPicker = ['model-picker.tsx', 'model-picker.css', 'theme.tsx', 'tokens.css']
const primitiveIcons=['primitive-icons.tsx','feedback-assets.generated.json']
const menuPrimitives=['menu-primitives.tsx','menu-styles.generated.css','menu-assets.generated.json','source-properties.generated.css']
const controls = [...modelPicker, ...primitiveIcons, 'controls.tsx', 'keyboard.ts', 'composer-submit-state.ts', 'composer-editor.tsx', 'composer-theme.css',
  'composer-action-icons.tsx', 'controls.css', 'forms.tsx', 'forms.css']
const composerAddMenu = ['composer-add-menu.tsx', 'composer-add-menu.css', ...controls]
const forms = ['forms.tsx', 'forms.css', 'form-controls.generated.css', 'calendar.tsx', ...primitiveIcons, ...menuPrimitives, 'theme.tsx', 'controls.css', 'composer-theme.css', 'tokens.css']
const feedback = ['feedback.tsx', 'feedback.css', 'feedback-styles.generated.css', ...primitiveIcons, 'feedback-labels.generated.json', 'loading-icon.tsx', 'badge-variants.ts', 'badge-variants.css', 'controls.css', 'composer-theme.css', 'tokens.css']
const overlays = ['overlays.tsx', 'overlays.css', ...controls]
const askUserQuestion = ['ask-user-question.tsx', 'ask-user-question.css', 'ask-user-question-contract.ts']
const workflow = ['workflow.tsx', 'workflow.css', 'file-tree.tsx', 'file-tree.css', 'file-tree-theme.ts', 'file-tree-styles.generated.json', 'terminal.tsx', 'terminal.css', 'terminal-model.ts', 'terminal-colors.generated.json', 'sidebar-item.tsx', 'diff-view.tsx', 'diff-renderer.tsx', 'review-renderer.tsx', 'review-metadata.ts', 'diff-view.css', 'diff-styles.generated.json', 'code-themes.generated.json', 'diff-model.ts', 'inline-comment.tsx', ...askUserQuestion, ...controls, ...feedback]
const questions = workflow
const settings = ['settings.tsx', 'settings.css', 'settings-primitives.tsx', 'settings-theme-editor.tsx', 'theme-model.ts', 'settings-data.generated.json', 'settings-previews.generated.json', ...workflow]
const content = ['content.tsx', 'content.css', ...controls]
const previews = ['previews.tsx', 'previews.css', 'tokens.css']
const finance = ['finance.tsx', 'finance.css']

const chartFamilies = {
  market: ['finance-market.tsx'], statements: ['finance-statements.tsx'],
  portfolio: ['finance-portfolio.tsx'], research: ['finance-research.tsx'],
} as const

const families = {
  studioLayout: ['studio-layout.tsx'],
  accordion: ['accordion.tsx'],
  fileSelection: ['file-selection.tsx'], passwordInput: ['password-input.tsx'],
  jsonInput: ['json-input.tsx'], jsonViewer: ['json-viewer.tsx'],
  dropzone: ['dropzone.tsx'], attachments: ['attachments.tsx'], textAccents: ['text-accents.tsx'],
  process: ['process-navigation.tsx'], compact: ['compact-controls.tsx'], anchored: ['anchored-tools.tsx'],
  scrollArea: ['scroll-area.tsx'], scroller: ['scroller.tsx'], carousel: ['carousel.tsx'], dataList: ['data-list.tsx'],
  kanbanBoard: ['kanban-board.tsx'], eventCalendar: ['event-calendar.tsx'], mediaGallery: ['media-gallery.tsx'],
  progress: ['progress.tsx'], meter: ['meter.tsx'], treeView: ['tree-view.tsx'], loadingOverlay: ['loading-overlay.tsx'],
  notificationCenter: ['notification-center.tsx'], agentLimits: ['agent-limits-card.tsx'],
  ringProgress: ['ring-progress.tsx'], spoiler: ['spoiler.tsx'], disclosure: ['disclosure.tsx'], semanticDelta: ['semantic-delta.tsx'], pipelineSteps: ['pipeline-steps.tsx'], actionBar: ['action-bar.tsx'],
  pinInput: ['pin-input.tsx'], rating: ['rating.tsx'],
  toaster: ['toaster.tsx'], avatar: ['avatar.tsx'], indicator: ['indicator.tsx'],
  colorInput: ['color-input.tsx'], fiscalPicker: ['fiscal-picker-input.tsx'],
  navigationProgress: ['navigation-progress.tsx'], lightbox: ['lightbox.tsx'],
  breadcrumbs: ['breadcrumbs.tsx'], hierarchy: ['hierarchy-select.tsx'], splitter: ['splitter.tsx'],
  ...chartFamilies,
  studioWorkflow: [],
  charts: [],
  dateTime: [],
  dataTable: ['data-table.tsx'], dataGrid: ['data-grid.tsx'],
  drawer: ['drawer.tsx'], tabs: ['tabs.tsx'], dates: ['date-picker-input.tsx'], selection: ['combobox.tsx'], table: ['table.tsx'], pagination: ['pagination.tsx'],
  summary:['summary-panel.tsx','marquee-text.tsx'], agentChat:['blocks/agent-chat/index.ts'], forms, controls, modelPicker, feedback, overlays, workflow, questions, settings, content, previews, composerAddMenu, finance,
} as const

const demos = {
  'form-workflow-examples': [],
  'form-field-workflow-examples': [],
  'form-list-workflow-examples': [],
  'filter-builder-workflow-examples': [],
  'saved-views-workflow-examples': [],
  'search-filter-bar-workflow-examples': [],
  'async-boundary-workflow-examples': [],
  'editable-field-workflow-examples': [],
  'descriptions-workflow-examples': [],
  'detail-panel-workflow-examples': [],
  'modal-form-workflow-examples': [],
  'drawer-form-workflow-examples': [],
  'wizard-workflow-examples': [],
  'provider-workflow-examples': [],
  'studio-layout-examples': [],
  'sankey-examples': [],
  'sunburst-examples': [],
  'waffle-examples': [],
  'gauge-examples': [],
  'bullet-examples': [],
  'radial-bar-examples': [],
  'radar-examples': [],
  'composite-examples': [],
  'funnel-examples': [],
  'calendar-heatmap-examples': [],
  'sector-examples': [],
  'sparkline-examples': [],
  'numeric-examples': [],
  'accordion-examples': [],
  'core-workflow-examples': [],
  'panel-examples': [],
  'remaining-core-examples': [],
  'file-field-examples': [],
  'data-utility-examples': [],
  'date-time-examples': [],
  'studio-enhancements-examples': [],
  'studio-final-examples': [],
  'studio-v35-examples': [],
  'studio-v40-examples': [],
  'agent-chat-examples': [],
  'navigation-examples': [], 'table-examples': [], 'selection-examples': [],
  'chart-examples': ['chart-examples.tsx'],
  'investment-examples': ['investment-examples.tsx'],
  'market-study-examples': ['market-study-examples.tsx'],
  'stock-watchlist-examples': ['stock-watchlist.tsx'],
  'finance-market-examples': chartFamilies.market, 'finance-statements-examples': chartFamilies.statements,
  'finance-portfolio-examples': chartFamilies.portfolio, 'finance-research-examples': chartFamilies.research,
  'finance-examples': finance,
  'composer-add-menu-examples': [...composerAddMenu, 'composer-add-menu-example-icons.tsx', 'fixtures.ts'],
  'preview-examples': [...previews, ...forms],
  'demos': [...settings, 'fixtures.ts'],
  'form-examples': controls,
  'summary-examples':['summary-panel.tsx','marquee-text.tsx','forms.tsx'],
  'surface-examples': [...overlays, ...feedback],
  'workflow-examples': [...settings, ...content, ...questions, 'fixtures.ts'],
} as const

type Family = keyof typeof families
type Demo = keyof typeof demos
type Entry = [slug: string, title: string, english: string, description: string,
  interaction: string, family: Family, demo: Demo, symbol: string, reference: string]
type Section = { id: string; title: string; description: string; category: 'base' | 'blocks'; entries: Entry[] }

const stockChartSetup = `import { StockChart, Theme, type StockHistory } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const stock: StockHistory = {
  symbol: 'DEMO', name: '示例股票', currency: '元', volumeUnit: '股',
  candles: [
    { day: '2026-11-26', open: 10, high: 11, low: 9.8, close: 10.6, volume: 32000 },
    { day: '2026-11-27', open: 10.6, high: 10.9, low: 10.2, close: 10.4, volume: 27000 },
  ],
  macd: [
    { day: '2026-11-26', dif: 0.17, dea: 0.12 },
    { day: '2026-11-27', dif: 0.14, dea: 0.13 },
  ],
  rsi: [{ day: '2026-11-26', value: 57 }, { day: '2026-11-27', value: 52 }],
}`

const stockTradeUsage = `import { useState } from 'react'
import { Button } from '@steady-ui/studio'
${stockChartSetup}

const trades = [
  { day: '2026-11-26', time: '09:40', side: '买入', shares: 100 },
  { day: '2026-11-27', time: '10:20', side: '卖出', shares: 100 },
]

export default function Example() {
  const [day, setDay] = useState(trades[0].day)
  const details = trades.filter(trade => trade.day === day)
  return <Theme theme="dark" windowType="browser">
    <StockChart stock={stock} day={day} onDayChange={setDay} />
    <h3>成交记录</h3>
    {trades.map(trade => <Button key={trade.day + trade.time}
      type="button" aria-pressed={day === trade.day} onClick={() => setDay(trade.day)}>
      {trade.day} {trade.time} {trade.side} {trade.shares} 股
    </Button>)}
    <h3>{day} 成交明细</h3>
    {details.length ? <ul>{details.map(trade =>
      <li key={trade.time}>{trade.time} {trade.side} {trade.shares} 股</li>
    )}</ul> : <p>当日无成交</p>}
  </Theme>
}`

const financeUsage: Record<string, string> = {
  'scatter-chart': `import { ScatterChart, RiskReturn, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const stocks = ${JSON.stringify(valuationGrowth.data, null, 2)}
const assets = ${JSON.stringify(chartExamples.RiskReturn.props.data.slice(0, 3), null, 2)}

export default function Example() {
  return <Theme theme="light" windowType="browser">
    <ScatterChart title="估值与营收增长" subtitle="按行业分组 · 2025 年末"
      data={stocks} labelKey="name" groupKey="sector"
      xAxis={{ key: 'pe', label: '市盈率', unit: '倍' }}
      yAxis={{ key: 'growth', label: '营收增长率', unit: '%' }}
      size={{ key: 'marketCap', label: '市值', unit: '亿元' }} />
    <RiskReturn data={assets} />
  </Theme>
}`,
  'stock-chart': `${stockChartSetup}

export default function Example() {
  return <Theme theme="dark"><StockChart stock={stock} /></Theme>
}`,
  'stock-watchlist': `import { useState } from 'react'
import { Theme, StockWatchlist } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const quotes = [
  { symbol: 'XH.TECH', name: '星河科技', price: 108, previousClose: 105, turnover: 3.2e8, closes: [100, 104, 103, 105, 108] },
  { symbol: 'SL.ENE', name: '松岭能源', price: 46, previousClose: 48, turnover: 2.1e8, closes: [46, 49, 47, 48, 46] },
]
export default function Example() {
  const [symbol, select] = useState(quotes[0].symbol)
  return <Theme theme="dark"><StockWatchlist quotes={quotes} selectedSymbol={symbol} onSelect={select} /></Theme>
}`,
  'stock-quote': `import { Theme, StockQuote } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return <Theme theme="dark">
    <StockQuote name="星河科技" symbol="XH.TECH · 虚构标的" sample
      currency="CNY" price={128.60} previousClose={125.42} asOf="示例时点 · 15:00"
      periods={[{ id: 'day', label: '分时', points: [
        { time: 0, label: '09:30', value: 124.80 },
        { time: 1, label: '12:00', value: 126.20 },
        { time: 2, label: '15:00', value: 128.60 },
      ] }]} />
  </Theme>
}`,
  'financial-overview': `import { Theme, FinancialOverview } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return <Theme theme="dark">
    <FinancialOverview company="星河科技" period="2025 财年" unit="亿元" sample
      sourceLabel="示例财报 · 全部为模拟数据"
      metrics={[{ id: 'revenue', label: '营业收入', color: 'blue', value: 186.42, previousValue: 158.90,
        quarters: [38.62, 43.15, 48.37, 56.28].map((value, i) => ({ label: 'Q' + (i + 1), value, previousValue: [34.3, 37.8, 40.1, 46.7][i] })),
      }]} />
  </Theme>
}`,
}

const studyUsages = {
  'market-heatmap': { component:'MarketHeatmap', props:`periodLabel="本周" stocks={[
    { symbol:'ABC', name:'示例科技', sector:'科技', marketCap:8e9, changePercent:2.4 }
  ]} onSelect={symbol => setSelected(symbol)}` },
  'earnings-events': { component:'EarningsEvents', props:`asOf="2026-11-27" events={[
    { disclosureDay:'2026-10-23', reportPeriod:'2026 Q3', actualEps:0.74, estimateEps:0.68 },
    { disclosureDay:'2027-02-19', reportPeriod:'2026 Q4', actualEps:null, estimateEps:0.81 }
  ]}` },
  'backtest-trades': { component:'BacktestTrades', props:`trades={[
    { id:'1', symbol:'ABC', side:'long', quantity:100, entryTime:'2026-11-02T09:35',
      exitTime:'2026-11-04T14:10', entryPrice:100, exitPrice:102, fees:8 }
  ]} equity={[
    {day:'2026-11-02',strategy:1,benchmark:1}, {day:'2026-11-03',strategy:1.005,benchmark:1.002},
    {day:'2026-11-04',strategy:1.0192,benchmark:1.01}
  ]}` },
  'seasonality': { component:'Seasonality', props:`symbol="ABC" prices={[
    {day:'2025-01-02',close:100},{day:'2025-06-02',close:105},
    {day:'2026-01-02',close:110},{day:'2026-06-02',close:113}
  ]}` },
}
for (const [slug, {component, props}] of Object.entries(studyUsages)) {
  const map = slug === 'market-heatmap'
  financeUsage[slug] = `${map ? "import { useState } from 'react'\n" : ''}import { Theme, ${component} } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  ${map ? "const [selected, setSelected] = useState<string | null>(null)\n  " : ''}return <Theme theme="dark"><${component} ${map ? 'selectedSymbol={selected} ' : ''}${props} /></Theme>
}`
}

const chartEntries = Object.entries(chartExamples)
const objectLiteral = (value: object) => '{ ' + Object.entries(value).map(([key, v]) =>
    key + ': ' + JSON.stringify(v)).join(', ') + ' }'

function sankeyUsage({ title, valueLabel, data }: typeof portfolioFlow | typeof conversionFlow) {
  return `import { SankeyChart, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const data = {
  nodes: [
${data.nodes.map(node => '    ' + objectLiteral(node) + ',').join('\n')}
  ],
  links: [
${data.links.map(link => '    ' + objectLiteral(link) + ',').join('\n')}
  ],
}

export default function Example() {
  return <Theme windowType="browser">
    <SankeyChart title="${title}" valueLabel="${valueLabel}" data={data} />
  </Theme>
}`
}
financeUsage['sankey-chart'] = sankeyUsage(portfolioFlow)

function sunburstUsage({ title, valueLabel, data }: typeof portfolioBreakdown | typeof featureBreakdown) {
  return `import { SunburstChart, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const data = [
${data.map(node => `  { label: ${JSON.stringify(node.label)}, children: [
${node.children.map(child => '    ' + objectLiteral(child) + ',').join('\n')}
  ] },`).join('\n')}
]

export default function Example() {
  return <Theme windowType="browser">
    <SunburstChart title="${title}" valueLabel="${valueLabel}" data={data} />
  </Theme>
}`
}
financeUsage['sunburst-chart'] = sunburstUsage(portfolioBreakdown)

function waffleUsage({ title, valueLabel, data }: typeof strategyOutcomes | typeof planMix) {
  return `import { WaffleChart, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const data = [
${data.map(row => '  ' + objectLiteral(row) + ',').join('\n')}
]

export default function Example() {
  return <Theme windowType="browser">
    <WaffleChart title="${title}" valueLabel="${valueLabel}" data={data} rows={10} columns={10} />
  </Theme>
}`
}
financeUsage['waffle-chart'] = waffleUsage(strategyOutcomes)

function gaugeUsage({ title, value, min, max, unit, ticks, sections }: typeof strategyRiskGauge | typeof serviceHealthGauge) {
  return `import { GaugeChart, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const sections = [
${sections.map(section => '  ' + objectLiteral(section) + ',').join('\n')}
]

export default function Example() {
  return <Theme windowType="browser">
    <GaugeChart title="${title}" value={${value}} min={${min}} max={${max}} unit="${unit}"
      ticks={[${ticks.join(', ')}]} sections={sections} />
  </Theme>
}`
}
financeUsage['gauge-chart'] = gaugeUsage(strategyRiskGauge)

function bulletUsage({ title, value, target, min, unit, ranges }: typeof strategyReturn | typeof conversionGoal) {
  return `import { BulletChart, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const ranges = [
${ranges.map(range => '  ' + objectLiteral(range) + ',').join('\n')}
]

export default function Example() {
  return <Theme windowType="browser">
    <BulletChart title="${title}" value={${value}} target={${target}} min={${min}}
      unit="${unit}" ranges={ranges} />
  </Theme>
}`
}
financeUsage['bullet-chart'] = bulletUsage(strategyReturn)

function radialBarUsage({ data, title, max, unit, valueLabel }: typeof strategyAttainment | typeof featureUsage) {
  return `import { RadialBarChart, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const data = [
${data.map(row => '  ' + objectLiteral(row) + ',').join('\n')}
]

export default function Example() {
  return <Theme windowType="browser">
    <RadialBarChart title="${title}" data={data} max={${max}} unit="${unit}" valueLabel="${valueLabel}" />
  </Theme>
}`
}
financeUsage['radial-bar-chart'] = radialBarUsage(strategyAttainment)

function radarUsage(example: typeof strategyScores | typeof productCapabilities) {
  const data = example.data.map(row => '  ' + objectLiteral(row) + ',').join('\n')
  const series = example.series.map(item => '  ' + objectLiteral(item) + ',').join('\n')
  return `import { RadarChart, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const data = [
${data}
]

const series = [
${series}
] as const

export default function Example() {
  return <Theme windowType="browser">
    <RadarChart title="${example.title}" data={data} dimensionKey="${example.dimensionKey}"
      series={series} max={${example.max}} unit="${example.unit}" />
  </Theme>
}`
}
financeUsage['radar-chart'] = radarUsage(strategyScores)
function compositeUsage(example: typeof revenueGrowth | typeof volumeClose) {
  return `import { CompositeChart, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const data = [
${example.data.map(row => '  ' + objectLiteral(row) + ',').join('\n')}
]

export default function Example() {
  return <Theme windowType="browser">
    <CompositeChart title="${example.title}" data={data} xKey="${example.xKey}"
      series={[
${example.series.map(series => '        ' + objectLiteral(series) + ',').join('\n')}
      ]}
    />
  </Theme>
}`
}
financeUsage['composite-chart'] = compositeUsage(revenueGrowth)
function funnelUsage({ label, valueLabel, color, data }: typeof stockScreen) {
  const stages = data.map(row => `  { label: '${row.label}', value: ${row.value} }`).join(',\n')
  return `import { FunnelChart, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const stages = [
${stages},
]

export default function Example() {
  return <Theme windowType="browser">
    <FunnelChart data={stages} label="${label}" valueLabel="${valueLabel}" color="${color}" />
  </Theme>
}`
}
financeUsage['funnel-chart'] = funnelUsage(stockScreen)
const heatmapComparisonUsage = `import { useState } from 'react'
import { CalendarHeatmap, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const returns = ${JSON.stringify(dailyReturns, null, 2)}
const activity = ${JSON.stringify(dailyActivity, null, 2)}

export default function Example() {
  const [day, setDay] = useState('')
  const shared = { month: '2026-02', day, onDayChange: setDay, withMonthLabel: false }
  return <Theme windowType="browser">
    <h3>2026 年 2 月</h3>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))', gap: 16 }}>
      <section><h4>每日收益</h4>
        <CalendarHeatmap {...shared} data={returns} label="每日收益" color="light-dark(#b43948, #ff8088)"
          negativeColor="light-dark(#007763, #3ec4af)" formatValue={v => (v > 0 ? '+' : '') + v + '%'} />
      </section>
      <section><h4>每日活动次数</h4>
        <CalendarHeatmap {...shared} data={activity} label="每日活动次数" formatValue={v => v + ' 次'} />
      </section>
    </div>
  </Theme>
}`
const holdingsCode = '[\n' + holdingWeights.map(row =>
  `  { label: '${row.label}', value: ${row.value}, color: '${row.color}' }`).join(',\n') + '\n]'
for (const [slug, name] of [['pie-chart', 'PieChart'], ['donut-chart', 'DonutChart']]) {
  financeUsage[slug] = `import { ${name}, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const holdings = ${holdingsCode}

export default function Example() {
  return <Theme windowType="browser">
    <${name} data={holdings} label="持仓占比"${name === 'DonutChart' ? " thickness={24} chartLabel={holdings.length + ' 类资产'}" : ''} />
  </Theme>
}`
}
const holdingComparisonUsage = `import { DonutChart, PieChart, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const holdings = ${holdingsCode}
const assets = holdings.filter(row => Number.isFinite(row.value) && row.value > 0)
const total = assets.reduce((sum, row) => sum + row.value, 0)
const percent = new Intl.NumberFormat('zh-CN', { style: 'percent', maximumFractionDigits: 1 })

export default function Example() {
  return <Theme windowType="browser">
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 16, maxWidth: 480 }}>
      <PieChart data={holdings} label="持仓占比饼图" withLegend={false} />
      <DonutChart data={holdings} label="持仓占比环形图" chartLabel={assets.length + ' 类资产'} withLegend={false} />
    </div>
    <ul aria-label="持仓占比" style={{ display: 'flex', flexWrap: 'wrap', gap: 12, listStyle: 'none', padding: 0 }}>
      {assets.map(row => <li key={row.label}>
        <span aria-hidden="true" style={{ color: row.color }}>● </span>{row.label} {percent.format(row.value / total)}
      </li>)}
    </ul>
  </Theme>
}`
const chartSources = Object.fromEntries(chartEntries.map(([, s]) => [s.slug, chartFamilies[s.group][0]]))
for (const [name, spec] of chartEntries) {
  const symbol = name
  financeUsage[spec.slug] = `import { Theme, ${symbol} } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const props = ${JSON.stringify(spec.props, null, 2)} as const

export default function Example() {
  return <Theme theme="dark"><${symbol} {...props} sample /></Theme>
}`
}
function financeEntries(group: keyof typeof chartFamilies): Entry[] {
  return chartEntries.filter(([, spec]) => spec.group === group).map(([name, spec]) => {
    return [spec.slug, spec.title, spec.english, spec.description,
      '移动鼠标或轻触图表查值。方向键切换观测，Home / End 跳到首末，Esc 收起高亮。标题栏可切换完整数据表。',
      group, `finance-${group}-examples`, name + 'Example', '']
  })
}

function investmentEntries(group: 'market' | 'portfolio' | 'research'): Entry[] {
  return investmentSpecs.filter(spec => spec[0] === group).map(([,slug,title,english,name,,description,interaction,setup,props]) => {
    financeUsage[slug] = `import { Theme, ${name} } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

${setup}

export default function Example() {
  return <Theme theme="dark"><${name} ${props} /></Theme>
}`
    return [slug,title,english,description,interaction,group,'investment-examples',name+'Example','']
  })
}

const genericChartEntries = Object.entries(genericChartExamples)
const chartPresets: Record<string, readonly string[]> = {
  ...Object.fromEntries(genericChartEntries.map(([, entry]) => [entry.slug, entry.presets])),
  'scatter-chart': ['risk-return'],
  sparkline: ['stock-watchlist'],
  'calendar-heatmap': ['portfolio-calendar'],
}
export function relatedCharts(id: string) {
  const slug = id.replace(/^codex-/, '')
  const related = chartPresets[slug] ?? Object.keys(chartPresets).filter(key => chartPresets[key].includes(slug))
  return related.flatMap(key => steadyCatalog.filter(item => item.id === 'codex-' + key))
}
const generalCharts: Entry[] = genericChartEntries.map(([name, item]) => {
  financeUsage[item.slug] = `import { Theme, ${name} } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

const props = ${JSON.stringify(item.props, null, 2)} as const

export default function Example() {
  return <Theme theme="light"><${name} {...props} /></Theme>
}`
  return [item.slug, item.title, item.english, item.description, item.description, 'charts', 'chart-examples', name + 'Example', '']
})

export const steadyLevels = [
  { id: 'basic', title: '基础组件', path: 'components/level-basic' },
  { id: 'charts', title: '通用图表', path: 'components/level-charts' },
  { id: 'business', title: '业务组件', path: 'components/level-business' },
  { id: 'templates', title: '页面模板', path: 'templates' },
] as const
type ComponentLevel = Exclude<typeof steadyLevels[number]['id'], 'templates'>
const sections: Section[] = [
  { id: 'page-layout', title: '页面骨架', description: '锁死画布底色、页头层级、卡片边界、筛选栏对齐与指标卡节奏的通用页面骨架。', category: 'base', entries: [
    ['page-shell', '页面外壳', 'PageShell', '统一工作台底布、页边距、最大宽度与区块纵向节奏。', '组合页头、筛选栏和指标卡，观察默认底布和响应式留白。', 'studioLayout', 'studio-layout-examples', 'PageShellExample', ''],
    ['page-header', '页面页头', 'PageHeader', '组合面包屑、页面标题、状态徽标与右侧主操作区。', '观察标题与操作区在宽窄屏下的自然换行。', 'studioLayout', 'studio-layout-examples', 'PageHeaderExample', ''],
    ['card', '通用卡片', 'Card', '锁死三层中性平面里的常规卡片底色、1px 细描边与标题/操作/底栏结构。', '切换摘要与明细视图，比较默认卡片与浮层强调卡的边界差异。', 'studioLayout', 'studio-layout-examples', 'CardExample', ''],
    ['filter-bar', '筛选工具栏', 'FilterBar', '将搜索框、下拉选择、分段切换与右侧重置动作锁在同一条 32px 水平线上。', '输入搜索词或切换状态，点击右侧按钮一键清空筛选。', 'studioLayout', 'studio-layout-examples', 'FilterBarExample', ''],
    ['stat-card', '指标卡与网格', 'StatCard & StatGrid', '默认等宽数字排版、克制涨跌语义徽章与可选迷你走势图。', '比较正负中性涨跌态与响应式 3 列网格。', 'studioLayout', 'studio-layout-examples', 'StatCardExample', ''],
  ] },
  { id: 'general-charts', title: '通用图表', description: '由调用方指定数据、指标和单位，可用于金融、运营或产品分析。', category: 'base', entries: [
    ...generalCharts,
    ['sankey-chart', '桑基图', 'SankeyChart', '用有向连线表示节点之间的流向，线宽随流量变化。', '按来源节点的全部流出计算每条连线的比例。点按连线或用键盘选中明细中的流向，可高亮对应项。', 'charts', 'sankey-examples', 'SankeyChartExample', ''],
    ['sunburst-chart', '旭日图', 'SunburstChart', '用多层环展示层级数据，外环在上一级的扇区内继续细分。', '明细列出各节点的数值和占上一级的比例。第一层以全图总值为分母。点按扇区或明细中的节点可突出对应项。', 'charts', 'sunburst-examples', 'SunburstChartExample', ''],
    ['waffle-chart', '华夫图', 'WaffleChart', '用等大的方格展示各类别占整体的比例。', '方格数按占比取整，表格按原始数量计算百分比。示例分别统计交易笔数和套餐用户数。', 'charts', 'waffle-examples', 'WaffleChartExample', ''],
    ['gauge-chart', '仪表盘', 'GaugeChart', '用自定义刻度和分段颜色显示当前值及所在区间。', '刻度由 min 和 max 决定，分段填写上界、名称和颜色。两组示例分别按风险评分和服务健康度配置。', 'charts', 'gauge-examples', 'GaugeChartExample', ''],
    ['bullet-chart', '子弹图', 'BulletChart', '在同一条刻度上对照实际值、目标线和分段区间。', '实心条从零起步，细竖线标记目标，背景色区分区间。实际值、目标值和区间边界都可直接读取。', 'charts', 'bullet-examples', 'BulletChartExample', ''],
    ['radial-bar-chart', '径向柱图', 'RadialBarChart', '用同心环比较数值，或用分段半环查看各项目标和总进度。', '分段半环按目标分配弧长，每段单独显示完成进度。悬停或聚焦查看单项，点击锁定，再次点击或按 Esc 解除。', 'charts', 'radial-bar-examples', 'RadialBarChartExample', ''],
    ['radar-chart', '雷达图', 'RadarChart', '按同一组维度，对照多个策略或产品的能力分布。', '维度按数据顺序从顶部顺时针排列，各组共享从零开始的刻度。点按或用方向键逐维度查值，也可切换为数据表。', 'charts', 'radar-examples', 'RadarChartExample', ''],
    ['composite-chart', '柱线组合图', 'CompositeChart', '按同一横轴对照数量与趋势，可为两种单位分别设置左右轴。', '序列默认使用左轴，指定 axis="right" 后独立计算右轴范围。点按或用方向键查看同一时点的两项读数。', 'charts', 'composite-examples', 'CompositeChartExample', ''],
    ['funnel-chart', '漏斗图', 'FunnelChart', '按流程顺序查看每一步的数量和转化率。', '转化率为本步数量除以上一步数量。首步或上一步为零时显示「—」。', 'charts', 'funnel-examples', 'FunnelChartExample', ''],
    ['calendar-heatmap', '日历热图', 'CalendarHeatmap', '按月、全年热图或逐日进度环查看日期数据。', '点选日期可联动同月热图。逐日目标模式按月连续滚动，方向键可跨月查值，回车选中日期后显示当天实际值、目标和达成率。', 'charts', 'calendar-heatmap-examples', 'CalendarHeatmapExample', ''],
    ['pie-chart', '饼图', 'PieChart', '按权重展示各类别占整体的比例。', '饼图和环形图使用同一份持仓数据、颜色和图例。', 'charts', 'sector-examples', 'PieChartExample', ''],
    ['donut-chart', '环形图', 'DonutChart', '按权重展示各类别占比，环心可放置摘要。', '调整 thickness 设置环宽，使用 chartLabel 设置中心文字。', 'charts', 'sector-examples', 'DonutChartExample', ''],
    ['sparkline', '迷你走势图', 'Sparkline', '在表格和指标卡里展示一组数值的走势。', '缺失观测处断线，单个观测显示为点，空数据用横杠占位。', 'charts', 'sparkline-examples', 'SparklineExample', ''],
    ['scatter-chart', '通用散点图', 'Scatter chart', '对照估值增长气泡图与风险收益散点图。', '用字段名指定两轴和点名，可选分组及气泡大小，也可直接传标准点。点按或用方向键查值，切到表格可查看全部记录。', 'portfolio', 'finance-portfolio-examples', 'ScatterChartExample', ''],
  ] },
  { id: 'finance', title: '股票与财务', description: '沿用 Codex 主题与基础组件的业务扩展，预览使用模拟数据。', category: 'blocks', entries: [
    ['stock-quote','股票行情卡','Stock quote','Codex 风格扩展：价格、涨跌、周期走势与行情摘要，使用虚构标的和模拟数据。','切换分时／1 月／1 年；在图表内移动鼠标、触摸或用方向键查值，加入或移出自选。涨跌色支持红涨绿跌与绿涨红跌。组件接收调用方数据，不请求实时行情。','finance','finance-examples','StockQuoteExample',''],
    ['stock-chart','K 线联动图','Linked stock chart','在看板中嵌入单只股票的日 K 线、成交量和技术指标。','点击成交记录定位到当天的 K 线；点选 K 线或用方向键切换交易日，查看当日全部成交。悬停可临时查值。','market','stock-watchlist-examples','StockChartExample',''],
    ['stock-watchlist','自选行情表','Stock watchlist','在自选股票间切换，查看最新价、涨跌幅和价格走势。','在表头切换全部自选、涨幅榜、跌幅榜或成交额榜。点击行或用键盘选择股票。成交额按传入的 turnover 排序。','market','stock-watchlist-examples','StockWatchlistExample',''],
    ['market-heatmap','市场热力图','Market heatmap','行业内按市值分配面积，颜色表示区间涨跌。','悬停或聚焦读取市值与涨跌，点击股票进入该标的的行情主图。','market','market-study-examples','MarketHeatmapExample',''],
    ...financeEntries('market'), ...investmentEntries('market'),
  ] },
  { id: 'finance-statements', title: '公司财务', description: '从报告期拆解利润、现金流、资产负债与营收结构。', category: 'blocks', entries: [
    ['financial-overview','财务概览卡','Financial overview','Codex 风格扩展：财年指标、同比变化与单季度对比，预览使用模拟数据。','切换指标或点击底部摘要，查看总额、同比及本期／上年同期对比柱。悬停或聚焦季度查值，点击固定、Esc 清除。支持缺失值与负数；数据、单位与来源由调用方提供。','finance','finance-examples','FinancialOverviewExample',''],
    ['earnings-events','财报事件卡','Earnings events','按披露日查看即将公布的财报与历史 EPS 差额。','同一份 events 传给事件卡与 K 线。E 标记按披露日定位，悬停读取报告期。','statements','market-study-examples','EarningsEventsExample',''],
    ...financeEntries('statements'),
  ] },
  { id: 'finance-portfolio', title: '组合与风险', description: '查看资产配置、收益贡献、相关性与风险收益分布。', category: 'blocks', entries: [
    ...financeEntries('portfolio'), ...investmentEntries('portfolio')] },
  { id: 'finance-research', title: '量化研究', description: '查看策略回测、收益分布、因子检验与参数实验。', category: 'blocks', entries: [
    ['backtest-trades','回测交易明细','Backtest trades','逐笔查看进出场、成交价、费用和净盈亏。','点击交易同时高亮净值与回撤区间，再点一次清除。未平仓交易延伸到最后一个观测日。','research','market-study-examples','BacktestTradesExample',''],
    ['seasonality','季节性走势叠加图','Seasonal chart','在同一日历轴比较各年累计涨跌与历史均值。','独立开关各年或均值。各年首个有效收盘归零，覆盖期内缺少交易记录的日历日沿用最近收盘。均值按当日有效年份等权计算。','research','market-study-examples','SeasonalityExample',''],
    ...financeEntries('research'), ...investmentEntries('research')] },
  { id: 'tabular-data', title: '表格与分页', description: '用自定义列和分页控件浏览业务记录。', category: 'base', entries: [
    ['table', '表格', 'Table', '自定义列、分组和排序的持仓明细。', '点击持仓市值切换排序。', 'table', 'table-examples', 'TableExample', ''],
    ['data-table', '大数据表格', 'DataTable', '按可见行渲染，固定表头和标识列，支持列显隐与跨页勾选。', '在筛选抽屉编辑草稿并应用，跨页选中记录后批量标记，或使用行内菜单。', 'dataTable', 'table-examples', 'DataTableExample', ''],
    ['data-grid', '可编辑数据网格', 'DataGrid', '独立于浏览型表格的电子表格级编辑网格，支持二维单元格选区、编辑校验、TSV 复制粘贴、撤销重做、列宽调整、列汇总与 CSV 导出。', '单击/拖选形成矩形选区，双击或按 Enter 编辑单元格，支持 Ctrl/Cmd+Z 撤销重做与整块粘贴校验。', 'dataGrid', 'studio-v40-examples', 'DataGridExample', ''],
    ['pagination', '分页', 'Pagination', '独立的页码控件，示例按页浏览成交记录。', '切换页码或使用上一页、下一页浏览成交。', 'pagination', 'table-examples', 'PaginationExample', ''],
  ] },
  { id: 'panels', title: '滚动与明细', description: '浏览有界面板、横排内容和键值明细。', category: 'base', entries: [
    ['spoiler','展开长内容','Spoiler','保留长说明的开头，展开后阅读全文。','点击「展开全部」或按 Enter，读完再收起。短内容不显示开关。','spoiler','studio-enhancements-examples','SpoilerExample',''],
    ['scroll-area','滚动区域','ScrollArea','在限制尺寸的区域内浏览研究日志。','聚焦后用方向键、Page Up、Page Down 或 End 浏览日志。','scrollArea','panel-examples','ScrollAreaExample',''],
    ['scroller','横向浏览','Scroller','用方向按钮或原生滚动浏览横排策略。','按左右按钮浏览，选择策略后更新参数。到头或到底时对应方向停用。','scroller','panel-examples','ScrollerExample',''],
    ['carousel','轮播','Carousel','基于原生 scroll-snap 的按页吸附轮播，带箭头、圆点导航与键盘切换。','点击圆点或用左右方向键切换卡片，窄屏同样平滑吸附。','carousel','studio-v40-examples','CarouselExample',''],
    ['data-list','键值明细','DataList','按字段和值展示一组参数，支持左右排列与上下排列。','查看策略的冻结参数。长文本会在可用宽度内换行。','dataList','panel-examples','DataListExample',''],
    ['timeline', '时间线', 'Timeline', '按时间展示阶段与运行记录。', '查看调仓步骤和当前阶段。', 'process', 'remaining-core-examples', 'TimelineExample', ''],
    ['table-of-contents', '页内目录', 'TableOfContents', '按标题跳转，并随正文滚动更新当前位置。', '点击小节，或滚动正文观察目录高亮。', 'process', 'remaining-core-examples', 'TableOfContentsExample', ''],
    ['overflow-list', '折叠列表', 'OverflowList', '收起横排中放不下的项目。', '从更多项目里选择行业，再调整窗口宽度。', 'anchored', 'remaining-core-examples', 'OverflowListExample', ''],
    ['number-formatter', '数字格式', 'NumberFormatter', '用同一接口显示金额、比例、零值和缺失值。', '查看本地化金额和百分比。', 'compact', 'remaining-core-examples', 'NumberFormatterExample', ''],
  ] },
  { id: 'actions', title: '按钮与选择', description: '从单个动作到少量互斥选项。', category: 'base', entries: [
    ['accordion','折叠组','Accordion','分组显示说明和表单，通过标题展开或收起。','用方向键、Home 或 End 移动到其他标题，再按 Enter 或空格展开。下方策略参数支持同时展开多组，收起后仍保留输入。','accordion','accordion-examples','AccordionExample',''],
    ['breadcrumbs','面包屑','Breadcrumbs','显示当前页面在多级导航中的位置。','点击上一级返回，当前页以文字呈现。','breadcrumbs','core-workflow-examples','BreadcrumbsExample',''],
    ['splitter','可调分栏','Splitter','让用户调整相邻两块面板的可用空间。','拖动中间分隔线，或聚焦后按方向键调整。Home 和 End 调到边界。','splitter','core-workflow-examples','SplitterExample',''],
    ['tabs','标签页','Tabs','在相关内容面板之间切换。','用左右方向键切换标签，Home 和 End 定位到首尾。','tabs','navigation-examples','TabsExample',''],
    ['stepper', '步骤导航', 'Stepper', '展示当前、已完成和后续步骤。', '点击下一步，也可返回已完成的步骤。', 'process', 'remaining-core-examples', 'StepperExample', ''],
    ['button','按钮','Button','主操作、次操作、轻量操作和危险操作。','试点击不同变体，观察反馈和禁用状态。','forms','form-examples','ButtonExample','buttons'],
    ['icon-button','图标按钮','Icon button','为工具栏提供带可访问名称的紧凑按钮。','悬停、Tab 聚焦，按 Enter 或 Space 触发。','forms','form-examples','IconButtonExample','buttons'],
    ['file-button','文件选择按钮','FileButton','给自定义按钮接入原生文件选择。','选择多个研究附件，重复选同一个文件也会触发选择。','fileSelection','file-field-examples','FileButtonExample',''],
    ['toolbar', '工具栏', 'Toolbar', '用键盘在同一组动作之间切换。', 'Tab 进入后用方向键浏览，按 Enter 应用区间。', 'compact', 'remaining-core-examples', 'ToolbarExample', ''],
    ['segmented','分段选择','Segmented control','用于少量互斥选项，提供稳定的选中背景。','按原版按钮组使用 Tab 聚焦、Enter 或空格切换；选中项在窄容器内保持可见。','controls','demos','SegmentedExample','fields'],
  ] },
  { id: 'studio-workflows', title: '表单与业务流程', description: '配置、编辑、筛选与详情。', category: 'base', entries: [
    ['form', '表单', 'Form', '统一管理字段、联动、异步校验和提交状态。', '输入“重复”检查异步校验。勾选通知可填写收件人。', 'studioWorkflow', 'form-workflow-examples', 'FormExample', ''],
    ['form-field', '表单字段', 'FormField', '统一显示标签、帮助与错误信息。', '修改确认值，检查跨字段校验。', 'studioWorkflow', 'form-field-workflow-examples', 'FormFieldExample', ''],
    ['form-list', '动态字段列表', 'FormList', '稳定标识的重复字段与批量提交。', '添加、移除收件人后提交，核对最终人数。', 'studioWorkflow', 'form-list-workflow-examples', 'FormListExample', ''],
    ['filter-builder', '组合筛选', 'FilterBuilder', '构建可嵌套的条件组。', '切换全部满足与任一满足，增删条件并观察结果。', 'studioWorkflow', 'filter-builder-workflow-examples', 'FilterBuilderExample', ''],
    ['saved-views', '保存视图', 'SavedViews', '保存并恢复筛选、排序、可见列等状态。', '输入关键词后保存快照，再修改并点击应用。', 'studioWorkflow', 'saved-views-workflow-examples', 'SavedViewsExample', ''],
    ['search-filter-bar', '搜索筛选栏', 'SearchFilterBar', '组合搜索、快速筛选和重置。', '切换已归档状态，或重置全部条件。', 'studioWorkflow', 'search-filter-bar-workflow-examples', 'SearchFilterBarExample', ''],
    ['async-boundary', '异步状态', 'AsyncBoundary', '统一加载、失败、空结果与正常显示。', '点击重试，观察加载和恢复。', 'studioWorkflow', 'async-boundary-workflow-examples', 'AsyncBoundaryExample', ''],
    ['editable-field', '原位编辑', 'EditableField', '在详情中编辑单个字段。', '按回车保存，Esc 取消。', 'studioWorkflow', 'editable-field-workflow-examples', 'EditableFieldExample', ''],
    ['descriptions', '详情列表', 'Descriptions', '展示标签和值构成的结构化信息。', '对照长文本与空值的不同显示。', 'studioWorkflow', 'descriptions-workflow-examples', 'DescriptionsExample', ''],
    ['detail-panel', '详情面板', 'DetailPanel', '在列表旁打开记录的完整信息。', '打开详情后使用 Esc 返回触发按钮。', 'studioWorkflow', 'detail-panel-workflow-examples', 'DetailPanelExample', ''],
    ['modal-form', '弹窗表单', 'ModalForm', '在独立浮层中编辑数据，阻止误关未保存的草稿。', '修改名称并保存，或取消检查放弃提醒。', 'studioWorkflow', 'modal-form-workflow-examples', 'ModalFormExample', ''],
    ['drawer-form', '抽屉表单', 'DrawerForm', '在独立浮层中编辑数据，阻止误关未保存的草稿。', '修改名称并保存，或取消检查放弃提醒。', 'studioWorkflow', 'drawer-form-workflow-examples', 'DrawerFormExample', ''],
    ['wizard', '分步向导', 'Wizard', '跨步骤保留输入，支持进入下一步前校验。', '输入名称后继续，可返回上一步修改。', 'studioWorkflow', 'wizard-workflow-examples', 'WizardExample', ''],
    ['provider', '全局配置', 'Provider', '集中配置语言、格式、密度和动效。', '切换语言查看货币、日期与搜索框文案。', 'studioWorkflow', 'provider-workflow-examples', 'ProviderExample', ''],
  ] },
  { id: 'fields', title: '表单控件', description: '输入、搜索、选项和日期。', category: 'base', entries: [
    ['pin-input','验证码输入','PinInput','逐格编辑验证码或安全码。','输入或粘贴 6 位数字。方向键换格，退格清除并向左移动。','pinInput','studio-enhancements-examples','PinInputExample',''],
    ['rating','星级评分','Rating','按整星或半星提交评分。','点击星星的半边，或 Tab 进入后用方向键按半星调整。','rating','studio-enhancements-examples','RatingExample',''],
    ['color-input','颜色输入','ColorInput','键入十六进制颜色，或通过色块打开选择器。','编辑 #RRGGBB，试用预设、取色面板和色相滑块。按 Esc 返回字段。','colorInput','studio-final-examples','ColorInputExample',''],
    ['input','文本输入','Text input','带标签、帮助文字与校验提示的单行输入。','清空项目名看错误状态；比较边框和只读样式。','forms','form-examples','InputExample','fields'],
    ['file-input','文件输入','FileInput','在表单里选择、清空并提交文件。','选择研究数据，确认文件名，或重置选择。','fileSelection','file-field-examples','FileInputExample',''],
    ['dropzone','文件拖放','Dropzone','拖放或选择文件，按类型和大小校验。','拖入 CSV 或 JSON 研究附件，或通过键盘打开文件选择器。','dropzone','data-utility-examples','DropzoneExample',''],
    ['file-upload-list','文件上传列表','FileUploadList','显示逐文件的进度、失败原因与操作。','通过拖放区域添加本地文件，查看读取结果并移除。','attachments','data-utility-examples','FileUploadListExample',''],
    ['password-input','密码输入','PasswordInput','保留密码字段的自动填充和显隐操作。','点击图标或用键盘切换显隐。','passwordInput','file-field-examples','PasswordInputExample',''],
    ['textarea','多行输入','Textarea','用于描述、备注和较长文本。','输入内容查看字数，试试换行和字数上限。','forms','form-examples','TextareaExample','fields'],
    ['json-input','JSON 输入','JsonInput','编辑 JSON 文本，检查语法并整理缩进。','故意删掉一个括号后失焦，再补全并格式化。','jsonInput','data-utility-examples','JsonInputExample',''],
    ['search-field','搜索输入','Search field','带搜索图标与清空动作的输入框。','输入 css，再清空；焦点会回到输入框。','forms','form-examples','SearchExample','search'],
    ['checkbox','复选框','Checkbox','支持选中、未选中、半选与禁用。','切换文件或全选，观察半选状态。','forms','form-examples','CheckboxExample','fields'],
    ['radio','单选组','Radio group','从一组选项中选择一项。','切换访问范围，也可以用方向键在选项间移动。','forms','form-examples','RadioExample','fields'],
    ['switch','开关','Switch','用于任务通知等二元偏好。','点击开关或按空格，观察状态切换。','controls','form-examples','SwitchExample','fields'],
    ['autocomplete','自动补全','Autocomplete','自由输入进行筛选，也可选用建议。','输入标的名称、代码或策略名称。方向键移动，Enter 选中建议，Esc 关闭建议并保留文字。','selection','investment-examples','AutocompleteExample',''],
    ['tags-input','标签输入','TagsInput','自由添加策略标签或研究关键词，也能从建议中选取。','用 Enter 提交，或一次粘贴多个关键词。空输入时按退格移除最后一个标签。','selection','core-workflow-examples','TagsInputExample',''],
    ['tree-select','树形选择','TreeSelect','展开层级并在完整树中选择末级选项。','用方向键展开层级，选中标的后可以清空。','hierarchy','core-workflow-examples','TreeSelectExample',''],
    ['cascader','级联选择','Cascader','按市场、行业、标的逐级选择。','进入下一级可用 Enter，点返回切回上一级。','hierarchy','core-workflow-examples','CascaderExample',''],
    ['combobox','可搜索单选','Combobox','输入文字查找策略，从候选项中选择一项。','输入策略名，用上下方向键移动、Enter 选择、Esc 关闭。','selection','selection-examples','ComboboxExample',''],
    ['combobox-popover', '弹层选择', 'ComboboxPopover', '从紧凑按钮打开搜索和候选选择。', '查找对照基准并选择，按 Esc 关闭。', 'anchored', 'remaining-core-examples', 'ComboboxPopoverExample', ''],
    ['multi-select','可搜索多选','MultiSelect','多选策略进行比较，或按行业筛选公司。','搜索后用方向键和 Enter 切换选项。清空搜索保留已选项，点击标签上的移除按钮可取消选择。','selection','selection-examples','MultiSelectExample',''],
    ['select','下拉选择','Select','带标签、选中状态和键盘导航的下拉列表。','用鼠标或键盘切换界面语言。','forms','form-examples','SelectExample','fields'],
    ['chip', '选择标签', 'Chip', '用紧凑标签呈现复选和单选状态。', '用鼠标或空格切换行业。', 'compact', 'remaining-core-examples', 'ChipExample', ''],
    ['fieldset', '字段分组', 'Fieldset', '为一组字段提供标题和统一禁用状态。', '锁定后，组内的参数字段全部停止编辑。', 'compact', 'remaining-core-examples', 'FieldsetExample', ''],
    ['pill', '标签', 'Pill', '显示标签并可提供移除按钮。', '移除一个研究标签。', 'compact', 'remaining-core-examples', 'PillExample', ''],
    ['pills-input', '标签输入框', 'PillsInput', '组装已选标签和普通输入框。', '输入关键词后按 Enter 添加，空输入时可以退格移除。', 'compact', 'remaining-core-examples', 'PillsInputExample', ''],
    ['number-input','数值输入','NumberInput','输入带步进和边界的数值。','清空字段保留空值，输入 0 表示零。','forms','numeric-examples','NumberInputExample',''],
    ['range-slider','区间滑块','RangeSlider','选择数值的上下限。','拖动任一手柄或用方向键调整市盈率，图表和明细同步筛选。重置区间保留行业。','forms','numeric-examples','RangeSliderExample',''],
    ['slider','滑块','Slider','在范围内选择字号等数值。','拖动滑块或按方向键，查看文字尺寸变化。','forms','form-examples','SliderExample','fields'],
    ['date-picker-input','日期区间','DatePickerInput','输入起止日期，或在日历中选取一段日期。','可连续点选两天，用方向键和回车选择，或清空日期范围。','dates','form-examples','DatePickerInputExample',''],
    ['date-input','日期输入','DateInput','键入日期或从日历选择一天。','输入 YYYY-MM-DD，或按 Alt + ↓ 打开日历，再按 Esc 返回输入框。','dateTime','date-time-examples','DateInputExample',''],
    ['month-picker-input','月份选择','MonthPickerInput','按年浏览月份并选择结算周期。','切换年份，查看范围外的月份，再选中一个可用月份。','dateTime','date-time-examples','MonthPickerInputExample',''],
    ['year-picker-input','年份选择','YearPickerInput','按十年浏览并选择报告年度。','切换十年，用方向键移到可选年份，按 Enter 选中。','dateTime','date-time-examples','YearPickerInputExample',''],
    ['quarter-picker-input','季度选择','QuarterPickerInput','选择财报季度，同时浏览各季度的月份范围。','切换年份，用方向键或鼠标选中季度，也可清空。','fiscalPicker','studio-final-examples','QuarterPickerInputExample',''],
    ['week-picker-input','周次选择','WeekPickerInput','按月浏览并选择从周一到周日的 ISO 周。','悬停或聚焦时整周高亮。切换到年末可查看跨年的周次。','fiscalPicker','studio-final-examples','WeekPickerInputExample',''],
    ['time-input','时间输入','TimeInput','分别编辑小时、分钟与秒。','用方向键调整聚焦的时间段，或用右侧按钮按分钟步进。','dateTime','date-time-examples','TimeInputExample',''],
    ['date-time-picker','日期与时间选择','DateTimePicker','在同一浮层选择一天和具体时间。','编辑日期和时间后点确定，或按 Esc 保留原值。','dateTime','date-time-examples','DateTimePickerExample',''],
    ['calendar','日期选择','Calendar','按月浏览并选择日期的日历面板。','切换月份，选择日期，或用方向键在网格内移动。','forms','form-examples','CalendarExample','fields'],
  ] },
  { id: 'overlays', title: '菜单与浮层', description: '在当前页面完成次要操作和确认。', category: 'base', entries: [
    ['action-bar','批量操作栏','ActionBar','集中处理表格或列表中的已选项。','勾选多份报告后批量归档，或按 Esc 清空选择。预览使用内嵌位置。','actionBar','studio-enhancements-examples','ActionBarExample',''],
    ['drawer','侧边抽屉','Drawer','从侧边打开筛选或其他辅助操作。','按 Esc、点击遮罩或关闭按钮后，焦点返回触发按钮。','drawer','navigation-examples','DrawerExample',''],
    ['menu','操作菜单','Action menu','带分组、子菜单和危险操作的菜单。','展开「导出」子菜单；也可用方向键与 Enter 操作。','overlays','surface-examples','MenuExample','overlays'],
    ['context-menu','上下文菜单','Context menu','右键、键盘和点击触发的上下文操作。','试右键、Shift+F10、勾选和子菜单；原生展示由宿主接入。','overlays','surface-examples','ContextMenuExample','overlays'],
    ['settings-popover','设置浮层','Settings popover','9种宽度与默认、菜单、评论三种外观，共用主题和焦点处理。','切换宽度和外观；Tab 编辑、Esc 或点击外部关闭。','overlays','surface-examples','SettingsPopoverExample','overlays'],
    ['popover','锚定浮层','Popover','附着于触发器的小表单或详情面板。','编辑并保存会话标题，或按 Esc 关闭。','overlays','surface-examples','PopoverExample','overlays'],
    ['hover-card', '悬停预览', 'HoverCard', '在触发器旁显示补充内容。', '悬停、键盘聚焦或点击查看说明，Esc 关闭。', 'anchored', 'remaining-core-examples', 'HoverCardExample', ''],
    ['tooltip','悬浮提示','Tooltip','解释图标操作，可附带快捷键。','悬停图标或用 Tab 聚焦，查看提示。','overlays','surface-examples','TooltipExample','tooltips'],
    ['dialog','对话框','Dialog','默认采用左对齐工作台布局（固定头尾与内部滚动），也支持紧凑确认与居中确认。','切换外观或宽度打开弹窗，试取消、保存或 Esc。','controls','surface-examples','DialogExample','overlays'],
    ['lightbox','图片预览','Lightbox','在独立浮层查看和缩放一组图片。','打开一张图，用方向键切换，放大后拖动滚动条查看细节，按 Esc 返回。','lightbox','studio-final-examples','LightboxExample',''],
    ['command-palette','命令面板','Command palette','集中搜索并筛选文件和快捷命令。','方向键、Home/End 选择；Enter 执行。启用 Vim 后可用 Ctrl+n/j/p/k；组合态不导航或提交。','overlays','surface-examples','CommandExample','search'],
  ] },
  { id: 'feedback', title: '状态与反馈', description: '表达进度、结果和无内容状态。', category: 'base', entries: [
    ['badge','状态徽标','Badge','保留原有语义色与描边，并提供25个原版变体。','对照 tone/outline 原有用法与新增 variant 的形状、颜色和尺寸。','feedback','surface-examples','BadgeExample','badges'],
    ['progress','进度条','Progress','展示已完成数量和总量，也支持进度未知的状态。','逐批导入成交记录，查看进度与完成数量。','progress','core-workflow-examples','ProgressExample',''],
    ['meter','计量条','Meter','表达带上下限与阈值语义色的容量或使用率，支持多段线性构成。','对照自动阈值色、危险态容量与多段上下文构成。','meter','studio-v40-examples','MeterExample',''],
    ['navigation-progress','导航进度','NavigationProgress','在窗口或容器顶部显示 2px 加载进度。','依次开始、推进并完成加载，完成后进度条自动收起。','navigationProgress','studio-final-examples','NavigationProgressExample',''],
    ['indicator','状态角标','Indicator','在控件或头像的角落显示数字或状态圆点。','点消息切换未读计数，查看在线头像右下角的状态点。','indicator','studio-final-examples','IndicatorExample',''],
    ['ring-progress','环形进度','RingProgress','用多段圆弧显示同一任务的完成构成。','悬停或用 Tab 查看每一段的说明，再继续索引。','ringProgress','studio-enhancements-examples','RingProgressExample',''],
    ['semi-circle-progress','半环进度','SemiCircleProgress','在较矮的区域显示单项进度。','切换弧线朝向及填充起点，比较同一个使用率。','ringProgress','studio-enhancements-examples','SemiCircleProgressExample',''],
    ['loading-overlay','加载遮罩','LoadingOverlay','等待回测等操作时，临时锁定内容区域。','开始模拟后表单暂停交互，结束模拟后继续编辑。','loadingOverlay','core-workflow-examples','LoadingOverlayExample',''],
    ['spinner','加载指示器','Spinner','在小空间内提示操作正在进行。','完成加载后可再次触发；减少动态效果时保留静态指示。','feedback','surface-examples','SpinnerExample','loading'],
    ['skeleton','骨架屏','Skeleton','占住内容位置，减少加载前后的跳动。','切换加载占位与实际内容。','feedback','surface-examples','SkeletonExample','loading'],
    ['empty-state','空状态','Empty state','说明没有结果，并提供下一步动作。','清空关键词或点重置搜索，返回会话结果。','feedback','surface-examples','EmptyExample','empty-states'],
    ['inline-alert','行内反馈','Inline alert','在相关内容旁呈现提示或错误。','点重试，观察错误和成功样式的切换。','feedback','surface-examples','AlertExample','feedback'],
    ['toast','轻量通知','Toast','在操作完成后显示可关闭的提示。','关闭当前通知，再点显示通知。','feedback','surface-examples','ToastExample','feedback'],
    ['toaster','通知队列','Toaster','按顺序展示多条可自动关闭或常驻的通知。','连续触发三条通知，关闭一条查看排队结果。失败通知可点击重试。','toaster','studio-final-examples','ToasterExample',''],
    ['notification-center','通知中心','NotificationCenter','可回看、按分类筛选、按日期分组、支持受控已读与单条动作的持久通知收件箱。','切换分类标签，点击单条动作或全部已读观察未读计数变化。','notificationCenter','studio-v40-examples','NotificationCenterExample',''],
    ['divider','分隔线','Divider','用于分组或分隔相邻操作。','对照水平与垂直分隔线。','feedback','surface-examples','DividerExample','dividers'],
  ] },
  { id: 'content-display', title: '内容展示', description: '展示文本、代码、文件层级和可展开内容。', category: 'base', entries: [
    ['avatar','头像与头像组','Avatar / AvatarGroup','显示个人头像和姓名缩写，头像组可折叠超出上限的成员。','展开成员查看完整头像组，再收起观察 +N 数量。','avatar','studio-final-examples','AvatarExample',''],
    ['collapsible','可折叠内容','Collapsible','共享展开、折叠和内容尺寸变化的基础部件。','改变内容高度，折叠后恢复计数；比较保留挂载、内容间距和动态效果。','controls','demos','CollapsibleExample','execution'],
    ['disclosure','轻量折叠块','Disclosure','带标题、旋转箭头与发丝分隔的一行式展开收起原语，替代原生 details。','点击摘要行展开或收起补充内容，比较 subtle 与 card 外观。','disclosure','studio-v35-examples','DisclosureExample',''],
    ['semantic-delta','双语义增量','SemanticDelta','区分市场收益涨跌（红涨绿跌/美股口径）与模型指标评分增量（绿升灰降）的等宽数值展示。','对照市场收益口径与模型评分增量，避免正数红色与晋级徽标冲突。','semanticDelta','studio-v35-examples','SemanticDeltaExample',''],
    ['markdown','Markdown 正文','Markdown typography','包含图片与图注、六级标题、行内格式、列表、引用、表格、代码、定义列表、折叠内容与脚注的长文排版。','向下阅读完整样张；查看图片原图、展开补充材料、往返脚注，并试用代码复制。切换主题、缩窄窗口可检查媒体缩放与独立滚动。使用时传入渲染后的内容。','content','workflow-examples','MarkdownExample','markdown'],
    ['code-block','代码块','Code block','带文件名、代码内容和复制动作。','点复制并粘贴到编辑器；窄屏可横向滚动。','content','workflow-examples','CodeBlockExample','markdown'],
    ['json-viewer','JSON 查看器','JsonViewer','逐层查看 JSON 对象、数组或单个值。','展开费用节点，试用全部折叠和复制 JSON。','jsonViewer','data-utility-examples','JsonViewerExample',''],
    ['highlight','关键词高亮','Highlight','在文本中标记匹配词，忽略大小写。','在日志查找框中输入 build 或冒号，观察命中位置。','textAccents','data-utility-examples','HighlightExample',''],
    ['mark','行内标记','Mark','使用暖色或语义色标记正文中的一段文字。','比较语义色，并切换明暗主题。','textAccents','data-utility-examples','MarkExample',''],
    ['kbd','键盘按键','Kbd','在界面说明中显示按键及组合快捷键。','比较不同尺寸按键的边界与文字对齐。','textAccents','data-utility-examples','KbdExample',''],
    ['file-tree','文件树','File tree','在工作区侧栏选中文件。','展开文件夹并切换文件，查看选中项和文件路径。','workflow','workflow-examples','FileTreeExample','workbench'],
    ['tree-view','树形视图','TreeView','面向任意业务层级的内嵌树形视图，支持导引线、键盘导航、单多选与行尾操作。','用方向键展开和浏览节点，点击行尾操作而不误触选中。','treeView','studio-v40-examples','TreeViewExample',''],
    ['terminal','终端输出','Terminal output','以等宽字体展示只读的命令输出。','查看并复制输出；示例不运行命令。','workflow','workflow-examples','TerminalExample','workbench'],
  ] },
  { id: 'conversation', title: '会话与消息', description: '从输入框子件到完整的会话记录。', category: 'blocks', entries: [
    ['agent-chat','智能体对话','Agent chat','1:1 复刻 AFK 的完整智能体会话套件：支持思考过程折叠、分类工具调用卡、文件变更摘要、@ 引用与 / 指令、排队提示、Todo 浮条、悬浮导览轨与紧凑窄栏模式。','切换浅色/深色与宽屏/紧凑模式；尝试展开本轮工具卡片与 Diff，输入 @ 或 / 唤出菜单，或点击模拟流式输出与排队提示交互。','agentChat','agent-chat-examples','AgentChatDemo','chat'],
    ['delete-dialog','删除聊天确认','Delete chat dialog','删除操作的紧凑确认弹窗。','打开后按 Esc 取消，或确认删除再恢复示例。','controls','demos','DeleteExample','overlays'],
    ['session-indicator','会话状态','Session indicator','侧栏会话的输出中、未读和需要输入三种状态。','比较旋转指示器、未读蓝点和需要输入胶囊；读屏可读出状态名称，减少动态效果时停止旋转。','feedback','surface-examples','SessionIndicatorExample','navigation'],
    ['composer','任务输入框','Composer','富文本输入区，支持附件、模型、推理强度与宿主发送状态。','切换提交键策略；Mac 使用 Command，Windows/Linux 使用 Control。Shift+Enter 换行；计划模式光标开头按 Backspace 返回默认。','controls','demos','ComposerExample','composer'],
    ['composer-add-menu','添加菜单','Composer add menu','输入框上方的分组菜单，包含文件、应用、项目、模式与插件动作。','选择上方菜单项，或点加号打开与输入框等宽的浮层。方向键、Home/End 和输入首字母导航，Enter 选择，Esc 关闭并返回加号。文件与计划模式可实际操作；其余动作由调用方接入。','composerAddMenu','composer-add-menu-examples','ComposerAddMenuExample','composer-add-menu'],
    ['attachments','附件条','Attachment bar','显示待发送文件，按项移除。','移除文件，再恢复初始附件。','controls','workflow-examples','AttachmentsExample','composer'],
    ['model-select','模型选择','Model select','分组说明、可滚动列表和当前模型勾选。','打开模型列表，试试滚动或用方向键和 Enter 选择。','modelPicker','workflow-examples','ModelExample','model-picker'],
    ['reasoning-effort','推理强度','Reasoning effort','输入栏的推理强度弹层，内含带刻度的滑块、默认值和模型入口。','拖动滑块或用方向键调档；点右上角恢复默认，点模型名称，原弹层向上展开并只显示模型列表。选完或按 Esc 返回推理强度。示例中的模型档位由调用方配置。','modelPicker','workflow-examples','ReasoningEffortExample','model-picker'],
    ['send-button','发送与停止','Send and stop','同一位置切换发送和停止动作。','点发送，再点停止，观察按钮和状态变化。','controls','workflow-examples','SendExample','composer'],
    ['transcript','会话记录','Conversation transcript','按顺序排列消息，呈现会话与生成状态。','试用回复下方的复制按钮。','workflow','demos','TranscriptExample','chat'],
    ['message-bubble','消息气泡','Message bubble','区分用户消息和助手回复，支持附件标签。','比较两种角色的排版，并复制助手回复。','workflow','workflow-examples','MessageExample','chat'],
  ] },
  { id: 'execution', title: '执行与审批', description: '呈现动作许可和只读输出。', category: 'blocks', entries: [
    ['browser-preview','浏览器预览','Browser preview','显示调用方提供的截图，支持收起后的封面裁切。','切换展开与收起；示例使用本地图片。','previews','preview-examples','BrowserPreviewExample','browser-preview'],
    ['agent-preview','智能体预览布局','Agent preview layout','按容器宽度切换上下堆叠与 410 px 侧栏预览。','打开或关闭预览，改变容器宽度查看 960 px 断点。','previews','preview-examples','AgentPreviewExample','agent-preview'],
    ['approval','执行审批卡','Execution approval','在会话内展示待审批的动作和处理结果。','点允许一次或拒绝，再重新打开审批。示例只更新状态。','controls','demos','ApprovalExample','execution'],
    ['ask-user-question','向用户提问','Ask user question','受控问卷卡，支持单选、多选、自由文本、图片选项与图片附件。','逐题作答、回看或跳过；切换四种输入，查看提交结果与关闭回调。','questions','workflow-examples','AskUserQuestionExample','ask-user-question'],
    ['run-log','执行记录','Execution log','折叠展示命令执行状态和输出。','点标题展开或收起输出。','workflow','workflow-examples','RunLogExample','execution'],
    ['pipeline-steps','实时流水线步骤','PipelineSteps','展示 AI Agent 后台多步执行进度、单步耗时、总耗时与自动修复计数。','检查待开始、进行中、完成与失败态，窄屏自动折列无溢出。','pipelineSteps','studio-v35-examples','PipelineStepsExample',''],
    ['agent-web-search','智能体网页搜索','AgentWebSearch','展示查询、访问页、去重来源数、域名叠标与可展开外链清单，并同步增强 AgentToolCard。','展开来源条目核对链接和站点信息，比较独立卡片与工具卡片内嵌效果。','agentChat','studio-v40-examples','AgentWebSearchExample',''],
    ['agent-limits-card','智能体额度卡','AgentLimitsCard','展示上下文窗口多段构成、延迟载入项、子项明细与套餐窗口额度及重置时间。','展开上下文构成与工具子明细，核对剩余容量与配额进度条。','agentLimits','studio-v40-examples','AgentLimitsCardExample',''],
  ] },
  { id: 'review-workspace', title: '审查与文件', description: '独立查看变更、评论和工作区文件。', category: 'blocks', entries: [
    ['review','代码差异审查','Diff review','切换变更文件和差异布局，并添加行内评论。','切换文件和单栏／双栏布局，再点加号发表评论。','workflow','demos','ReviewExample','review'],
    ['inline-comment','行内评论框','Inline comment','在差异行下提交或取消评论。','输入评论后发布，或取消编辑再重新打开。','workflow','workflow-examples','CommentExample','review'],
    ['file-workspace','文件工作区','File workspace','组合文件树、代码预览和终端输出。','选中另一个文件，折叠文件树，打开终端。','workflow','demos','WorkspaceExample','workbench'],
    ['kanban-board','任务看板','KanbanBoard','支持分列 WIP 计数、拖拽跨列、键盘/菜单移动与打开详情回调的工作台看板。','拖动任务卡片或用卡片右下角菜单跨列移动，点击卡片触发详情回调。','kanbanBoard','studio-v40-examples','KanbanBoardExample',''],
    ['event-calendar','事件日历','EventCalendar','月视图排期日历，支持同日多事件、溢出议程弹层、详情钻取与窄屏紧凑折叠。','点击事件查看详情，点击「+N 更多」查看当日全部议程并切回。','eventCalendar','studio-v40-examples','EventCalendarExample',''],
    ['media-gallery','媒体图库','MediaGallery','常驻主图、元信息、下载动作与缩略图条联动的工作区图库，点击主图无缝拉起 Lightbox 全屏缩放。','点按或用方向键切换缩略图，点击主图打开全屏预览。','mediaGallery','studio-v40-examples','MediaGalleryExample',''],
  ] },
  { id: 'navigation-settings', title: '导航与设置', description: '项目和会话组织，以及偏好配置。', category: 'blocks', entries: [
    ['summary-panel','详情侧栏槽位','Summary panel slots','组合来源、输出、动作、状态与子智能体头像。','切换密度、动态岛、卡片和禁用状态，悬停查看操作与滚动标签。','summary','summary-examples','SummaryPanelExample','navigation'],
    ['sidebar','项目会话侧栏','Project session sidebar','按项目分组，展示会话选中、输出中、未读和需要输入状态。','比较三个会话状态，展开或折叠项目，切换会话，或新建示例会话。','workflow','demos','SidebarExample','navigation'],
    ['settings-row','设置项','Settings row','将标题、解释文字与设置控件配对。','切换通知开关，观察设置项内的交互。','settings','workflow-examples','SettingsRowExample','settings'],
    ['settings','偏好设置区块','Settings panel','组合设置导航、分组、语言、外观和通知控件。','切换设置分类，试试外观预设和通知开关。','settings','demos','SettingsExample','settings'],
  ] },
]

const workflowExamples = import.meta.glob<string>('../examples/*-workflow-examples.tsx', {
  eager: true, query: '?raw', import: 'default',
})

// Show exactly the same example in the gallery and in a standalone consumer.
function workflowUsage(source: string) {
  const [imports, example] = source.split("import { SteadyExampleStage } from './demo-stage'")
  const body = example.slice(example.indexOf('function Example()'))
  return imports.replaceAll(/from '\.\.\/(?:core-entry|primitives\/[\w-]+)'/g, "from '@steady-ui/studio'") +
    `import { Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Preview() {
  const dark = typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches
  return <Theme theme={dark ? 'dark' : 'light'} windowType="browser"
    style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 12, maxWidth: 620, padding: 16, background: 'var(--cx-card-surface)' }}>
    <Example />
  </Theme>
}

` + body.trim()
}

const usageFiles = import.meta.glob<string>('../../../../workbench/examples/steady-ui-usage/*.tsx', {
  query: '?raw', import: 'default', eager: true,
})

function packageUsage(slug: string) {
  const workflow = workflowExamples[`../examples/${slug}-workflow-examples.tsx`]
  if (workflow) return workflowUsage(workflow)
  if (slug === 'file-upload-list') return packageUsage('dropzone')
  const source = financeUsage[slug] ?? usageFiles[`../../../../workbench/examples/steady-ui-usage/${slug}.tsx`]
  if (!source) throw new Error(`Missing steady-ui usage example: ${slug}`)
  return source.trimEnd()
}

let cardOrder = 0
const primarySource:Record<string,string>={
  'form': 'form.tsx',
  'form-field': 'form.tsx',
  'form-list': 'form.tsx',
  'filter-builder': 'filter-builder.tsx',
  'saved-views': 'filter-builder.tsx',
  'search-filter-bar': 'filter-builder.tsx',
  'async-boundary': 'business.tsx',
  'editable-field': 'business.tsx',
  'descriptions': 'business.tsx',
  'detail-panel': 'business.tsx',
  'modal-form': 'business.tsx',
  'drawer-form': 'business.tsx',
  'wizard': 'business.tsx',
  'provider': 'provider.tsx',
  'data-table': 'data-table.tsx', 'data-grid': 'data-grid.tsx',
  'file-upload-list': 'attachments.tsx',
  toaster:'toaster.tsx', avatar:'avatar.tsx', indicator:'indicator.tsx', 'color-input':'color-input.tsx',
  'quarter-picker-input':'fiscal-picker-input.tsx', 'week-picker-input':'fiscal-picker-input.tsx',
  'navigation-progress':'navigation-progress.tsx', lightbox:'lightbox.tsx',
  'ring-progress':'ring-progress.tsx', 'semi-circle-progress':'ring-progress.tsx', spoiler:'spoiler.tsx', disclosure:'disclosure.tsx', 'semantic-delta':'semantic-delta.tsx', 'pipeline-steps':'pipeline-steps.tsx', 'agent-chat':'blocks/agent-chat/agent-chat.tsx',
  meter:'meter.tsx', 'tree-view':'tree-view.tsx', 'notification-center':'notification-center.tsx', 'agent-web-search':'blocks/agent-chat/web-search.tsx', 'agent-limits-card':'agent-limits-card.tsx',
  carousel:'carousel.tsx', 'kanban-board':'kanban-board.tsx', 'event-calendar':'event-calendar.tsx', 'media-gallery':'media-gallery.tsx',
  'action-bar':'action-bar.tsx', 'pin-input':'pin-input.tsx', rating:'rating.tsx',
  'date-input':'date-input.tsx', 'month-picker-input':'period-picker-input.tsx', 'year-picker-input':'period-picker-input.tsx',
  'time-input':'time-input.tsx', 'date-time-picker':'date-time-picker.tsx',
  'page-shell':'studio-layout.tsx', 'page-header':'studio-layout.tsx', 'card':'studio-layout.tsx', 'filter-bar':'studio-layout.tsx', 'stat-card':'studio-layout.tsx',
  'file-button':'file-selection.tsx', 'file-input':'file-selection.tsx', 'password-input':'password-input.tsx',
  'json-input':'json-input.tsx', 'json-viewer':'json-viewer.tsx', dropzone:'dropzone.tsx',
  highlight:'text-accents.tsx', mark:'text-accents.tsx', kbd:'text-accents.tsx',
  'timeline':'process-navigation.tsx', 'table-of-contents':'process-navigation.tsx', 'overflow-list':'anchored-tools.tsx', 'number-formatter':'compact-controls.tsx', 'stepper':'process-navigation.tsx', 'toolbar':'compact-controls.tsx', 'combobox-popover':'anchored-tools.tsx', 'chip':'compact-controls.tsx', 'fieldset':'compact-controls.tsx', 'pill':'compact-controls.tsx', 'pills-input':'compact-controls.tsx', 'hover-card':'anchored-tools.tsx',
  'scroll-area':'scroll-area.tsx', scroller:'scroller.tsx', 'data-list':'data-list.tsx',
  'tags-input':'combobox.tsx', progress:'progress.tsx', 'loading-overlay':'loading-overlay.tsx',
  breadcrumbs:'breadcrumbs.tsx', 'tree-select':'hierarchy-select.tsx', cascader:'hierarchy-select.tsx', splitter:'splitter.tsx',
  'accordion':'accordion.tsx','autocomplete':'combobox.tsx','sankey-chart':'sankey-chart.tsx','sunburst-chart':'sunburst-chart.tsx','waffle-chart':'waffle-chart.tsx','gauge-chart':'gauge-chart.tsx','bullet-chart':'bullet-chart.tsx','radial-bar-chart':'radial-bar-chart.tsx','radar-chart':'radar-chart.tsx','composite-chart':'composite-chart.tsx','funnel-chart':'funnel-chart.tsx','calendar-heatmap':'calendar-heatmap.tsx','pie-chart':'sector-chart.tsx','donut-chart':'sector-chart.tsx',sparkline:'sparkline.tsx','number-input':'number-input.tsx','range-slider':'range-slider.tsx',drawer:'drawer.tsx',tabs:'tabs.tsx','date-picker-input':'date-picker-input.tsx',combobox:'combobox.tsx','multi-select':'combobox.tsx',table:'table.tsx',pagination:'pagination.tsx',...Object.fromEntries(genericChartEntries.map(([, item]) => [item.slug, item.file])),...chartSources,'scatter-chart':'scatter-chart.tsx',...Object.fromEntries(investmentSpecs.map(s => [s[1], s[5]+'.tsx'])),...Object.fromEntries(Object.keys(studyUsages).map(slug => [slug, slug+'.tsx'])),'stock-chart':'stock-chart.tsx','stock-watchlist':'stock-watchlist.tsx','stock-quote':'finance.tsx','financial-overview':'finance.tsx','summary-panel':'summary-panel.tsx','context-menu':'context-menu.tsx','settings-popover':'settings-popover.tsx',collapsible:'collapsible.tsx',dialog:'dialog.tsx','delete-dialog':'delete-dialog.tsx',sidebar:'workflow.tsx'}
export const steadyCatalogSections = sections.map(({ entries, category, ...section }) => ({
  ...section,
  level: (section.id === 'general-charts' ? 'charts' : category === 'base' ? 'basic' : 'business') as ComponentLevel,
  items: entries.map(([slug, title, english, description, interaction, family, demo, , reference]): CatalogEntry => {
    const closure = sourceFiles([...families[family], `${demo}.tsx`, 'demo-stage.tsx', 'demos.css', ...demos[demo]])
    const primary = primarySource[slug] ? resolveSourceKey(primarySource[slug]) : undefined
    const files=primary?[primary,...closure.filter(file=>file!==primary)]:closure
    return {
    id: `codex-${slug}`, title, english, category, description, cardOrder: cardOrder++, new: family === 'finance' || family in chartFamilies,
    snippets: slug === 'segmented' ? [{ label: '切换不同长度的任务列表', code: packageUsage('segmented-panels') }]
      : slug === 'data-table' ? [{ label: '暂存筛选与跨页批量操作', code: packageUsage('data-table').replace('export default LargeTableExample', 'export default BusinessTableExample') }]
      : slug === 'series-chart' ? [{ label: '正负堆叠与转化图表', code: packageUsage('chart-enhancements') }]
      : slug === 'breadcrumbs' ? [{ label: '折叠中间路径', code: packageUsage('overflow-breadcrumbs') }]
      : slug === 'stock-chart' ? [{ label: '与交易明细双向联动', code: stockTradeUsage }]
      : slug === 'sankey-chart' ? [{ label: '产品用户转化路径', code: sankeyUsage(conversionFlow) }]
      : slug === 'sunburst-chart' ? [{ label: '产品功能按模块使用分布', code: sunburstUsage(featureBreakdown) }]
      : slug === 'waffle-chart' ? [{ label: '产品套餐用户占比', code: waffleUsage(planMix) }]
      : slug === 'gauge-chart' ? [{ label: '产品服务健康度', code: gaugeUsage(serviceHealthGauge) }]
      : slug === 'bullet-chart' ? [{ label: '产品转化目标', code: bulletUsage(conversionGoal) }]
      : slug === 'radial-bar-chart' ? [{ label: '产品功能使用率', code: radialBarUsage(featureUsage) },
        { label: '分段目标半环', code: packageUsage('radial-bar-goals') }]
      : slug === 'radar-chart' ? [{ label: '产品能力', code: radarUsage(productCapabilities) }]
      : slug === 'composite-chart' ? [{ label: '成交量与收盘价', code: compositeUsage(volumeClose) }]
      : slug === 'funnel-chart' ? [{ label: '用户转化', code: funnelUsage(userConversion) }]
      : slug === 'calendar-heatmap' ? [{ label: '每日收益与活动次数联动', code: heatmapComparisonUsage },
        { label: '全年构建活动', code: packageUsage('calendar-heatmap-year') },
        { label: '跨月逐日目标环', code: packageUsage('calendar-heatmap-goals') }]
      : slug === 'pie-chart' || slug === 'donut-chart' ? [{ label: '并排比较持仓占比', code: holdingComparisonUsage }]
      : slug === 'sparkline' ? [{ label: '表格中的走势', code: packageUsage('sparkline-table') }, { label: '指标卡中的走势', code: packageUsage('sparkline-card') }]
      : slug === 'range-slider' ? [{ label: '按行业和市盈率联动图表与明细', code: packageUsage('valuation-range') }]
      : slug === 'file-input' ? [{ label: '受控多文件选择', code: packageUsage('file-input-multiple') }]
      : slug === 'tags-input' ? [{ label: '受控研究关键词与批量粘贴', code: packageUsage('tags-input-keywords') }]
      : slug === 'accordion' ? [{ label: '受控多开策略参数', code: packageUsage('accordion-strategy-fields') }]
      : slug === 'autocomplete' ? [{ label: '策略列表搜索', code: packageUsage('autocomplete-strategies') }]
      : slug === 'multi-select' ? [{ label: '按选中行业筛选数据', code: packageUsage('industry-filter') }]
      : slug === 'pagination' ? [{ label: '成交记录的筛选与分页', code: packageUsage('paged-trades') }] : [],
    dependencies: sourceDependencies(files),
    example: packageUsage(slug),
    files: files.map((file) => `steady-ui/${file}`),
    local: { interaction, referenceSlug: reference },
    }
  }),
 })).sort((a,b) => steadyLevels.findIndex(l => l.id === a.level) - steadyLevels.findIndex(l => l.id === b.level))
export const steadyCatalog = steadyCatalogSections.flatMap(({ items }) => items)

export const steadyDemoById = Object.fromEntries(sections.flatMap(({ entries }) => entries.map(
  ([slug, , , , , , demo, symbol]) => [`codex-${slug}`, { file: `examples/${demo}.tsx`, symbol }],
)))

const assembly = ['templates.tsx', 'desktop-session.tsx', 'desktop-session.css', 'desktop-shell.tsx', 'desktop-shell.css', 'resource-card.tsx', 'resource-card.css', 'desktop-session-data.ts', 'desktop-icons.tsx', 'desktop-media.json', 'fixtures.ts', ...settings, ...content, ...composerAddMenu, ...overlays]
export const steadyTemplates: readonly TemplateSpec[] = [
  ...([
    ['market-board','市场看板','MarketBoard','同一区间比较指数与股票池，联动收益曲线和入池股数。',['pool-ranking','pool-trend']],
    ['portfolio-workspace','个人投资与持仓','Portfolio','按账户、资产类别和快照日期查看资金流、收益、持仓与成交。',['account-overview','portfolio-calendar','portfolio-ledger']],
    ['quant-research','量化研究工作台','QuantResearch','从策略参数和稳定性比较追踪到调仓、逐日账本与研究证据。',['strategy-list','strategy-config','strategy-comparison','selection-evidence','rebalance-replay','strategy-report','research-canvas']]
  ] as const).map(([id,title,name,description,slugs])=>({
    id,title,group:'股票与财务',description,note:'默认预览使用模拟数据，独立使用时可传入自己的数据。',
    usage:`import { ${name}Template } from '@steady-ui/studio/templates'\nimport '@steady-ui/studio/styles.css'\n\nexport default function Example() {\n  return <${name}Template initialTheme="dark" />\n}`,
    reference:'',files:['investment-workspaces.tsx'],components:slugs.map(slug=>'codex-'+slug)
  })),
  { id: 'stock-workspace', title: '自选行情工作台', group: '股票与财务', description: '从自选表切换股票，按交易日联动查看 K 线、成交量和 MACD / RSI。',
    note: '模板默认展示六只虚构股票。传入 stocks 替换行情与指标，turnover 和 marketCap 使用统一币种。按 sector 分组展示热力图，earnings 同时驱动财报卡和 K 线披露日标记。day 与 disclosureDay 使用交易所当地日期 YYYY-MM-DD。',
    usage: "import { StockWorkspaceTemplate } from '@steady-ui/studio/templates'\nimport '@steady-ui/studio/styles.css'\n\nexport default function App() {\n  return <StockWorkspaceTemplate initialTheme=\"dark\" />\n}",
    reference: '', files: ['stock-workspace.tsx', 'stock-chart.tsx', 'stock-workspace-model.ts'], components: ['codex-stock-chart','codex-stock-watchlist','codex-market-heatmap','codex-earnings-events','codex-candlestick','codex-macd','codex-rsi','codex-segmented'] },
  { id: 'studio-workbench', title: 'Steady UI 智能体工作台', group: '智能体工作台', description: '两栏低噪 AI 交付控制台，集成项目会话树、工具执行时间线、内联 Diff 与右侧审查抽屉。',
    note: '完全基于 @steady-ui/studio 公开的 AgentChat、Review、FileWorkspace 与 CommandPalette 组合而成，默认展示本地模拟工具调用记录。',
    usage: "import { StudioWorkbenchTemplate } from '@steady-ui/studio/templates'\nimport '@steady-ui/studio/styles.css'\n\nexport default function App() {\n  return <StudioWorkbenchTemplate initialTheme=\"dark\" />\n}",
    reference: '', files: ['studio-workbench.tsx', 'studio-workbench.css', 'studio-workbench-data.ts'], components: ['codex-agent-chat','codex-review','codex-file-workspace','codex-command-palette','codex-badge'] },
  { id: 'analytics-dashboard', title: '业务数据分析后台', group: '数据与分析', description: '高密度 BI 与业务监控工作台，集成四联 KPI Sparkline、柱线组合趋势图、渠道环形图与可排序服务明细表。',
    note: '完全基于 @steady-ui/studio 公开的 CompositeChart、DonutChart、Sparkline、Table、Segmented 与 Badge 组装而成，支持时间周期切换、状态筛选、列排序及明暗双端适配。',
    usage: "import { AnalyticsDashboardTemplate } from '@steady-ui/studio/templates'\nimport '@steady-ui/studio/styles.css'\n\nexport default function App() {\n  return <AnalyticsDashboardTemplate initialTheme=\"dark\" />\n}",
    reference: '', files: ['analytics-dashboard.tsx', 'analytics-dashboard.css', 'analytics-dashboard-data.ts'], components: ['codex-composite-chart','codex-donut-chart','codex-sparkline','codex-table','codex-segmented','codex-badge'] },
  { id: 'desktop-session', title: 'Steady UI 桌面会话', group: '智能体工作台', description: '组合项目侧栏、会话、审批、文件变更和上下文面板，支持本地交互。',
    note: '默认展示最新截图中的会话，审批场景见会话工作台。当前仍有像素差异，尚未通过整页一致性验收。',
    comparison: '/parity/codex-templates/index.html?template=desktop-session',
    usage: "import { DesktopSessionTemplate } from '@steady-ui/studio/templates'\nimport '@steady-ui/studio/styles.css'\n\nexport default function App() {\n  return <DesktopSessionTemplate initialTheme=\"dark\" />\n}",
    reference: 'execution', files: ['desktop-session.tsx', ...assembly], components: ['codex-summary-panel','codex-sidebar','codex-message-bubble','codex-markdown','codex-approval','codex-badge','codex-review','codex-composer','codex-composer-add-menu','codex-model-select','codex-command-palette'] },
  { id: 'session', title: 'Steady UI 会话工作台', group: '智能体工作台', description: '在项目侧栏切换会话，发送任务，试审批和查看更改。',
    note: '复用同一桌面外壳，对照上一张审批截图。当前仍有像素差异，文件详情和回复为本地演示数据。', comparison: '/parity/codex-templates/index.html?template=session',
    reference: 'execution', files: [...assembly, ...settings], components: ['codex-sidebar','codex-composer','codex-attachments','codex-model-select','codex-reasoning-effort','codex-send-button','codex-transcript','codex-message-bubble','codex-approval','codex-run-log','codex-delete-dialog','codex-review','codex-file-workspace'] },
  { id: 'review-workspace', title: '代码审查工作台', group: '智能体工作台', description: '让 Diff、行内评论、文件树和终端在同一页联动。',
    note: '共享组件已接入独立 Diff 引擎、原版配色和样式；patch 解析、行映射与明暗主题有原版对照记录。工作台使用演示内容，整页像素尚未验收。', comparison: '/parity/codex-templates/index.html?template=review-workspace',
    reference: 'review', files: [...assembly, ...settings], components: ['codex-review','codex-inline-comment','codex-file-workspace','codex-file-tree','codex-terminal','codex-segmented'] },
  { id: 'settings', title: 'Steady UI 设置', group: '偏好与配置', description: '浏览通用、外观和通知，试着切换主题和偏好。',
    note: '按发布源码补齐通用、外观高级选项和通知策略，支持主题颜色、字体、导入导出及串行保存。系统服务由宿主提供，示例仅保存当前页面状态；整页像素尚未验收。', comparison: '/parity/codex-templates/index.html?template=settings',
    reference: 'settings', files: [...assembly, ...settings], components: ['codex-settings','codex-settings-row','codex-switch','codex-segmented'] },
].map((item) => {
  const entry=resolveSourceKey(item.files[0]),closure=sourceFiles(item.files)
  return {...item,files:[entry,...closure.filter(file=>file!==entry)].map(file=>`steady-ui/${file}`)}
})
