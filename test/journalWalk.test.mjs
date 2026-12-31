import assert from 'node:assert/strict'
import { test } from 'node:test'
import { layout } from '../src/pose.ts'
import { sofa } from '../src/routine.ts'
import { journalWalk, pickupTime, pitch, readTime } from '../src/journalWalk.ts'

for (const mobile of [false, true]) {
  const room = layout(mobile)
  const seat = sofa(room)
  const label = mobile ? 'phone' : 'desktop'
  test(label + ' journal meets both hands on the mantel without a position jump', () => {
    const { pose, book, shelf, carried, grip, lift } = journalWalk(room, pickupTime)
    assert.ok(!journalWalk(room, pickupTime - 0.001).carried)
    assert.ok(carried)
    assert.equal(grip, 1)
    assert.equal(lift, 0)
    assert.equal(pose.sit, 0)
    assert.equal(pose.yaw, Math.PI / 2)
    const x = pose.x + pose.size * book.z
    const y = pose.y - pose.size * (249 + book.y) * Math.cos(pitch)
    assert.ok(Math.abs(x - shelf.x) < 1e-6)
    assert.ok(Math.abs(y - shelf.y) < 1e-6)
    assert.equal(shelf.size, pose.size)
  })
  test(label + ' journal opens only after the return and sit-down', () => {
    for (const rate of [12, 24, 40, 60, 120]) {
      let last = journalWalk(room, 0)
      let reached = false
      for (let frame = 1; frame <= readTime * rate; frame++) {
        const current = journalWalk(room, frame / rate)
        const { pose, progress, grip, read, carried } = current
        if (progress === 1) reached = true
        if (carried) assert.ok(reached && grip === 1)
        if (read > 0) {
          assert.ok(carried)
          assert.equal(pose.sit, 1)
          assert.equal(progress, 0)
        }
        const distance = Math.hypot(pose.x - last.pose.x, (pose.y - last.pose.y) / Math.sin(pitch))
        if (distance > 0) {
          assert.equal(pose.sit, 0)
          assert.ok(
            Math.abs(distance - (pose.step - last.pose.step) * pose.stride * pose.size) < 1e-5,
          )
        }
        assert.ok(Math.abs(pose.yaw - last.pose.yaw) < 7 / rate)
        last = current
      }
      const end = journalWalk(room, readTime)
      assert.equal(end.read, 1)
      assert.equal(end.pose.x, room.center + 81 * seat.size)
      assert.equal(end.pose.y, seat.y)
      assert.ok(Math.abs(end.pose.yaw) < 1e-7)
    }
  })
}
