import test from 'node:test'
import assert from 'node:assert/strict'
import {
  applyGridEdits,
  columnLetter,
  computeGridSummary,
  parseGridClipboard,
  parseGridValue,
  serializeGridRows,
} from '../../packages/studio/src/primitives/data-grid-utils.ts'

test('columnLetter maps 0-based indices to spreadsheet letters', () => {
  assert.equal(columnLetter(0), 'A')
  assert.equal(columnLetter(25), 'Z')
  assert.equal(columnLetter(26), 'AA')
  assert.equal(columnLetter(27), 'AB')
})

test('parseGridValue validates numbers, bounds, and select options', () => {
  assert.equal(parseGridValue(' 42.5 ', { type: 'number', min: 0, max: 100 }), 42.5)
  assert.throws(() => parseGridValue('abc', { type: 'number' }), /有效数字/)
  assert.throws(() => parseGridValue('-1', { type: 'number', min: 0 }), /不能小于 0/)
  assert.throws(() => parseGridValue('120', { type: 'number', max: 100 }), /不能大于 100/)
  assert.equal(parseGridValue('执行中', { type: 'select', options: ['待核对', '执行中'] }), '执行中')
  assert.throws(() => parseGridValue('非法项', { type: 'select', options: ['待核对', '执行中'] }), /可用选项/)
})

test('parseGridClipboard round-trips quoted tabs, quotes, and newlines', () => {
  const parsed = parseGridClipboard('A\t"B\t1"\r\n"line1\nline2"\t"say ""hi"""\r\n')
  assert.deepEqual(parsed, [
    ['A', 'B\t1'],
    ['line1\nline2', 'say "hi"'],
  ])
})

test('serializeGridRows protects against formula injection and quotes delimiters', () => {
  const csv = serializeGridRows([
    ['=SUM(A1:A2)', '+123', -42, 'a,b', 'say "ok"'],
  ])
  assert.equal(csv, "'=SUM(A1:A2),'+123,-42,\"a,b\",\"say \"\"ok\"\"\"")
})

test('applyGridEdits supports apply and undo without mutating original rows', () => {
  const rows = [
    { id: '1', name: 'Alpha', amount: 10 },
    { id: '2', name: 'Beta', amount: 20 },
  ]
  const edits = [{ rowId: '2', key: 'amount', before: 20, after: 35 }]
  const updated = applyGridEdits(rows, r => r.id, edits, false)
  assert.equal(rows[1].amount, 20)
  assert.equal(updated[1].amount, 35)
  const reverted = applyGridEdits(updated, r => r.id, edits, true)
  assert.equal(reverted[1].amount, 20)
})

test('computeGridSummary handles sum, average, and count', () => {
  const rows = [
    { id: '1', v: 10 },
    { id: '2', v: 20 },
    { id: '3', v: 30 },
  ]
  assert.equal(computeGridSummary(rows, 'v', 'sum'), 60)
  assert.equal(computeGridSummary(rows, 'v', 'average'), 20)
  assert.equal(computeGridSummary(rows, 'v', 'count'), 3)
})
