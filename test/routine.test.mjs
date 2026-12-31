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
  test(label + ' keeps her seated for unchanged counts, including full and empty shelves', () => {
    for (let count = 0; count <= 16; count++) {
      const routine = new Routine(scene, count, count)
      assert.equal(routine.segments.length, 0)
      assert.equal(routine.advance(0), undefined)
      assert.equal(routine.count, count)
    }
  })
  test(label + ' trips visit the correct slots and finish seated', () => {
    for (let n = 0; n <= 16; n++)
      for (const target of [Math.max(0, n - 5), Math.min(16, n + 1)]) {
        if (n === target) continue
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
        assert.deepEqual(places, expected)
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

import { windowPose, windowDuration } from '../src/routine.ts'
for (const phone of [false, true]) {
  const scene = layout(phone)
  test('Even the highest shelf leaves both feet on the floor · ' + scene.width, () => {
    for (const slot of scene.slots) assert.equal(visit(scene, slot).y, scene.floor)
    for (const segment of new Routine(scene, 0, 16).segments) {
      for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        const pose = segment.sample(t)
        assert.ok(pose.y >= sofa(scene).y && pose.y <= scene.floor)
        if (pose.slot) assert.equal(pose.y, scene.floor)
      }
    }
  })
  test(
    'Window visit keeps seats separate, hands free while walking, and returns home · ' +
      scene.width,
    () => {
      let last
      for (let i = 0; i <= windowDuration * 60; i++) {
        const p = windowPose(scene, i / 60)
        const q = p.partner
        assert.ok(q.x - p.x >= 145 * p.size)
        for (const actor of [p, q]) {
          if (actor.drink > 0) assert.equal(actor.sit, 1)
          assert.ok(actor.sip <= actor.drink)
        }
        if (last)
          for (const [a, b] of [
            [p, last],
            [q, last.partner],
          ])
            assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 7)
        last = p
      }
      assert.equal(last.x, sofa(scene).x)
      assert.equal(last.partner.y, sofa(scene).y)
      assert.equal(last.sit, 1)
      assert.equal(last.social, 1)
    },
  )
}

import { windowSeat } from '../src/routine.ts'
for (const mobile of [true, false]) {
  const room = layout(mobile)
  test('Slab contact, cup handoffs and step distance · ' + room.width, () => {
    const seat = windowSeat(room, true)
    let previous
    for (let tick = 0; tick <= windowDuration * 120; tick++) {
      const p = windowPose(room, tick / 120)
      for (const actor of [p, p.partner]) {
        if (actor.window > 0 && actor.sit === 0) assert.ok(actor.y >= sofa(room).y)
        if (actor.window === 1 && actor.sit === 1) {
          const seat = windowSeat(room, actor === p)
          assert.equal(actor.y, seat.y)
          assert.equal(actor.size, seat.size)
          assert.equal(actor.x, seat.x)
          const hip = actor.y - (actor === p ? 119 : 125) * actor.size
          const edge = mobile ? 983 - actor.x * 0.48 : 763 - actor.x * 0.37
          assert.ok(hip < edge && hip > edge - 30)
        }
        if (actor.sit > 0) {
          assert.ok(actor.window === 0 || actor.window === 1)
          assert.equal(Math.abs(actor.yaw), 0)
        }
        if (actor.drink > 0) assert.equal(actor.reachCup, 1)
        if (actor.nestle > 0) assert.equal(actor.sit, 1)
        if (previous && actor.window > 0 && actor.window < 1) {
          const last = actor === p ? previous : previous.partner
          const distance = Math.hypot(actor.x - last.x, (actor.y - last.y) / Math.sin(0.135))
          assert.ok(
            Math.abs(distance - (actor.step - last.step) * actor.stride * actor.size) < 1e-7,
          )
        }
      }
      previous = p
    }
    const leaving = windowPose(room, 2.72)
    assert.ok(leaving.step > 0 && leaving.partner.step === 0)
    assert.notEqual(leaving.steps, leaving.partner.steps)
    const together = windowPose(room, windowDuration / 2)
    assert.equal(together.nestle, 1)
    assert.equal(together.partner.nestle, 1)
    assert.ok(together.partner.x - together.x < 150 * seat.size)
  })
}

test('Changing the layout during a plant visit preserves the current leg and completed transfers', () => {
  let routine = new Routine(layout(false), 16, 11)
  for (let n = 0; n < 80; n++) {
    const before = routine.advance(0.22)
    if (!before) break
    const count = routine.count
    routine = routine.reframe(layout(n % 2 === 0))
    const after = routine.advance(0)
    assert.ok(Math.abs(after.sit - before.sit) < 1e-8)
    assert.equal(after.slot?.plant, before.slot?.plant)
    assert.equal(routine.count, count)
    assert.ok(Math.abs(after.transfer - before.transfer) < 1e-8)
    if (before.steps > 0)
      assert.ok(Math.abs(after.step / after.steps - before.step / before.steps) < 1e-8)
  }
  routine.advance(100)
  assert.equal(routine.count, 11)
})
