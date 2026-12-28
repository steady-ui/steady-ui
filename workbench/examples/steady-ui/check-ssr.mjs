import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import { Accordion, AccordionItem, SteadyAccordion, SteadyAccordionItem, Autocomplete, SteadyAutocomplete } from '@steady-ui/studio'
import { Drawer, SteadyDrawer, Tabs, SteadyTabs, Combobox, SteadyCombobox, MultiSelect, SteadyMultiSelect, Button, Table, SteadyTable, Pagination, SteadyPagination } from '@steady-ui/studio'
import { AccountOverview, PortfolioCalendar, ScatterChart, StockChart } from '@steady-ui/studio/finance'
import { ReturnCurve } from '@steady-ui/studio/return-curve'
import { PieChart, DonutChart, SteadyPieChart, SteadyDonutChart, Allocation } from '@steady-ui/studio'
import { PieChart as FinancePie, DonutChart as FinanceDonut, SteadyAllocation } from '@steady-ui/studio/finance'
import { Sparkline, SteadySparkline } from '@steady-ui/studio'
import { Sparkline as FinanceSparkline, StockWatchlist } from '@steady-ui/studio/finance'
import { StockWorkspaceTemplate } from '@steady-ui/studio/templates'
import { SankeyChart, SteadySankeyChart } from '@steady-ui/studio'
import { SankeyChart as FinanceSankey } from '@steady-ui/studio/finance'
import { SunburstChart, SteadySunburstChart } from '@steady-ui/studio'
import { SunburstChart as FinanceSunburst } from '@steady-ui/studio/finance'
import { WaffleChart, SteadyWaffleChart } from '@steady-ui/studio'
import { WaffleChart as FinanceWaffle } from '@steady-ui/studio/finance'
import { GaugeChart, SteadyGaugeChart } from '@steady-ui/studio'
import { GaugeChart as FinanceGauge } from '@steady-ui/studio/finance'
import { BulletChart, SteadyBulletChart } from '@steady-ui/studio'
import { BulletChart as FinanceBullet } from '@steady-ui/studio/finance'
import { RadialBarChart, SteadyRadialBarChart } from '@steady-ui/studio'
import { RadialBarChart as FinanceRadialBar } from '@steady-ui/studio/finance'
import { RadarChart, SteadyRadarChart } from '@steady-ui/studio'
import { RadarChart as FinanceRadar } from '@steady-ui/studio/finance'
import { CompositeChart, SteadyCompositeChart } from '@steady-ui/studio'
import { CompositeChart as FinanceComposite } from '@steady-ui/studio/finance'
import { FunnelChart, SteadyFunnelChart } from '@steady-ui/studio'
import { FunnelChart as FinanceFunnel } from '@steady-ui/studio/finance'
import { CalendarHeatmap, SteadyCalendarHeatmap } from '@steady-ui/studio'
import { CalendarHeatmap as FinanceCalendarHeatmap } from '@steady-ui/studio/finance'

assert.match(render(h(Button, null, 'Save')), />Save<\/button>/)
assert.equal(typeof StockWorkspaceTemplate, 'function')

assert.equal(Accordion, SteadyAccordion)
assert.equal(AccordionItem, SteadyAccordionItem)
const accordionMarkup = render(h(Accordion, { label: '策略参数', defaultValue: 'a' },
  h(AccordionItem, { value: 'a', title: '成本' }, '已展开'),
  h(AccordionItem, { value: 'b', title: '权重' }, '已收起')))
