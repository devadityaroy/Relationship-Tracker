import { test } from 'node:test'
import assert from 'node:assert/strict'
import { layout, visit } from '../src/pose.ts'
import { footfall, Routine, sofa } from '../src/routine.ts'

test('Foot contacts stay planted through stance and meet at each stop', () => {
  for (let steps = 2; steps <= 20; steps++)
    for (const foot of [0, 1]) {
      for (const end of [0, steps]) {
        const { offset, lift } = footfall(end, steps, foot)
        assert.ok(Math.abs(offset) < 1e-8 && lift < 1e-8)
      }
      for (let k = 0; k < steps; k++) {
        const a = footfall(k + 0.1, steps, foot)
        const b = footfall(k + 0.9, steps, foot)
        if (k % 2 !== foot) {
          assert.equal(a.lift, 0)
          assert.ok(Math.abs(a.offset - b.offset - 0.8) < 1e-8)
        } else assert.ok(footfall(k + 0.5, steps, foot).lift > 0.99)
        const left = footfall(k + 1 - 1e-6, steps, foot)
        const right = footfall(k + 1, steps, foot)
        assert.ok(Math.abs(left.offset - right.offset) < 0.00001)
      }
    }
})

for (const mobile of [false, true]) {
  const scene = layout(mobile)
  const label = mobile ? 'phone' : 'desktop'
  test(label + ' trips visit the correct slots, finish seated, and include capped entries', () => {
    for (let n = 0; n <= 16; n++)
      for (const target of [Math.max(0, n - 5), Math.min(16, n + 1)]) {
        const routine = new Routine(scene, n, target)
        const places = []
        const initial = routine.advance(0)
        assert.equal(initial.sit, 1)
        let previous = initial
        for (const seg of routine.segments) {
          const start = seg.sample(0)
          assert.ok(Math.hypot(start.x - previous.x, start.y - previous.y) < 0.001)
          assert.ok(Math.abs(Math.sin(start.yaw) - Math.sin(previous.yaw)) < 0.001)
          const p = seg.sample(0.5)
          if (p.slot) {
            const expected = visit(scene, p.slot)
            assert.equal(p.x, expected.x)
            assert.equal(p.y, expected.y)
            assert.equal(p.reach, 1)
            places.push(scene.slots.indexOf(p.slot))
          }
          previous = seg.sample(1)
        }
        const expected = Array.from({ length: Math.abs(n - target) }, (_, i) =>
          target > n ? n + i : n - i - 1,
        )
        if (n === target) assert.equal(places.length, 1)
        else assert.deepEqual(places, expected)
        assert.equal(previous.sit, 1)
        assert.equal(previous.social, 1)
        assert.equal(previous.x, sofa(scene).x)
        assert.equal(routine.advance(100), undefined)
        assert.equal(routine.count, target)
      }
  })
  test(label + ' handoffs commit once at variable frame rates', () => {
    for (const fps of [24, 60, 120]) {
      const r = new Routine(scene, 16, 11)
      const counts = [16]
      for (let i = 0; i < fps * 42 && r.advance(1 / fps); i++) {
        if (counts.at(-1) !== r.count) counts.push(r.count)
      }
      assert.deepEqual(counts, [16, 15, 14, 13, 12, 11])
    }
  })
}
