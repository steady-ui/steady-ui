import { test } from 'node:test'
import assert from 'node:assert/strict'
import { matchesFilter } from '../../packages/studio/src/primitives/filter-rules.ts'
import { decisions, recipes } from '../tools/studio-decisions.mjs'
import { checkStudioSource, recommendStudio } from '../tools/studio-assist.mjs'

const contains = value => ({ field: 'team', operator: 'contains', value })
const lt = value => ({ field: 'count', operator: 'lt', value })
const or = (...children) => ({ logic: 'or', children })
const and = (...children) => ({ logic: 'and', children })

test('Nested filters skip incomplete branches without matching unrelated rows', () => {
  const rows = [{ team: 'Alpha', count: 2 }, { team: 'Beta', count: 5 }, { team: 'Gamma', count: 1 }]
  const filter = and(or(contains('ALP'), contains('beta')), or(and(), lt('4'), contains(' ')))
  assert.deepEqual(rows.filter(row => matchesFilter(row, filter)), [rows[0]])
  assert.ok(matchesFilter(rows[0], or(contains(''), and())))
})

test('Numeric comparisons preserve zero and reject missing and malformed values', () => {
  for (const count of [undefined, null, '', ' ', 'unknown', '-Infinity']) {
    assert.equal(matchesFilter({ count }, and(lt('1'))), false)
  }
  assert.equal(matchesFilter(Object.create({ count: 0 }), and(lt('1'))), false)
  assert.equal(matchesFilter({ count: 0 }, and(lt('1'))), true)
  assert.equal(matchesFilter({ count: 1 }, and(lt('1'))), false)
})

test('Studio JSX check resolves aliases, subpaths and removed chart props', () => {
  const modules = { '.': ['Button','Theme'], './charts': ['SteadyRadialBarChart'] }
  assert.deepEqual(checkStudioSource(`import { Theme } from '@steady-ui/studio'
    const preview = <Theme style={{ background: 'var(--cx-card-surface)' }} />`, modules), [])
  const source = `
    import { SteadyRadialBarChart as Ring } from '@steady-ui/studio/charts'
    import { Button, Missing } from '@steady-ui/studio'
    const demo = <><Ring semiCircle/><Button style={{borderRadius: 20}}/><input/></>
  `
  const issues = checkStudioSource(source, modules)
  assert.equal(issues.length, 4)
  for (const keyword of ['Missing', 'variant="semi"', 'borderRadius', 'Input']) {
    assert.ok(issues.some(issue => issue.includes(keyword)))
  }
  assert.deepEqual(checkStudioSource(`import { Button as Save } from '@acme/steady-ui-studio'
    const demo = <Save type="submit">保存</Save>`, modules), [])
})

test('Studio recommends specialized workflows ahead of broad keyword matches', () => {
  const first = query => recommendStudio(query, recipes)[0]?.components[0]
  assert.equal(first('表格编辑与搜索'), 'DataGrid')
  assert.equal(first('不定行高的表格'), 'Table')
  assert.equal(first('分步表单'), 'Wizard')
  assert.equal(first('多条件筛选列表'), 'FilterBuilder')
  assert.equal(first('查看 DIFF'), 'Review')
  assert.equal(first('无匹配项'), undefined)
  for (const [name,[avoid, alternatives, peers]] of Object.entries(decisions)) {
    assert.ok(avoid && alternatives.length && peers.length, name)
    assert.ok(![...alternatives, ...peers].includes(name), name)
  }
})

test('Studio checks JSX composition for aliases and namespace imports only from Studio', () => {
  const modules = {'.':['SteadySeriesChart', 'Alert', 'Form', 'PageShell', 'Card']}
  const issues = checkStudioSource(`
    import {SteadySeriesChart as Series, Card as Panel} from '@steady-ui/studio'
    import * as Ui from '@acme/steady-ui-studio'
    const bad = <Ui.PageShell><Ui.PageShell/><Panel><Series/></Panel>
      <Ui.Form><Ui.Form/></Ui.Form><Ui.Alert description="oops" />
    </Ui.PageShell>
    const unrelated = <Card><SeriesChart/></Card>
  `, modules)
  assert.equal(issues.length, 4)
  for (const word of ['PageShell','SeriesChart','FormList','children']) {
    assert.ok(issues.some(message => message.includes(word)))
  }
})