assert.match(accordionMarkup, /aria-expanded="true" aria-controls="([^"]+)".*id="\1"/)
assert.match(accordionMarkup, /aria-expanded="false".*inert="".*已收起/)
assert.equal(Autocomplete, SteadyAutocomplete)
const autocomplete = render(h(Autocomplete, { label: '自动补全', defaultValue: '自由文本', options: ['A', 'B'] }))
assert.match(autocomplete, /role="combobox"/)
assert.match(autocomplete, /value="自由文本"/)
assert.equal(SankeyChart, SteadySankeyChart)
assert.equal(SankeyChart, FinanceSankey)
const sankeyMarkup = links => render(h(SankeyChart, {
  data: { nodes: ['a', 'b', 'c', 'd'].map(id => ({ id, label: id.toUpperCase() })), links },
}))
const sankeyReadings = html => Array.from(html.matchAll(/<td>([^<]+)<\/td><td>([^<]+)<\/td>/g), match => match.slice(1))
assert.match(sankeyMarkup([]), /暂无可绘制数据/)
const validFlow = sankeyMarkup([
  { source: 'a', target: 'b', value: 5 }, { source: 'a', target: 'c', value: 3 },
  { source: 'b', target: 'd', value: 2 }, { source: 'b', target: 'c', value: 0 },
  { source: 'a', target: 'd', value: -1 }, { source: 'a', target: 'unknown', value: 100 },
])
assert.deepEqual(sankeyReadings(validFlow), [['5', '62.5%'], ['3', '37.5%'], ['2', '100%'], ['0', '0%'], ['—', '—']])
const loop = sankeyMarkup([{ source: 'a', target: 'b', value: 2 }, { source: 'b', target: 'a', value: 1 }])
assert.match(loop, /流向包含循环/)
assert.doesNotMatch(loop, /data-sankey-band/)
assert.deepEqual(sankeyReadings(loop), [['2', '100%'], ['1', '100%']])
const hugeFlow = sankeyMarkup([{ source: 'a', target: 'b', value: Number.MAX_VALUE }, { source: 'a', target: 'c', value: Number.MAX_VALUE }])
assert.doesNotMatch(hugeFlow, /NaN|Infinity/)
assert.deepEqual(sankeyReadings(hugeFlow).map(row => row[1]), ['50%', '50%'])
assert.equal(SunburstChart, SteadySunburstChart)
assert.equal(SunburstChart, FinanceSunburst)
const sunburstMarkup = data => render(h(SunburstChart, { data }))
const sunburstReadings = html => Array.from(html.matchAll(/<td>([^<]+)<\/td><td>([^<]+)<\/td>/g), match => match.slice(1))
assert.match(sunburstMarkup([]), /暂无可绘制数据/)
assert.doesNotMatch(sunburstMarkup([{ label: '空仓', value: 0 }]), /data-sunburst-segment/)
const hierarchy = sunburstMarkup([
  { label: '甲', children: [{ label: '甲一', children: [{ label: '叶子', value: 4 }] }, { label: '甲二', value: 1 }, { label: '零', value: 0 }, { label: '缺数', value: -2 }] },
  { label: '乙', value: 5 },
])
assert.match(hierarchy, /data-sunburst-segment="2"/)
assert.deepEqual(sunburstReadings(hierarchy), [['5', '50%'], ['4', '80%'], ['4', '100%'], ['1', '20%'], ['0', '0%'], ['—', '—'], ['5', '50%']])
const hugeTree = sunburstMarkup([{ label: '父', children: [{ label: '一', value: Number.MAX_VALUE }, { label: '二', value: Number.MAX_VALUE }] }])
assert.doesNotMatch(hugeTree, /NaN|Infinity/)
assert.equal(sunburstReadings(hugeTree)[1][1], '50%')
assert.equal(sunburstReadings(hugeTree)[2][1], '50%')
assert.equal(WaffleChart, SteadyWaffleChart)
assert.equal(WaffleChart, FinanceWaffle)
const waffleMarkup = (values, props) => render(h(WaffleChart, {
  data: values.map((value, i) => ({ label: '类别' + i, value })), ...props,
}))
const assignedCells = html => Array.from(html.matchAll(/data-waffle-cell="([0-9]+)"/g), match => Number(match[1]))
assert.match(waffleMarkup([]), /暂无占比数据/)
assert.deepEqual(assignedCells(waffleMarkup([0, null, -1, Infinity, NaN])), [])
const waffleRows = waffleMarkup([3, 0, null, -4, Infinity, NaN, 1], { rows: 2, columns: 2 })
assert.deepEqual(assignedCells(waffleRows), [0, 0, 0, 6])
assert.deepEqual(Array.from(waffleRows.matchAll(/<td>([^<]+)<\/td><td>([^<]+)<\/td>/g), match => match.slice(1)),
  [['3', '75%'], ['0', '0%'], ['—', '—'], ['—', '—'], ['—', '—'], ['—', '—'], ['1', '25%']])
