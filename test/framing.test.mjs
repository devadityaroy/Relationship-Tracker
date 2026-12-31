import { test } from 'node:test'
import assert from 'node:assert/strict'
import { frameRoom, cameraOffset, tourShot, duration } from '../src/framing.ts'
import { sofa } from '../src/routine.ts'
test('Room, plants, characters and hit targets keep one scale on resize', () => {
  for (const [w, h] of [
    [320, 568],
    [390, 844],
    [820, 1180],
    [768, 770],
    [844, 390],
    [1024, 768],
    [1366, 768],
    [1585, 992],
    [1920, 1080],
    [3440, 1440],
  ]) {
    const frame = frameRoom(w, h)
    const { room, width, height, left, top, scale } = frame
    assert.ok(Math.abs(width / room.width - height / room.height) < 1e-8)
    assert.ok(Math.abs(left + width / 2 - w / 2) < 0.001)
    for (const slot of room.slots) {
      assert.ok(slot.x * scale + left > 0 && slot.x * scale + left < w)
      assert.ok(slot.y * scale + top > 0 && slot.y * scale + top < h)
    }
    const seat = sofa(room)
    assert.ok(seat.y * scale + top < h)
    assert.ok((seat.y - 430 * seat.size) * scale + top > 0)
  }
})
test('Tour starts and ends wide and never pans beyond the backplate', () => {
  for (const [w, h] of [
    [390, 844],
    [1366, 768],
    [768, 1024],
    [3440, 1440],
  ]) {
    const f = frameRoom(w, h)
    for (let i = 0; i <= duration * 60; i++) {
      const shot = tourShot(i / 60, f.portrait)
      const offset = cameraOffset(f, shot)
      assert.ok(Math.abs(offset.x) <= Math.max(0, (f.width * shot.zoom - w) / 2) + 0.001)
      assert.ok(Math.abs(offset.y) <= Math.max(0, (f.height * shot.zoom - h) / 2) + 0.001)
      if (i === 0 || i === duration * 60) assert.equal(shot.zoom, 1)
    }
  }
})
