import assert from 'node:assert/strict'
import test from 'node:test'
import { PNG } from 'pngjs'
import { compareImages } from '../tools/studio-visuals.mjs'
import { message, zhControls, enControls } from '../../packages/studio/src/tokens/control-messages.ts'
import { parseGridValue } from '../../packages/studio/src/primitives/data-grid-utils.ts'
import { numberFormat } from '../../packages/studio/src/tokens/number-formats.ts'
import { goalProgress } from '../../packages/studio/src/charts/goal-progress.ts'
import { investmentLabel } from '../../packages/studio/src/blocks/investment-labels.ts'

test('chart formatters use the selected locale independently of the label language', () => {
  assert.equal(numberFormat('en-US', 'compact').format(12000), '12K')
  assert.equal(numberFormat('zh-CN', 'compact').format(12000), '1.2万')
  const expected = new Intl.NumberFormat('de-DE', { style: 'percent', maximumFractionDigits: 1 })
  assert.equal(goalProgress(1, 3, numberFormat('de-DE', 'percent')).percent, expected.format(1 / 3))
  assert.equal(investmentLabel('回放', true), 'Replay')
  assert.equal(investmentLabel('收益对比', true), 'Compare returns')
  assert.equal(investmentLabel('回放', false), '回放')
  for (const custom of ['自选组合一', 'toString']) assert.equal(investmentLabel(custom, true), custom)
})

test('control messages cover both locales and interpolate user content only once', () => {
  assert.deepEqual(Object.keys(zhControls).sort(), Object.keys(enControls).sort())
  for (const messages of [zhControls, enControls]) {
    for (const [key, value] of Object.entries(messages)) assert.ok(value.trim(), key)
  }
  const values = { file: 'logs-{count}-$&.csv', count: 2 }
  assert.equal(message('{file} ({count}/{count}) {unknown}', values), 'logs-{count}-$&.csv (2/2) {unknown}')
})

test('grid validation respects the active messages while retaining default errors', () => {
  const column = {type: 'number', min: 3, max: 5}
  assert.equal(parseGridValue('4', column, enControls), 4)
  assert.throws(() => parseGridValue('2', column), /不能小于 3/)
  assert.throws(() => parseGridValue('2', column, enControls), /Minimum value is 3/)
  assert.throws(() => parseGridValue('6', column, enControls), /Maximum value is 5/)
  assert.throws(() => parseGridValue('', column, enControls), /Enter a valid number/)
  assert.throws(() => parseGridValue('b', {type:'select', options:['a']}, enControls), /Choose an available option/)
})

test('visual check detects geometry and color regressions while tolerating isolated pixels', () => {
  const png = new PNG({ width: 40, height: 40 })
  png.data.fill(255)
  const baseline = PNG.sync.write(png)
  assert.equal(compareImages(baseline, baseline).pixels, 0)
  const resized = PNG.sync.write(new PNG({width: 41, height: 40}))
  assert.match(compareImages(baseline, resized).error, /Size changed/)
  png.data.fill(0, 0, 3)
  assert.equal(compareImages(baseline, PNG.sync.write(png)).error, undefined)
  for (let i = 0; i < 100; i++) png.data.fill(0, 4 * i, 4 * i + 3)
  const result = compareImages(baseline, PNG.sync.write(png))
  assert.match(result.error, /changed pixels/)
  assert.ok(result.pixels > result.limit)
  assert.equal(PNG.sync.read(result.diff).width, 40)
})

test('split examples use public runtime imports and drive both nested and outer themes', async () => {
  const { splitExample } = await import('../tools/check-studio-catalog.mjs')
  const source = `import { Theme, Button as Save, type ButtonProps } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'
export default () => <Theme theme="light"><Theme><Save>OK</Save></Theme></Theme>`
  const output = splitExample(source, { Theme:'./styles/Theme', Button:'./styles/Button' })
  assert.match(output, /import '@steady-ui\/studio\/styles\/Button'/)
  assert.doesNotMatch(output, /styles.css|styles\/ButtonProps/)
  assert.equal(output.match(/theme=\{window.sampleTheme\}/g).length, 2)
})

test('Studio guidance catches unknown styles including pure CSS paths and type-only names', async () => {
  const { checkStudioSource } = await import('../tools/studio-assist.mjs')
  const check = name => checkStudioSource("import '@steady-ui/studio/styles/" + name + "'", {'.':['Button','ButtonProps']}, {Button:'./styles/Button'})
  for (const id of ['Button', 'Button.css']) assert.deepEqual(check(id), [])
  for (const id of ['ButtonProps','Buton.css']) assert.equal(check(id).length, 1)
})