assert.deepEqual(assignedCells(waffleMarkup([1, 1, 1], { rows: 2, columns: 2 })), [0, 0, 1, 2])
assert.deepEqual(assignedCells(waffleMarkup([Number.MAX_VALUE, Number.MAX_VALUE], { rows: 1, columns: 2 })), [0, 1])
assert.match(waffleMarkup([100_000, 1]), /&lt;0.1%/)
assert.equal(GaugeChart, SteadyGaugeChart)
assert.equal(GaugeChart, FinanceGauge)
const gaugeMarkup = (value, props) => render(h(GaugeChart, {
  value, min: 90, max: 100, sections: [{ value: 100, label: '健康' }, { value: 98, label: '需关注' }], ...props,
}))
assert.match(gaugeMarkup(97.9), /class="cx-gauge-status">需关注/)
assert.match(gaugeMarkup(98), /class="cx-gauge-status">健康/)
assert.match(gaugeMarkup(100), /class="cx-gauge-status">健康/)
assert.match(gaugeMarkup(89), /class="cx-gauge-status">超出刻度/)
assert.doesNotMatch(gaugeMarkup(101), /data-gauge-pointer/)
assert.match(gaugeMarkup(NaN), /class="cx-gauge-value">—.*class="cx-gauge-status">暂无数据/)
assert.doesNotMatch(gaugeMarkup(null), /data-gauge-pointer/)
assert.match(gaugeMarkup(99, { sections: [{ value: 95, label: '异常' }] }), /class="cx-gauge-status">未定义区间/)
assert.match(gaugeMarkup(50, { min: Infinity }), /aria-label="刻度 0 至 100"/)
assert.match(gaugeMarkup(-3, { min: -10, max: 10, sections: [] }), /aria-label="刻度 -10 至 10"/)
assert.equal(BulletChart, SteadyBulletChart)
assert.equal(BulletChart, FinanceBullet)
const bulletMarkup = props => render(h(BulletChart, props))
assert.doesNotMatch(bulletMarkup({ value: null, target: NaN, ranges: [{ value: Infinity }] }),
  /class="cx-bullet-actual"|class="cx-bullet-target"|data-bullet-band|NaN|Infinity/)
