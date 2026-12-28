import assert from 'node:assert/strict'
import test from 'node:test'
import { goalProgress, goalSegments } from '../../packages/studio/src/charts/goal-progress.ts'

test('a recorded zero has a track, missing values and invalid targets have no fraction', () => {
  assert.deepEqual(goalProgress(0, 5), { actual: 0, goal: 5, fraction: 0, percent: '0%' })
  for (const value of [null, -1, NaN, Infinity]) {
    assert.equal(goalProgress(value, 5).fraction, null)
    assert.equal(goalProgress(value, 5).actual, null)
  }
  for (const target of [undefined, 0, -1, NaN, Infinity]) {
    assert.deepEqual(goalProgress(4, target), { actual: 4, goal: null, fraction: null, percent: '—' })
  }
})

test('progress is per target, and readings retain achievement above 100%', () => {
  assert.equal(goalProgress(20, 35).percent, '57.1%')
  assert.equal(goalProgress(20, 40).fraction, .5)
  assert.deepEqual(goalProgress(12, 10), { actual: 12, goal: 10, fraction: 1, percent: '120%' })
})

test('goal arcs keep their target shares after gaps and retain original indices', () => {
  for (const rounded of [true, false]) {
    const arcs = goalSegments([.4, 0, .35, .25], rounded)
    assert.equal(arcs[1], null)
    const angles = arcs.filter(Boolean).map(({ d }) => {
      const [, x, y, , , , , , , x2, y2] = d.split(' ')
      return Math.atan2(-y2, -x2) - Math.atan2(-y, -x)
    })
    const total = angles.reduce((sum, angle) => sum + angle, 0)
    assert.ok(total > 0 && total < Math.PI)
    angles.forEach((angle, i) => assert.ok(Math.abs(angle / total - [.4, .35, .25][i]) < 1e-8))
    assert.deepEqual(goalSegments([0], rounded), [null])
  }
})
