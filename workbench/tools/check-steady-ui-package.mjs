import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { preview, build } from 'vite'
import { launchTestBrowser } from './test-browser.mjs'
import { checkInstalledManifest } from './package-artifact.mjs'
import {componentAuditContract,changedContractFiles} from './codex-component-audit-contract.mjs'

const root = fileURLToPath(new URL('..', import.meta.url)), repoRoot = path.resolve(root, '..'), pkg = path.join(repoRoot, 'packages/studio')
const out = path.join(root, 'parity/consolidation', 'consumer-' + new Date().toISOString().replace(/[:.]/g, '-'))
const temporary = await fs.mkdtemp(path.join(os.tmpdir(), 'steady-ui-consumer-'))
const consumerBuildDir='build'
await fs.mkdir(out, {recursive: true})
const consumerContract = () => componentAuditContract({ original: false })
const report = {checks: [], errors: [], output: out, standalone: true,candidateContract:await consumerContract()}
const run = (command, args, cwd = root) => {const result = spawnSync(command, args, {cwd, encoding: 'utf8', timeout: 180000}); assert.equal(result.status, 0, result.stderr + result.stdout); return result.stdout}
let server, browser, page
async function check(name, action) { const row = {name, passed: false}; report.checks.push(row); try {await action(); row.passed = true} catch (error) {row.error = String(error.stack); throw error} }
const snapshot = () => page.evaluate(() => window.steadyPackage.snapshot())
const configure = value => page.evaluate(value => window.steadyPackage.configure(value), value)
const clear = () => page.evaluate(() => window.steadyPackage.clear())
const editor = () => page.locator('form .ProseMirror')
const selectEnd = () => page.evaluate(() => {const ref = window.steadyPackage.ref(); ref.focus(); ref.setTextSelection(ref.getText().length)})
try {
  const archive = process.argv[2]
  let filename
  if (archive) {
    filename = path.basename(archive)
    await fs.copyFile(path.resolve(archive), path.join(temporary, filename))
  } else {
    run(process.execPath, [path.join(root, 'tools/build-steady-ui.mjs')])
    filename = JSON.parse(run('npm', ['pack', '--ignore-scripts', '--json', '--pack-destination', temporary], pkg))[0].filename
  }
  const bytes = await fs.readFile(path.join(temporary, filename))
  report.tarball = {name: filename, sha256: createHash('sha256').update(bytes).digest('hex'), bytes: bytes.length}
  await fs.writeFile(path.join(out, filename), bytes)
  await fs.cp(path.join(root, 'examples/steady-ui'), temporary, {recursive: true})
  report.consumerSources=Object.fromEntries(await Promise.all(['main.tsx','host-interactions.tsx','check-ssr.mjs','host.css','index.html'].map(async file=>[file,createHash('sha256').update(await fs.readFile(path.join(temporary,file))).digest('hex')])))
  await fs.writeFile(path.join(temporary, 'package.json'), JSON.stringify({private: true, type: 'module', dependencies: {'@steady-ui/studio': `file:./${filename}`, react: '19.3.1', 'react-dom': '19.3.1'}, devDependencies: {'@types/react': '19.3.0', '@types/react-dom': '19.3.0'}}))
  run('npm', ['install', '--prefer-offline', '--ignore-scripts', '--no-audit', '--no-fund'], temporary)
  checkInstalledManifest(pkg, path.join(temporary, 'node_modules/@steady-ui/studio'))
  await check('Plain Node ESM renders the packed public APIs, historical dates and sparse charts', async () => {
    run(process.execPath, ['check-ssr.mjs'], temporary)
    const css = await fs.readFile(path.join(temporary, 'node_modules/@steady-ui/studio/dist/styles.css'), 'utf8')
    assert.match(css, /\.xterm-helper-textarea/)
    const financeCss = await fs.readFile(path.join(temporary, 'node_modules/@steady-ui/studio/dist/finance/styles.css'), 'utf8')
    for (const sheet of [css, financeCss]) {
      assert.match(sheet, /\.cx-sector-chart/)
      assert.match(sheet, /\.cx-funnel-chart/)
      assert.match(sheet, /\.cx-calendar-heatmap/)
      assert.match(sheet, /\.cx-radar-grid/)
      assert.match(sheet, /\.cx-radial-track/)
      assert.match(sheet, /\.cx-bullet-track/)
      assert.match(sheet, /\.cx-gauge-track/)
      assert.match(sheet, /\.cx-waffle-grid/)
      assert.match(sheet, /\.cx-sunburst-node/)
      assert.match(sheet, /\.cx-sankey-route/)
    }
  })
  await check('Strict browser hosts resolve package declarations and public styles in Bundler and NodeNext', async () => {
    await fs.writeFile(path.join(temporary, 'strict-consumer.tsx'), `import { Accordion, AccordionItem, Autocomplete, Button, type AutocompleteOption } from '@steady-ui/studio'
import { CashFlow, PieChart, DonutChart, CalendarHeatmap, Theme, type SectorDatum, type CalendarHeatmapData } from '@steady-ui/studio/finance'
import { ReturnCurve } from '@steady-ui/studio/return-curve'
import { FunnelChart, type FunnelStage, CompositeChart, type CompositeSeries } from '@steady-ui/studio/finance'
import { RadarChart, type RadarSeries } from '@steady-ui/studio/finance'
import { RadialBarChart, type RadialBarDatum } from '@steady-ui/studio/finance'
import { BulletChart, type BulletChartRange } from '@steady-ui/studio/finance'
import { GaugeChart, type GaugeChartSection } from '@steady-ui/studio/finance'
import { WaffleChart, type WaffleDatum } from '@steady-ui/studio/finance'
import { SunburstChart, type SunburstNode } from '@steady-ui/studio/finance'
import { SankeyChart, type SankeyChartData } from '@steady-ui/studio/finance'
import '@steady-ui/studio/styles.css'
import '@steady-ui/studio/finance/styles.css'
import '@steady-ui/studio/return-curve/styles.css'
import '@steady-ui/studio/styles/Button'
import '@steady-ui/studio/styles/SteadyPagination'
import '@steady-ui/studio/styles/DataGrid.css'
import { Provider } from '@steady-ui/studio'
import { defineLocale, jaJP, type LocalePack } from '@steady-ui/studio/locales'
const french: LocalePack = defineLocale({ locale: 'fr', messages: { save: 'Enregistrer' } })
export const localized = <Provider locale="fr-CA" locales={[french, jaJP]}><Button>OK</Button></Provider>
export const disclosure = <Accordion multiple value={['cost']} onChange={items => items.join()}>
  <AccordionItem value="cost" title="成本"><Button>检查</Button></AccordionItem>
</Accordion>
const suggestions: readonly AutocompleteOption[] = [{ value: 'XH', label: '星河科技' }]
export const lookup = <Autocomplete label="标的" options={suggestions} onChange={text => text.trim()} />
const assets: readonly SectorDatum[] = [{ label: 'A', value: 1 }, { label: 'B', value: null }]
const records = [{ day: '周一', volume: 10, price: 8.5 }]
const series: CompositeSeries<typeof records[number]>[] = [
  { key: 'volume', mark: 'bar', label: '成交量' },
  { key: 'price', mark: 'line', axis: 'right', label: '收盘价' },
]
const conversion: SankeyChartData = { nodes: [{ id: 'a', label: '访问' }, { id: 'b', label: '注册' }], links: [{ source: 'a', target: 'b', value: 30 }] }
export const sankey = <SankeyChart data={conversion} formatValue={v => v + ' 人'} />
const holdings: readonly SunburstNode[] = [{ label: '权益类', children: [{ label: 'ETF', value: 100 }] }]
export const sunburst = <SunburstChart data={holdings} formatValue={v => v + ' 万元'} />
const outcomes: readonly WaffleDatum[] = [{ label: '盈利', value: 12 }, { label: '无数据', value: null }]
export const waffle = <WaffleChart data={outcomes} rows={5} columns={10} valueLabel="交易笔数" />
const thresholds: readonly GaugeChartSection[] = [{ value: 95, label: '异常' }, { value: 100, label: '健康', color: '#3b9c89' }]
export const gauge = <GaugeChart value={99.3} sections={thresholds} min={90} max={100} ticks={[90, 95, 100]} unit="%" />
const bands: readonly BulletChartRange[] = [{ value: 5, label: '待达标' }, { value: 10, color: '#b9cadf' }]
export const bullet = <BulletChart value={4} target={5} ranges={bands} min={-3} unit="%" />
const attainment: readonly RadialBarDatum[] = [{ label: '趋势动量', value: 95 }, { label: '质量低波', value: null }]
export const radial = <RadialBarChart data={attainment} max={100} unit="%" />
export const segmentedGoals = <RadialBarChart variant="segmented" selectedIndex={null}
  onSelectionChange={index => index?.toFixed()} data={[{ label: '复核', value: 6, target: 8 }]} />
export const dailyGoals = <CalendarHeatmap variant="rings" startDate="2028-02-29" endDate="2028-03-01"
  target={8} data={{ '2028-02-29': 6, '2028-03-01': { value: 12, target: 10 } }} />
const radarSeries: readonly RadarSeries<typeof records[number]>[] = [{ key: 'volume', label: '成交量' }]
export const radar = <RadarChart data={records} dimensionKey="day" series={radarSeries} max={25} />
export const composite = <CompositeChart data={records} xKey="day" series={series} />
const stages: readonly FunnelStage[] = [{ label: '浏览', value: 30 }, { label: '支付', value: 0 }]
export const funnel = <FunnelChart data={stages} valueLabel="用户数" formatValue={v => v.toLocaleString()} />
const activity: CalendarHeatmapData = { '2026-02-04': 0, '2026-02-05': null }
export const heatmap = <CalendarHeatmap data={activity} month="2026-02" onDayChange={date => date.slice(0, 7)} />
export const component = <Theme><Button>OK</Button><CashFlow data={[]} /><PieChart data={assets} /><DonutChart data={assets} chartLabel="合计" /><ReturnCurve points={[]} activeIndex={0} onInspect={() => {}} label="收益" /></Theme>
`)
    for (const [module, moduleResolution] of [['ESNext', 'Bundler'], ['NodeNext', 'NodeNext']]) {
      await fs.writeFile(path.join(temporary, 'strict-consumer.json'), JSON.stringify({
        compilerOptions: { target: 'ES2022', lib: ['ES2022', 'DOM', 'DOM.Iterable'], jsx: 'react-jsx',
          types: ['react', 'react-dom'], module, moduleResolution, strict: true, noEmit: true,
          noUncheckedSideEffectImports: true, skipLibCheck: false }, files: ['strict-consumer.tsx'],
      }))
      run(path.join(root, 'node_modules/.bin/tsc'), ['-p', 'strict-consumer.json'], temporary)
    }
  })
  await check('Independent consumer resolves exported types and compiles all public interfaces', async () => {
    await fs.writeFile(path.join(temporary, 'short-names.tsx'), `import { ScatterChart, SteadyScatterChart, RiskReturn, SteadyRiskReturn, SeriesChart, type ChartSeries, type ScatterPoint } from '@steady-ui/studio'
import { Table, SteadyTable, Pagination, SteadyPagination, type TableColumn } from '@steady-ui/studio'
import { ScatterChart as FinanceScatter, type ScatterChartProps } from '@steady-ui/studio/finance'
import { Icon, type IconResource } from '@steady-ui/studio/icons'
import { StockWorkspaceTemplate, type StockWorkspaceProps } from '@steady-ui/studio/templates'
const points: ScatterPoint[] = [{ label: '软件', x: 18, y: 3, group: '行业', size: 10 }]
const scatterProps = { data: points, xAxis: { label: 'PE' }, yAxis: { label: '增长率', unit: '%' } }
const riskProps = { data: [{ label: 'A', volatility: 10, annualReturn: 5 }] }
export const charts = <><ScatterChart {...scatterProps} /><SteadyScatterChart {...scatterProps} />
  <RiskReturn {...riskProps} /><SteadyRiskReturn {...riskProps} /></>
type Stock = { name: string; sector?: string | null; pe: number; growth: number | null; cap?: number }
const stocks: readonly Stock[] = [{ name: '北辰装备', pe: 12, growth: -5 }]
const mapped = { data: stocks, labelKey: 'name', xAxis: { key: 'pe', label: '市盈率' },
  yAxis: { key: 'growth', label: '增长率' } } satisfies ScatterChartProps<Stock>
export const valuations = <><FinanceScatter {...mapped} /><SteadyScatterChart {...mapped} groupKey="sector"
  size={{ key: 'cap', label: '市值', unit: '亿元' }} /></>
// @ts-expect-error Text fields cannot be used as numeric axes.
export const wrongAxis = <ScatterChart {...mapped} xAxis={{ key: 'name', label: '名称' }} />
// @ts-expect-error Grouping must use a textual field.
export const wrongGroup = <ScatterChart {...mapped} groupKey="pe" />
// @ts-expect-error Point labels must come from a text field.
export const wrongLabel = <ScatterChart {...mapped} labelKey="growth" />
// @ts-expect-error Missing field names must be rejected.
export const wrongBubble = <ScatterChart {...mapped} size={{ key: 'marketCap', label: '市值' }} />
const orders = [{ week: 'A', orders: 14, shipped: 12 }]
const orderColumns: TableColumn<typeof orders[number]>[] = [{ key: 'orders', header: '订单数', render: row => row.orders }]
const tableProps = { caption: '订单', data: orders, columns: orderColumns, rowKey: (row: typeof orders[number]) => row.week }
export const tables = <><Table {...tableProps} /><SteadyTable {...tableProps} /><Pagination total={1} /><SteadyPagination total={0} /></>
export const invalidColumn: TableColumn<typeof orders[number]> = {
  // @ts-expect-error Cell renderers receive the business row type.
  key: 'missing', header: '错误列', render: row => row.missing,
}
const columns: ChartSeries<typeof orders[number]>[] = [{ key: 'orders', label: '下单', mark: 'bar' }, { key: 'shipped', label: '发货' }]
export const trend = <SeriesChart data={orders} xKey="week" series={columns} />
// @ts-expect-error A text field cannot be plotted as a numeric series.
export const invalid = <SeriesChart data={orders} xKey="week" series={[{ key: 'week', label: '日期' }]} />
export const icon = (resource: IconResource) => <Icon name={resource.name} />
export const workspace = (props: StockWorkspaceProps) => <StockWorkspaceTemplate {...props} />
`)
    await fs.writeFile(path.join(temporary, 'tsconfig.json'), JSON.stringify({compilerOptions: {target: 'ES2022', lib: ['ES2022', 'DOM', 'DOM.Iterable'], jsx: 'react-jsx', module: 'ESNext', moduleResolution: 'Bundler', strict: true, skipLibCheck: true, noEmit: true}, files: ['main.tsx', 'short-names.tsx']}))
    run(path.join(root, 'node_modules/.bin/tsc'), ['-p', path.join(temporary, 'tsconfig.json')])
  })
  await check('Packed CSS modules match canonical source and omit source/map/lockfile bloat', async () => {
    const installed = path.join(temporary, 'node_modules/@steady-ui/studio')
    for (const forbidden of ['dist/source', 'dist/source-manifest.json', 'dist/build-dependency-lock.json', 'SOURCE.md']) {
      await assert.rejects(fs.access(path.join(installed, forbidden)), `Unexpected bloated or internal file shipped: ${forbidden}`)
    }
    const distFiles = await fs.readdir(path.join(installed, 'dist'), { recursive: true })
    assert.deepEqual(distFiles.filter(file => String(file).endsWith('.map')), [], 'Source maps must not be shipped')
    const manifest = JSON.parse(await fs.readFile(path.join(installed, 'dist/css-manifest.json'), 'utf8'))
    report.canonicalFiles = manifest.files
    assert.ok(manifest.files.length > 0)
    const stripLeadingCssComments = text => text.replace(/^(?:\s*\/\*[\s\S]*?\*\/\s*)+/, '')
    for (const entry of manifest.files) {
      const actual = await fs.readFile(path.join(installed, 'dist/css', entry.path.replace(/^packages\/studio\/src\//, '')))
      const canonical = Buffer.from(stripLeadingCssComments(await fs.readFile(path.join(repoRoot, entry.path), 'utf8')), 'utf8')
      assert.equal(createHash('sha256').update(actual).digest('hex'), entry.sha256)
      assert.deepEqual(actual, canonical)
    }
  })
  await check('Published theme types accept typography and account colors without unresolved JSON declarations', async () => {
    const source = `import { SteadyTheme } from '@steady-ui/studio'\nimport type { SteadyAccountAccent, SteadyTypography } from '@steady-ui/studio'\nconst accent: SteadyAccountAccent = 'blue'\nconst typography: SteadyTypography = { uiSize: 16, codeSize: 24 }\nexport const themed = <SteadyTheme theme="dark" accountAccent={accent} typography={typography} />\n// @ts-expect-error Account colors are a checked public union.\nconst invalidAccent: SteadyAccountAccent = 'not-an-account-color'\n// @ts-expect-error UI font size is numeric.\nconst invalidTypography: SteadyTypography = { uiSize: '16' }\nvoid invalidAccent; void invalidTypography\n`
    await fs.writeFile(path.join(temporary,'theme-contract.tsx'),source)
    const config=JSON.parse(await fs.readFile(path.join(temporary,'tsconfig.json'),'utf8'));config.files.push('theme-contract.tsx');await fs.writeFile(path.join(temporary,'tsconfig.json'),JSON.stringify(config))
    run(path.join(root,'node_modules/.bin/tsc'),['-p',path.join(temporary,'tsconfig.json')])
    const declarations=await fs.readFile(path.join(temporary,'node_modules/@steady-ui/studio/dist/tokens/theme-accent.d.ts'),'utf8')
    assert.doesNotMatch(declarations,/from ['"].*\.json['"]/, 'Public account types must be self-contained')
  })
  await check('Consumer production build uses only installed package and declared dependencies', async () => {
    await build({root: temporary, configFile: false, logLevel: 'error', build: {outDir:consumerBuildDir, emptyOutDir: true}})
    const entry = await fs.readFile(path.join(temporary, 'node_modules/@steady-ui/studio/dist/index.js'), 'utf8')
    assert.doesNotMatch(entry, /codex-readable|\.reconstruction|sourceRequire|\/Users\//)
  })
  await check('Native button, link and field variant types remain checked in an independent consumer',async()=>{
    const source=`import {SteadyButton,SteadyLinkButton,SteadyInput,SteadyTextarea} from '@steady-ui/studio'\nimport type {SteadyButtonColor,SteadyButtonSize,SteadyInputVariant,SteadyTextareaVariant} from '@steady-ui/studio'\nconst color:SteadyButtonColor='accentAction'\nconst size:SteadyButtonSize='dialogAction'\nconst input:SteadyInputVariant='tags'\nconst textarea:SteadyTextareaVariant='feedback'\nexport const controls=<><SteadyButton color={color} size={size} loading>Save</SteadyButton><SteadyLinkButton href=\"#local\" disabled>Open</SteadyLinkButton><SteadyInput aria-label=\"Name\" variant={input}/><SteadyTextarea aria-label=\"Feedback\" variant={textarea}/></>\n// @ts-expect-error Unknown colors must not become any through an unresolved JSON import.\nconst invalidColor:SteadyButtonColor='not-a-color'\n// @ts-expect-error Unknown sizes remain rejected.\nconst invalidSize:SteadyButtonSize='not-a-size'\n// @ts-expect-error Unknown input variants remain rejected.\nconst invalidInput:SteadyInputVariant='not-an-input'\n// @ts-expect-error Unknown textarea variants remain rejected.\nconst invalidTextarea:SteadyTextareaVariant='not-a-textarea'\nvoid invalidColor;void invalidSize;void invalidInput;void invalidTextarea\n`
    await fs.writeFile(path.join(temporary,'variant-contract.tsx'),source)
    const config=JSON.parse(await fs.readFile(path.join(temporary,'tsconfig.json'),'utf8'));config.files.push('variant-contract.tsx');await fs.writeFile(path.join(temporary,'tsconfig.json'),JSON.stringify(config))
    run(path.join(root,'node_modules/.bin/tsc'),['-p',path.join(temporary,'tsconfig.json')])
    for(const filename of ['primitives/button.d.ts','primitives/input.d.ts'])assert.doesNotMatch(await fs.readFile(path.join(temporary,'node_modules/@steady-ui/studio/dist',filename),'utf8'),/from ['"].*\.json['"]/)
  })
  // Exercise the production build that was just compiled from the packed
  // package. Keep production serving separate from development optimization.
  server = await preview({root:temporary,configFile:false,build:{outDir:consumerBuildDir},preview:{host:'127.0.0.1',port:0}})
  report.serverMode='production-preview'
  const origin = `http://127.0.0.1:${server.httpServer.address().port}`
  await check('Independent production host serves built HTML before UI checks',async()=>{
    const started=Date.now(),response=await fetch(origin)
    assert.equal(response.status,200)
    assert.match(await response.text(),/type="module"[^>]*src="\/assets\//)
    report.hostReadiness={elapsedMs:Date.now()-started,status:response.status,scope:'Production preview startup; component UI checks have not started.'}
  })
  // This fixture only visits its own loopback server. CDP timing on a plain
  // local HTTP probe showed 5.93s spent in OS proxy resolution, versus 7ms for
  // this isolated browser with proxy resolution disabled. No system settings
  // change, and the existing 10s navigation/interaction deadlines stay intact.
  report.browserTransport={args:['--no-proxy-server'],scope:'isolated test browser; local fixture only',uiDeadlineMs:10000}
  browser = await launchTestBrowser()
  page = await browser.newPage({viewport: {width: 1100, height: 1000}, locale: 'zh-CN'})
  page.setDefaultTimeout(10000)
  page.on('pageerror', error => report.errors.push(String(error)))
  const pendingRequests=new Map(),navigationStarted=Date.now()
  report.navigationRequests=[];report.console=[]
  page.on('request',request=>pendingRequests.set(request,{url:request.url(),started:Date.now()-navigationStarted}))
  page.on('requestfinished',request=>{const item=pendingRequests.get(request);if(item){report.navigationRequests.push({...item,finished:Date.now()-navigationStarted});pendingRequests.delete(request)}})
  page.on('requestfailed',request=>{report.navigationRequests.push({...pendingRequests.get(request),failure:request.failure()});pendingRequests.delete(request)})
  page.on('console',message=>{if(message.type()==='error')report.console.push(message.text())})
  try{await page.goto(origin)}catch(error){
    report.navigationTimeout={pending:[...pendingRequests.values()],observed:await page.evaluate(()=>({readyState:document.readyState,packageReady:!!window.steadyPackage,editorCount:document.querySelectorAll('.ProseMirror').length,bodyText:document.body.innerText.slice(0,1200)})).catch(String)}
    await page.screenshot({path:path.join(out,'navigation-timeout.png')}).catch(()=>{})
    try{await page.waitForFunction(()=>window.steadyPackage,{},{timeout:15000});report.navigationTimeout.lateReadyAfterMs=Date.now()-navigationStarted}catch(probe){report.navigationTimeout.lateProbe=String(probe)}
    throw error
  }
  await editor().waitFor()
  report.environment = {browser: browser.version(), locale: 'zh-CN', strictMode: true,mode:'production-preview',developmentEffectReplays:false}
  await check('Canonical package retains original component APIs, richer controls, and all 25 Badge variants', async () => {
    const names = await page.evaluate(() => window.steadyPackage.exports)
    const mismatches = await page.evaluate(async () => {
      const host = window.steadyPackage
      const modules = [host.api, await host.loadIcons(), await host.loadTemplates()]
      return modules.flatMap(api => Object.entries(api).flatMap(([name, value]) => {
        const short = name.replace(/Steady(?=[A-Z])/, '').replace(/^steady([A-Z])/, (_, c) => c.toLowerCase())
        return short !== name && api[short] !== value ? [name] : []
      }))
    })
    assert.deepEqual(mismatches, [])
    for (const name of ['SteadyComposer','SteadyModelSelect','SteadyComposerAddMenu','SteadyAskUserQuestion','SteadySidebar','SteadyReview','SteadyFileWorkspace','SteadySettings','SteadyCalendar','SteadyBadge','SteadyComposerEditor']) assert.ok(names.includes(name), name)
    assert.equal(await page.locator('[data-badge-variant]').count(), 25)
    assert.equal(await page.locator('[data-testid=legacy-badges] [data-tone=success]').count(), 1)
    assert.equal(await page.locator('[data-testid=legacy-badges] [data-outline]').count(), 1)
  })
  await check('Root and finance share all financial charts and the theme provider', async () => {
    const shared = await page.evaluate(async () => {
      const { api, loadFinance } = window.steadyPackage
      const finance = await loadFinance()
      return Object.keys(finance).filter(name => finance[name] === api[name])
    })
    const names = new Set(shared)
    const charts = [
      'PoolRanking', 'PoolTrend', 'AccountOverview', 'PortfolioCalendar', 'PortfolioLedger', 'StrategyList', 'StrategyConfigEditor',
      'StrategyComparison', 'SelectionEvidence', 'RebalanceReplay', 'StrategyReport', 'ResearchCanvas',
      'MarketHeatmap', 'EarningsEvents', 'BacktestTrades', 'Seasonality',
      'Theme', 'StockChart', 'StockQuote', 'StockWatchlist', 'FinancialOverview', 'Candlestick', 'SectorPerformance', 'CapitalFlow', 'ValuationBand', 'Macd', 'Rsi', 'OrderDepth',
      'ProfitBridge', 'CashFlow', 'BalanceSheet', 'RevenueMix', 'ProfitMargins', 'Allocation', 'ReturnAttribution', 'Correlation', 'RiskReturn', 'ScatterChart', 'SeriesChart', 'RankedChart', 'MatrixChart', 'HistogramChart', 'WaterfallChart', 'TreemapChart',
      'EquityCurve', 'Drawdown', 'MonthlyReturns', 'ReturnDistribution', 'FactorIC', 'QuantileReturns', 'FactorExposure', 'RollingVolatility', 'ParameterHeatmap',
    ]
    for (const chart of charts) assert.ok(names.has(chart) && names.has('Steady' + chart), chart)
  })
  await check('Rich document code/list/mention APIs and history remain available', async () => {
    await configure({value: 'code'}); await selectEnd()
    assert.ok(await page.evaluate(() => window.steadyPackage.ref().setBlock('code_block')))
    assert.equal((await snapshot()).document.content[0].type, 'code_block')
    await page.evaluate(() => window.steadyPackage.ref().setBlock('paragraph'))
    assert.ok(await page.evaluate(() => window.steadyPackage.ref().wrapList('bullet')))
    assert.equal((await snapshot()).document.content[0].type, 'list')
    await configure({value: '@'}); await selectEnd()
    await page.evaluate(() => window.steadyPackage.ref().insertMention({id:'file', label:'README.md', kind:'file'}))
    assert.ok(JSON.stringify((await snapshot()).document).includes('mention'))
    assert.ok(await page.evaluate(() => window.steadyPackage.ref().undo()))
    assert.ok(await page.evaluate(() => window.steadyPackage.ref().redo()))
  })
  await check('All original submit-key policies and callback payloads survive consolidation', async () => {
    for (const policy of ['enter','cmdAlways','cmdIfMultiline']) {
      await configure({value:'hello', policy}); await selectEnd(); await clear(); await page.keyboard.press('Enter')
      const state = await snapshot(), sent = state.events.filter(event => event.type === 'send')
      assert.equal(sent.length, policy === 'cmdAlways' ? 0 : 1)
      if(sent.length)assert.deepEqual(sent[0].value,{gesture:'primary'})
      await configure({value:'hello', policy}); await selectEnd(); await clear(); await page.keyboard.press('Shift+Enter')
      assert.equal((await snapshot()).value, 'hello\n')
    }
  })
  await check('IME key dispatch neither submits nor leaks into ProseMirror newline handling', async () => {
    await configure({value:'输入法', policy:'enter'}); await selectEnd(); await clear()
    const prevented = await editor().evaluate(element => {
      element.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}))
      const event = new KeyboardEvent('keydown',{key:'Enter',code:'Enter',isComposing:true,bubbles:true,cancelable:true})
      element.dispatchEvent(event)
      element.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:'法'}))
      return event.defaultPrevented
    })
    assert.equal(prevented,false);assert.equal((await snapshot()).value,'输入法')
    assert.equal((await snapshot()).events.filter(event=>event.type==='send').length,0)
  })
  await check('Independent editors, disabled state, controlled replacement and unmount/remount remain isolated', async () => {
    await configure({value:'one', disabled:true});assert.equal(await editor().getAttribute('contenteditable'),'false')
    await configure({disabled:false, value:'replaced'});assert.equal((await snapshot()).value,'replaced');assert.equal((await snapshot()).second,'second')
    await editor().evaluate(element=>element.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true})))
    await configure({show:false});assert.equal(await page.locator('.ProseMirror').count(),1)
    await configure({show:true, value:'fresh'});await editor().waitFor();await selectEnd();await clear();await page.keyboard.press('Enter')
    assert.equal((await snapshot()).events.filter(event=>event.type==='send').length,1)
  })
  await check('Attachment upload/removal and the composer add-menu callback still work', async () => {
    await page.locator('form input[type=file]').setInputFiles({name:'test.txt',mimeType:'text/plain',buffer:Buffer.from('file')})
    assert.deepEqual((await snapshot()).attachments,['test.txt'])
    await page.getByRole('button',{name:'移除附件 test.txt'}).click();assert.deepEqual((await snapshot()).attachments,[])
    await page.getByRole('button',{name:'添加到任务',exact:true}).click();await page.getByRole('menuitem',{name:'添加文件'}).click()
    assert.ok((await snapshot()).events.some(event=>event.type==='add'&&event.value==='file'))
  })
  await check('Sidebar active state, disabled selection, grouping, collapse and deletion remain functional', async () => {
    await page.locator('button[title="任务 B"]').click();assert.equal((await snapshot()).active,'b')
    assert.ok(await page.locator('button[title="不可用会话"]').isDisabled())
    await page.locator('button[title="任务 A"]').evaluate(element=>{window.packageSidebarNode=element})
    await page.getByRole('button',{name:'Project',exact:true}).click()
    await page.waitForFunction(()=>{const node=document.querySelector('button[title="任务 A"]');return !!node?.closest('[inert]')&&node.getClientRects().length===0})
    await page.getByRole('button',{name:'Project',exact:true}).click()
    assert.ok(await page.locator('button[title="任务 A"]').evaluate(element=>element===window.packageSidebarNode))
    await page.getByRole('button',{name:'删除 任务 B',exact:true}).click();assert.equal(await page.locator('button[title="任务 B"]').count(),0)
  })
  for(const theme of ['light','dark'])await check(`${theme}: menu selection, keyboard close, portal theme and dialog focus restore`,async()=>{
    await configure({theme});await clear()
    const trigger=page.getByRole('button',{name:'会话操作',exact:true})
    await trigger.click();await page.getByRole('menuitem',{name:'重命名',exact:true}).click()
    assert.ok((await snapshot()).events.some(event=>event.type==='action'&&event.value==='rename'))
    await trigger.click()
    const menuTheme=await page.locator('.cx-thread-menu').evaluate(element=>({boundary:element.closest('.cx-theme')?.getAttribute('data-theme'),scheme:getComputedStyle(element).colorScheme,color:getComputedStyle(element).color}))
    report.portalThemes??=[];report.portalThemes.push({theme,kind:'menu',...menuTheme})
    assert.equal(menuTheme.boundary,theme);assert.equal(menuTheme.scheme,theme)
    await page.keyboard.press('Escape');await page.waitForFunction(()=>document.activeElement?.textContent==='会话操作')
    await page.getByRole('button',{name:'打开对话框',exact:true}).click();await page.getByRole('dialog').waitFor()
    const dialogTheme=await page.getByRole('dialog').evaluate(element=>({boundary:element.closest('.cx-theme')?.getAttribute('data-theme'),scheme:getComputedStyle(element).colorScheme,color:getComputedStyle(element).color}))
    report.portalThemes.push({theme,kind:'dialog',...dialogTheme})
    assert.equal(dialogTheme.boundary,theme);assert.equal(dialogTheme.scheme,theme)
    await page.keyboard.press('Escape');await page.getByRole('dialog').waitFor({state:'hidden'})
    await page.waitForFunction(()=>document.activeElement?.textContent==='打开对话框')
    await page.screenshot({path:path.join(out,theme+'.png'),fullPage:true})
  })
  await check('Recovered layout and disclosure primitives work through the packed public entry',async()=>{
    await clear()
    const child=page.getByRole('button',{name:'Preserved count 0',exact:true})
    await child.click()
    await page.getByRole('button',{name:'Shared section',exact:true}).click()
    await page.waitForFunction(()=>{const button=[...document.querySelectorAll('button')].find(button=>button.textContent==='Preserved count 1');return button?.getClientRects().length===0})
    await page.getByRole('button',{name:'Shared section',exact:true}).click()
    await page.getByRole('button',{name:'Preserved count 1',exact:true}).waitFor()
    await page.getByRole('button',{name:'Shared disclosure',exact:true}).click()
    assert.equal(await page.getByText('Disclosure content',{exact:true}).evaluate(node=>!!node.closest('[inert]')),true)
    await page.getByRole('button',{name:'Shared disclosure',exact:true}).click()
    await page.getByRole('button',{name:'Submit layout',exact:true}).click()
    assert.ok((await snapshot()).events.some(event=>event.type==='layout-submit'))
  })
  await check('Packed deletion adapter preserves sequential requests, pending guards and retry-only-failures',async()=>{
    await clear()
    await page.getByRole('button',{name:'Delete selected chats',exact:true}).click()
    await page.getByRole('button',{name:'删除',exact:true}).click()
    assert.ok(await page.getByRole('button',{name:'取消',exact:true}).isDisabled())
    await page.keyboard.press('Escape');assert.equal(await page.getByRole('dialog').count(),1)
    await page.evaluate(()=>window.steadyPackage.settleDelete(null))
    await page.waitForFunction(()=>window.steadyPackage.snapshot().events.filter(event=>event.type==='delete-request').length===2)
    await page.evaluate(()=>window.steadyPackage.settleDelete('retry this chat'))
    await page.getByRole('dialog',{name:'要删除聊天吗？',exact:true}).waitFor()
    await page.getByRole('button',{name:'删除',exact:true}).click()
    await page.evaluate(()=>window.steadyPackage.settleDelete(null))
    await page.waitForFunction(()=>!document.querySelector('[role=dialog]'))
    const events=(await snapshot()).events
    assert.deepEqual(events.filter(event=>event.type==='delete-request').map(event=>event.value),['one','two','two'])
    assert.deepEqual(events.filter(event=>event.type==='delete-notice').map(event=>event.value),[{tone:'danger',count:1},{tone:'info',count:2}])
    assert.equal(events.filter(event=>event.type==='delete-complete').length,1)
  })
  await check('Deletion follows changed host selection without closing a newer confirmation', async () => {
    await clear()
    const select = ids => page.evaluate(ids => window.steadyPackage.selectThreads(ids), ids)
    const settle = () => page.evaluate(() => window.steadyPackage.settleDelete(null))
    const confirm = page.getByRole('button', {name:'删除',exact:true})
    await select(['A'])
    await page.getByRole('button', {name:'Delete selected chats'}).click()
    await select(['B', 'C'])
    await confirm.click()
    await select(['D'])
    assert.ok(await confirm.isDisabled())
    await settle()
    await page.waitForFunction(() => window.steadyPackage.snapshot().events.some(e => e.type === 'delete-request' && e.value === 'C'))
    await settle()
    await page.getByRole('dialog', {name:'要删除聊天吗？',exact:true}).waitFor()
    await confirm.click()
    await settle()
    await page.getByRole('dialog').waitFor({state:'hidden'})
    const events = await clear()
    assert.deepEqual(events.filter(e => e.type === 'delete-request').map(e => e.value), ['B', 'C', 'D'])
    assert.deepEqual(events.filter(e => e.type === 'delete-notice').map(e => e.value.count), [2, 1])
  })
  await check('Recovered settings slots, independent actions, disabled links and native radio navigation work from the packed entry',async()=>{
    await clear()
    const fixture=page.getByTestId('settings-auxiliaries')
    await fixture.getByRole('button',{name:'Independent action',exact:true}).click()
    // Leaving the rich editor can flush its separate composition callback.
    // Compare this control's event family, including accidental row bubbling.
    assert.deepEqual((await snapshot()).events.filter(event=>event.type.startsWith('settings-')).map(event=>event.type),['settings-independent-action'])
    await fixture.getByRole('button',{name:'Settings action Trailing',exact:true}).click()
    const disabled=fixture.getByRole('link',{name:'Disabled setting link',exact:true})
    assert.equal(await disabled.getAttribute('aria-disabled'),'true');assert.equal(await disabled.getAttribute('tabindex'),'-1')
    await disabled.click({force:true})
    assert.equal((await snapshot()).events.some(event=>event.type==='settings-disabled-link'),false)
    const first=fixture.getByRole('radio',{name:'Settings choice one',exact:true}),second=fixture.getByRole('radio',{name:'Settings choice two',exact:true})
    await first.focus();await page.keyboard.press('ArrowDown')
    assert.ok(await second.isChecked());assert.equal(await first.isChecked(),false)
    assert.equal((await snapshot()).events.filter(event=>event.type==='settings-choice').at(-1).value,'two')
  })
  await check('Model and reasoning slider preserve the full picker rather than a trigger-only replacement',async()=>{
    await page.locator('section').filter({has:page.locator('h2', {hasText:'模型与推理强度'})}).getByRole('button').click()
    const slider=page.getByRole('slider',{name:'推理强度'});await slider.focus();await page.keyboard.press('Home')
    assert.equal((await snapshot()).effort,'low')
    await page.getByRole('button',{name:'选择模型：Model One',exact:true}).click()
    await page.getByRole('menuitemradio',{name:'Model Two',exact:true}).click();assert.equal((await snapshot()).model,'two')
    await page.keyboard.press('Escape')
  })
  await check('Summary slots retain description, disabled/unread semantics and stop action propagation',async()=>{
    await clear();await page.getByRole('button',{name:'Standalone summary action',exact:true}).click();
    assert.deepEqual((await snapshot()).events.filter(event=>event.type.startsWith('summary-')).map(event=>event.type),['summary-action']);
    const disabled=page.locator('[data-testid=recovered-summary] [data-slot=thread-summary-panel-item-button]');assert.ok(await disabled.isDisabled());assert.ok(await disabled.getAttribute('aria-describedby'));
    await page.locator('[data-testid=recovered-summary] [data-slot=thread-summary-panel-item-trigger]').click();assert.ok((await snapshot()).events.some(event=>event.type==='summary-row'));
  })
  await check('Settings popover uses the public slots and restores its trigger after Escape',async()=>{
    const trigger=page.getByRole('button',{name:'Standalone settings popover',exact:true});await trigger.click();
    const input=page.getByRole('textbox',{name:'Standalone popover value'});await input.fill('Edited independently');await page.keyboard.press('Escape');assert.equal(await page.locator('[data-slot=popover-content]').count(),0);await page.waitForFunction(()=>document.activeElement?.textContent==='Standalone settings popover');assert.ok(await trigger.evaluate(node=>document.activeElement===node));
    await trigger.click();assert.equal(await input.inputValue(),'Edited independently');await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.activeElement?.textContent === 'Standalone settings popover')
  })
  await check('Context menu supports keyboard entry and pending actions from the packed API',async()=>{
    await page.getByRole('button',{name:'Standalone context menu',exact:true}).focus();await page.keyboard.press('Shift+F10');await page.getByRole('menuitem',{name:'Standalone open',exact:true}).click();
    assert.ok((await snapshot()).events.some(event=>event.type==='context-open'));
    await page.getByRole('button',{name:'Standalone async menu',exact:true}).click();await page.getByRole('menuitem',{name:'Standalone async action',exact:true}).click();await page.getByRole('menuitem').waitFor();assert.equal(await page.getByRole('menuitem').getAttribute('aria-busy'),'true');await page.evaluate(()=>window.steadyPackage.settleMenu());await page.getByRole('menu').waitFor({state:'hidden'});
  })
  await check('Marquee measures overflow and keeps its loop copy hidden and inert',async()=>{
    const marquee=page.getByTestId('standalone-marquee');await page.waitForFunction(()=>document.querySelector('[data-testid=standalone-marquee]')?.getAttribute('data-marquee-overflowing')==='true');
    assert.equal(await marquee.locator('[data-marquee-copy]').getAttribute('aria-hidden'),'true');assert.ok(await marquee.locator('[data-marquee-copy]').evaluate(node=>node.inert));assert.notEqual(await marquee.locator('[data-marquee-content]').evaluate(node=>getComputedStyle(node).getPropertyValue('--marquee-duration')),'');
  })
  await check('Icons and all eight templates remain available as independent public subpaths',async()=>{
    const result=await page.evaluate(async()=>{const icons=await window.steadyPackage.loadIcons(),templates=await window.steadyPackage.loadTemplates();return {svg:icons.getSteadyIconSvg('agent'),templates:Object.keys(templates)}})
    assert.match(result.svg,/<svg/)
    for(const name of ['SteadySessionTemplate','SteadyReviewTemplate','SteadySettingsTemplate','SteadyDesktopSessionTemplate','SteadyStockWorkspaceTemplate','SteadyMarketBoardTemplate','SteadyPortfolioTemplate','SteadyQuantResearchTemplate'])assert.ok(result.templates.includes(name))
  })
  await check('Packed investment templates render their composed components in an independent consumer',async()=>{
    for(const [view,title] of [['market','股票池走势对比'],['portfolio','持仓与成交账本'],['research','调仓回放']]){
      await page.evaluate(view=>window.steadyPackage.showInvestmentTemplate(view),view)
      await page.getByRole('heading',{name:title,exact:true}).waitFor()
      if(view==='portfolio'){
        const modes=page.getByRole('group',{name:'持仓曲线'})
        await modes.getByRole('button',{name:'资产变化'}).click()
        await page.getByRole('button',{name:'隐藏金额'}).click()
        assert.match(await page.getByRole('slider',{name:'资产变化查值'}).getAttribute('aria-valuetext'),/••••/)
        await page.getByRole('button',{name:'显示金额'}).click()
      } else if(view==='research'){
        const date=page.getByLabel('调仓日',{exact:true}), initial=await date.inputValue()
        await page.getByRole('button',{name:'下一次调仓'}).click()
        assert.notEqual(await date.inputValue(),initial)
      } else {
        await page.getByRole('button',{name:'自定义',exact:true}).click()
        await page.getByRole('button',{name:'应用',exact:true}).click()
        assert.equal(await page.getByRole('alert').count(),0)
      }
    }
  })
  await check('Standalone stock charts use host data, local layout and independent cursors', async () => {
    const stock = {
      name: '消费项目行情', symbol: 'TEST', volumeUnit: '股',
      candles: ['2026-11-27', '2026-11-26'].map(day => ({ day, open: 10, high: 12, low: 9, close: 11, volume: 400 })),
      rsi: [{ day: '2026-11-27', value: 55 }], macd: [],
    }
    await page.evaluate(stock => window.steadyPackage.showStockCharts(stock), stock)
    const charts = page.locator('.cx-stock-detail'), first = charts.first(), other = charts.last()
    assert.equal(await charts.count(), 2)
    assert.equal(await page.locator('.cx-stock-workspace, .cx-stock-list').count(), 0)
    assert.equal(await first.getByRole('heading', {name: stock.name}).count(), 1)
    assert.deepEqual(await charts.locator('.cx-stock-quotehead').evaluateAll(nodes => nodes.map(el => getComputedStyle(el).display)), ['grid', 'flex'])
    await first.getByRole('button', {name: 'RSI', exact: true}).click()
    const rsi = first.getByRole('slider', {name: 'RSI查值'}), candles = first.getByRole('slider', {name: 'K 线与成交量查值'})
    await rsi.press('Home')
    assert.equal(await rsi.getAttribute('data-trading-day'), '2026-11-26')
    assert.equal(await candles.getAttribute('data-trading-day'), '2026-11-26')
    assert.equal(await candles.locator('.cx-fchart-guide').count(), 1)
    assert.equal(await other.getByRole('slider', {name: 'MACD查值'}).count(), 1)
    assert.equal(await other.locator('.cx-fchart-guide').count(), 0)
    await page.evaluate(stock => window.steadyPackage.showStockCharts({...stock, name:'另一只股票', symbol:'NEXT'}), stock)
    assert.equal(await first.getByRole('heading', {name: '另一只股票'}).count(), 1)
    assert.equal(await first.getByRole('slider', {name: 'RSI查值'}).count(), 1)
    assert.equal(await candles.locator('.cx-fchart-guide').count(), 0)
  })
  await check('StockChart supports controlled days, user-only callbacks, and callback-only selection', async () => {
    const days = ['2026-11-24', '2026-11-25', '2026-11-26']
    const stock = { symbol: 'TRADES', name: '模拟成交', macd: [], rsi: [],
      candles: days.toReversed().map(day => ({ day, open: 10, close: 11, high: 12, low: 9, volume: 400 })) }
    const render = (day, symbol = stock.symbol) => page.evaluate(({stock, day}) =>
      window.steadyPackage.showStockDay(stock, day), {stock: {...stock, symbol}, day})
    const candle = page.getByRole('slider', {name: 'K 线与成交量查值'})
    const plots = page.locator('.cx-stock-detail [role=slider]')
    const plottedDays = () => plots.evaluateAll(nodes => nodes.map(el => el.dataset.tradingDay))
    const guide = candle.locator('.cx-fchart-guide')
    const firstBar = candle.locator('svg g[color] > rect[stroke]').first()
    const leave = () => page.getByRole('heading', {name: stock.name}).hover()
    await clear()
    await render(days[1])
    assert.deepEqual(await plottedDays(), [days[1], days[1]])
    assert.equal(await guide.count(), 1)
    assert.equal(await candle.locator('.cx-chart-readout').count(), 0)
    await firstBar.hover()
    assert.deepEqual(await plottedDays(), [days[0], days[0]])
    await render(days[2]) // Change from outside while the pointer is still over the first bar.
    assert.deepEqual(await plottedDays(), [days[2], days[2]])
    assert.deepEqual(await clear(), [])
    await firstBar.click()
    await leave()
    assert.deepEqual(await clear(), [{type: 'stock-day', value: days[0]}])
    assert.deepEqual(await plottedDays(), [days[2], days[2]]) // The controlled host kept its value.
    await render('2026-11-28')
    assert.equal(await guide.count(), 0)
    assert.deepEqual(await clear(), [])
    await render(undefined, 'CALLBACK')
    await candle.press('Home')
    await candle.press('Home')
    await candle.press('ArrowRight')
    await candle.press('Tab')
    assert.deepEqual(await plottedDays(), [days[1], days[1]])
    assert.deepEqual(await clear(), [days[0], days[1]].map(value => ({type: 'stock-day', value})))
    await render(undefined, 'NEXT')
    assert.equal(await guide.count(), 0)
  })
  await check('Packed stock template links the watchlist, candles and indicator by trading day', async () => {
    await page.evaluate(() => window.steadyPackage.showStockTemplate())
    await page.locator('.cx-stock-list').getByRole('button', {name: /松岭能源/}).click()
    await page.getByRole('heading', {name: '松岭能源'}).waitFor()
    await page.getByRole('button', {name: 'RSI', exact: true}).click()
    const candles = page.getByRole('slider', {name: 'K 线与成交量查值'}), rsi = page.getByRole('slider', {name: 'RSI查值'})
    await rsi.press('Home'); await rsi.press('ArrowRight')
    assert.equal(await rsi.getAttribute('data-trading-day'), '2026-10-02')
    assert.equal(await candles.getAttribute('data-trading-day'), '2026-10-02')
    await page.locator('.cx-market-map').getByRole('button',{name:/海岚材料/}).click()
    await page.getByRole('heading',{name:'海岚材料',exact:true}).waitFor()
    assert.equal(await page.locator('[data-earnings-day="2026-10-26"]').count(),1)
  })
  await check('Screenshot composition runs from the packed template entry with shared controls',async()=>{
    await page.evaluate(()=>window.steadyPackage.showDesktopTemplate())
    await page.getByRole('heading',{name:'流式审批与草稿焦点恢复',exact:true}).waitFor()
    await page.getByRole('button',{name:'允许一次',exact:true}).click()
    assert.equal(await page.locator('.cx-desktop-approval-badge').innerText(),'已允许')
    await page.getByRole('button',{name:'重新打开审批',exact:true}).click()
    await page.getByRole('button',{name:'再显示 14 个文件',exact:true}).click()
    assert.equal(await page.locator('.cx-desktop-changes li').count(),17)
    await editor().fill('来自独立包的会话任务');await page.getByRole('button',{name:'发送任务',exact:true}).click()
    assert.ok(await page.getByText('来自独立包的会话任务',{exact:true}).isVisible())
    assert.equal((await editor().innerText()).trim(),'')
    assert.deepEqual(report.errors,[])
  })
  await check('Calendar date selection and palette filters keep their native keyboard and form semantics', async () => {
    await page.evaluate(() => window.steadyPackage.showHostInteraction('calendar'))
    await clear()
    await page.getByRole('button', {name:'11',exact:true}).click()
    assert.deepEqual(await clear(), [{type:'date', value:'2026-11-11'}])
    await page.evaluate(() => window.steadyPackage.showHostInteraction('palette'))
    const filter = page.getByRole('button', {name:'jobs',exact:true})
    await filter.press('Enter')
    assert.equal(await filter.getAttribute('aria-pressed'), 'true')
    assert.deepEqual(await clear(), [])
    await page.getByRole('combobox').press('Enter')
    assert.deepEqual(await clear(), [{type:'command',value:'run'}, {type:'open',value:false}])
  })
  await check('Replay notifies once per day when the callback rerenders its host', async () => {
    await clear()
    await page.evaluate(() => window.steadyPackage.showHostInteraction('replay'))
    await page.getByRole('button', {name:'下一步',exact:true}).click()
    await page.getByRole('button', {name:'下一次调仓'}).click()
    await page.getByRole('button', {name:'上一次调仓'}).click()
    assert.deepEqual(await clear(), ['2026-11-20','2026-11-23','2026-11-20'].map(value => ({type:'replay',value})))
  })
  await check('Unmount releases both rich editors and all overlay portals',async()=>{
    await page.evaluate(()=>window.steadyPackage.unmount())
    assert.equal(await page.locator('.ProseMirror,[role=dialog],[role=menu]').count(),0)
    assert.deepEqual(report.errors,[])
  })
}catch(error){report.failure=String(error.stack);process.exitCode=1}finally{
  if(browser)await browser.close();if(server)await server.close()
  report.candidateContractAfter=await consumerContract();report.changedDuringRun=changedContractFiles(report.candidateContract,report.candidateContractAfter)
  report.passed=!report.failure&&report.errors.length===0&&!report.console?.length&&!report.changedDuringRun.length
  if (!report.passed) process.exitCode = 1
  await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n')
  await fs.rm(temporary,{recursive:true,force:true})
}
console.log(JSON.stringify({output:out,passed:report.passed,checks:report.checks.map(({name,passed,error})=>({name,passed,error})),failure:report.failure},null,2))