assert.match(bulletMarkup({ value: 0, target: 0, unit: '%' }), /<dd>0%<\/dd>.*<dd>0%<\/dd>/)
const negativeBullet = bulletMarkup({ value: -2, target: 1, min: -5, ranges: [{ value: 5 }, { value: 0 }, { value: 0 }], unit: '%' })
assert.match(negativeBullet, /class="cx-bullet-actual" style="left:30%;width:20%"/)
assert.equal((negativeBullet.match(/data-bullet-band/g) ?? []).length, 2)
assert.match(negativeBullet, /-5% 至 0%.*0% 至 5%/)
assert.match(bulletMarkup({ value: 9, ranges: [{ value: 6 }] }), /<span>9<\/span>/)
const extremeBullet = bulletMarkup({ value: Number.MAX_VALUE, target: -Number.MAX_VALUE })
assert.doesNotMatch(extremeBullet, /NaN|Infinity/)
assert.match(extremeBullet, /class="cx-bullet-actual" style="left:50%;width:50%"/)
assert.equal(RadialBarChart, SteadyRadialBarChart)
assert.equal(RadialBarChart, FinanceRadialBar)
const radialMarkup = (values, props) => render(h(RadialBarChart, {
  data: values.map((value, i) => ({ label: '指标' + i, value })), ...props,
}))
assert.match(radialMarkup([]), /暂无可绘制数据/)
assert.doesNotMatch(radialMarkup([null, Infinity, NaN, -5]), /data-radial-bar|NaN|Infinity/)
const radial = radialMarkup([0, null, -1, .5, 1, Infinity], { max: 1, unit: '%' })
assert.deepEqual(Array.from(radial.matchAll(/<td>([^<]+)<\/td>/g), match => match[1]), ['0%', '—', '—', '0.5%', '1%', '—'])
assert.equal((radial.match(/data-radial-bar/g) ?? []).length, 2)
assert.match(radial, /stroke-dasharray="0.5 0.5"/)
assert.match(radialMarkup([50, 100], { max: 75 }), /0–100/)
assert.match(radialMarkup([0, 0]), /0–1/)
assert.equal(RadarChart, SteadyRadarChart)
assert.equal(RadarChart, FinanceRadar)
const radarMarkup = (scores, props) => render(h(RadarChart, {
  data: scores.map((score, dimension) => ({ score, dimension })), dimensionKey: 'dimension',
  series: [{ key: 'score', label: '得分' }], ...props,
}))
assert.match(radarMarkup([]), /暂无可绘制数据/)
assert.match(radarMarkup([null, -4, Infinity, NaN]), /暂无可绘制数据/)
assert.match(radarMarkup([0, 0, 0]), /0–1/)
assert.match(radarMarkup([2, 3, 11], { max: 5, unit: '分' }), /0–11分/)
assert.match(radarMarkup([2, 3, 4], { max: 10 }), /data-radar-shape/)
const radarGaps = radarMarkup([0, NaN, 2, null, Infinity, -1])
assert.doesNotMatch(radarGaps, /NaN|Infinity|data-radar-shape/)
assert.equal((radarGaps.match(/data-radar-point=/g) ?? []).length, 2)
assert.match(radarGaps, /cx="240" cy="124"[^>]*data-radar-point="0"/, 'zero maps to the center')
assert.equal(CompositeChart, SteadyCompositeChart)
assert.equal(CompositeChart, FinanceComposite)
const line = { key: 'price', label: '价格', mark: 'line', axis: 'right' }
const bar = { key: 'count', label: '数量', mark: 'bar' }
const composite = (values, series = [line, bar]) => render(h(CompositeChart, {
  xKey: 'day', data: values.map(([price, count], day) => ({ day, price, count })), series,
}))
assert.match(composite([]), /暂无可绘制数据/)
const sparseComposite = composite([[10, -1], [null, 0], [10, NaN]])
assert.doesNotMatch(sparseComposite, /Infinity|NaN/)
assert.equal((sparseComposite.match(/<circle /g) ?? []).length, 2, 'missing price separates two isolated points')
assert.match(sparseComposite, /data-y-axis="right"/)
assert.match(sparseComposite, /<g fill="[^"]+"><rect.*?<g color=/, 'bars paint underneath lines regardless of series order')
assert.doesNotMatch(composite([[null, -1], [Infinity, 4]]), /data-y-axis="right"/)
assert.doesNotMatch(composite([[32, 2], [34, 5]], [bar, { ...line, axis: 'left' }]), /data-y-axis="right"/)
assert.equal(FunnelChart, SteadyFunnelChart)
assert.equal(FunnelChart, FinanceFunnel)
const funnel = values => render(h(FunnelChart, {
  data: values.map((value, i) => ({ label: '阶段' + i, value })), formatValue: v => v + ' 人',
}))
assert.match(funnel([]), /暂无阶段数据/)
const steps = funnel([20, 10, 0, 0, 4, null, 8, 12, -1, Infinity, NaN])
const readings = Array.from(steps.matchAll(/<td>([^<]+)<\/td><td>([^<]+)<\/td>/g), match => match.slice(1))
assert.deepEqual(readings, [
  ['20 人', '—'], ['10 人', '50%'], ['0 人', '0%'], ['0 人', '—'], ['4 人', '—'], ['—', '—'],
  ['8 人', '—'], ['12 人', '150%'], ['—', '—'], ['—', '—'], ['—', '—'],
])
assert.doesNotMatch(steps, /Infinity|NaN/)
assert.match(funnel([8]), /points="0,0 100,0 100,32 0,32"/)
assert.doesNotMatch(funnel([0, 0]), /<polygon/)

assert.equal(CalendarHeatmap, SteadyCalendarHeatmap)
assert.equal(CalendarHeatmap, FinanceCalendarHeatmap)
const heatmap = (month, data, props) => render(h(CalendarHeatmap, { month, data, ...props }))
const leap = heatmap('2024-02', {
  '2024-02-27': 0, '2024-02-28': null, '2024-02-29': -2,
  '2024-02-30': 9, '2024-03-01': 99, '2024-02-02': Infinity, '2024-02-03': NaN,
}, { day: '2024-02-27', formatValue: v => v + ' 次' })
assert.match(leap, /aria-pressed="true" aria-label="2024-02-27 · 0 次"/)
assert.match(leap, /aria-label="2024-02-28 未记录"/)
assert.match(leap, /aria-label="2024-02-02 未记录"/)
assert.match(leap, /aria-label="2024-02-03 未记录"/)
assert.match(leap, /aria-label="2024-02-29 · -2 次"/)
assert.doesNotMatch(leap, /2024-02-30|2024-03-01|NaN|Infinity/)
assert.equal((leap.match(/<button /g) ?? []).length, 2)
assert.doesNotMatch(heatmap('2023-02', { '2023-02-29': 4 }), /<button|2023-02-29/)
assert.doesNotMatch(heatmap('2026-11', {}), /<button/)
assert.match(heatmap('2026-11', { '2026-11-05': { value: null, fields: [{ label: '记录', value: '待补充' }] } }),
  /<button[^>]+aria-label="2026-11-05 · 待补充"/)

assert.equal(PieChart, SteadyPieChart)
assert.equal(PieChart, FinancePie)
assert.equal(DonutChart, SteadyDonutChart)
assert.equal(DonutChart, FinanceDonut)
assert.equal(Allocation, SteadyAllocation)
const sectors = values => values.map((value, i) => ({ label: '类别' + i, value }))
for (const Chart of [PieChart, DonutChart]) {
  for (const data of [[], sectors([0, -1, null, NaN, Infinity])]) {
    const empty = render(h(Chart, { data, chartLabel: '不显示' }))
    assert.match(empty, />暂无占比数据<\/text>/)
    assert.doesNotMatch(empty, /<circle|<table|不显示/)
  }
  const full = render(h(Chart, { data: sectors([null, 0, 4]), withLegend: false }))
  assert.equal((full.match(/<circle /g) ?? []).length, 1)
  assert.match(full, /类别2 · 100%/)
  assert.doesNotMatch(full, /stroke-dasharray|<table/)
  const half = render(h(Chart, { data: sectors([Number.MAX_VALUE, NaN, Number.MAX_VALUE]) }))
  assert.equal((half.match(/stroke-dasharray="0.5 0.5"/g) ?? []).length, 2)
  assert.match(half, /stroke-dashoffset="-0.5"/)
  assert.doesNotMatch(half, /Infinity|NaN|类别1/)
}
const legacyAllocation = render(h(Allocation, { data: [{ label: '股票', value: 60 }, { label: '国债', value: 40 }] }))
assert.match(legacyAllocation, /持仓配置/)
assert.match(legacyAllocation, /组合权重/)
assert.match(legacyAllocation, /<rect /)

assert.equal(Sparkline, SteadySparkline)
assert.equal(Sparkline, FinanceSparkline)
const trend = data => render(h(Sparkline, { data, width: 104, label: '访问量' }))
for (const data of [[], [null, undefined, NaN, Infinity, -Infinity]]) {
  const html = trend(data)
  assert.match(html, /aria-label="访问量，暂无数据"/)
  assert.match(html, />—<\/text>/)
  assert.doesNotMatch(html, /<(path|circle)\b/)
}
for (const missing of [null, undefined, NaN, Infinity, -Infinity]) {
  assert.match(trend([0, 1, missing, 3, 4]), /d="M2,22 L27,17.25 M77,7.75 L102,3"/)
}
assert.match(trend([0]), /<circle[^>]+cx="52" cy="12.5"/)
assert.match(trend([null, 0, null, null, 1]), /<circle[^>]+cx="27" cy="22".*<circle[^>]+cx="102" cy="3"/)
assert.match(trend([0, 0]), /d="M2,12.5 L102,12.5"/)
assert.doesNotMatch(trend([-Number.MAX_VALUE, 0, Number.MAX_VALUE]), /Infinity|NaN/)
const sparse = [2, , 3]
assert.equal((trend(sparse).match(/<circle /g) ?? []).length, 2)
assert.doesNotMatch(trend(sparse), /<path/)
assert.match(render(h(Sparkline, { data: [1, 2] })), /aria-hidden="true"/)
const watchlist = render(h(StockWatchlist, {
  quotes: [{ name: '示例', symbol: 'A', price: null, previousClose: null }],
  selectedSymbol: null, onSelect() {},
}))
assert.match(watchlist, /width="56" height="26"[^>]*aria-label="示例收盘走势，暂无数据"/)

assert.equal(Drawer, SteadyDrawer)
assert.equal(Tabs, SteadyTabs)
assert.match(render(h(Drawer, { title: '筛选', trigger: h('button', null, '打开') }, '条件')), />打开<\/button>/)
assert.equal(Combobox, SteadyCombobox)
assert.equal(MultiSelect, SteadyMultiSelect)
assert.match(render(h(MultiSelect, { label: '行业', defaultValue: ['a'], options: [{ label: '软件', value: 'a' }] })), /移除软件/)
assert.equal(Table, SteadyTable)
assert.equal(Pagination, SteadyPagination)
const tableProps = { caption: '订单', rowKey: row => row.id, groupBy: row => row.group,
  columns: [{ key: 'id', header: '单号', render: row => row.id }] }
const grouped = render(h(Table, { ...tableProps, data: [{ id: 'A', group: '已成交' }, { id: 'B', group: '已成交' }] }))
assert.equal((grouped.match(/scope="rowgroup"/g) ?? []).length, 1)
assert.equal((grouped.match(/scope="row"/g) ?? []).length, 2)
assert.match(render(h(Table, { ...tableProps, data: [], emptyText: '没有成交' })), /没有成交/)
assert.equal(render(h(Pagination, { total: 0 })), '')
const lastPage = render(h(Pagination, { total: 8, value: 99 }))
assert.match(lastPage, /aria-label="第 8 页" aria-current="page"/)
assert.match(lastPage, /aria-label="下一页" disabled/)
assert.ok((render(h(Pagination, { total: 1000000, value: 500000 })).match(/<button/g) ?? []).length < 10)

const snapshots = [
  { day: '2026-11-20', assets: 100 }, { day: '2026-11-23', assets: 200 },
].map(row => ({ ...row, netFlow: 0, benchmark: 1, positions: [], trades: [] }))
const account = { id: 'a', name: 'Test', kind: '账户', currency: 'CNY', snapshots }
const maskedCalendar = assets => render(h(PortfolioCalendar, {
  account: { ...account, snapshots: assets.map((value, i) => ({
    ...snapshots[0], day: '2026-11-' + (20 + i), assets: value,
  })) }, hideAmounts: true,
}))
assert.equal(maskedCalendar([100, 110, 200]), maskedCalendar([100, 180, 200]))
assert.match(maskedCalendar([100, 110, 200]), /••••/)
const text = element => render(element).replace(/<[^>]+>/g, '')
const scatterAxes = { xAxis: { label: 'PE', unit: '倍' }, yAxis: { label: '增长', unit: '%' } }
const businessRows = [{ name: '北辰', pe: 12, growth: -5, sector: '制造', cap: 85 }, { name: '缺数', growth: 2 }]
const mappedChart = render(h(ScatterChart, { data: businessRows, labelKey: 'name', groupKey: 'sector',
  xAxis: { ...scatterAxes.xAxis, key: 'pe' }, yAxis: { ...scatterAxes.yAxis, key: 'growth' },
  size: { key: 'cap', label: '市值', unit: '亿元' } }))
const legacyChart = render(h(ScatterChart, { ...scatterAxes, sizeLabel: '市值', sizeUnit: '亿元', data: [
  { label: '北辰', x: 12, y: -5, group: '制造', size: 85 }, { label: '缺数', x: null, y: 2 },
] }))
assert.equal(mappedChart, legacyChart)
assert.match(mappedChart, /北辰 · 制造，PE 12倍，增长 -5%，市值 85亿元/)
const overview = day => text(h(AccountOverview, { account, day }))
assert.match(overview('2026-11-21'), /资产 · CNY · 截至 2026-11-20100所选日盈亏—/)
assert.match(overview('2026-11-19'), /资产 · CNY—所选日盈亏—/)
assert.match(overview(undefined), /资产 · CNY200所选日盈亏\+100/)
for (const day of ['2026-11-21', '2026-10-01', '2026-12-01']) {
  const calendar = render(h(PortfolioCalendar, { account, day }))
  assert.ok(calendar.includes(day + ' · 未记录'))
  assert.doesNotMatch(calendar, /<button[^>]*class="cx-cal-tile"[^>]*aria-pressed="true"/)
}
const prices = closes => closes.map((close, i) => ({
  day: '2026-11-' + (23 + i), open: 100, high: 120, low: 100, volume: 300, close,
}))
const quote = closes => text(h(StockChart, { stock: {
  symbol: 'A', name: 'Test', candles: prices(closes), macd: [], rsi: [],
} }))
assert.ok(quote([100, null, 120]).includes('—2026-11-25 收盘'))
assert.ok(quote([100, 110, 121]).includes('+10.00%2026-11-25 收盘'))

const curve = (values, filled) => render(h(ReturnCurve, {
  points: values.map((value, i) => ({ date: '2026-11-' + (20 + i), returnPct: value, benchmarkPct: value })),
  activeIndex: 0, onInspect() {}, label: '收益', filled,
}))
for (const filled of [true, false]) {
  for (const [values, dots] of [[[3], 2], [[3, null, 4], 4], [[3, 4], 0]]) {
    assert.equal((curve(values, filled).match(/<circle /g) ?? []).length, dots)
  }
}
