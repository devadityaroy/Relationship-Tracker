import test from 'node:test'
import assert from 'node:assert/strict'
import { gestures } from '../src/gestures.ts'

test('The two greetings are staggered and a single wave only moves her hand', () => {
  const pair = { start: 0, kind: 'duet' }
  const first = gestures(0.5, 1, pair)
  assert.ok(first.wave(true) > first.wave(false))
  const both = gestures(1.4, 1, pair)
  assert.equal(both.wave(true), 1)
  assert.equal(both.wave(false), 1)
  assert.equal(gestures(1.4, 1, { start: 0, kind: 'wave' }).wave(false), 0)
})

test('A hug releases their hands, and a kiss starts at the lips before release', () => {
  const hug = gestures(2, 1, { start: 0, kind: 'snuggle' })
  assert.equal(hug.hug, 1)
  assert.equal(hug.settle, 1)
  assert.equal(hug.hold, 0)
  const kiss = { start: 0, kind: 'kiss' }
  assert.equal(gestures(1, 1, kiss).kiss, 1)
  assert.equal(gestures(1, 1, kiss).release, 0)
  assert.equal(gestures(1.8, 1, kiss).release, 1)
})

test('Gestures yield to the plant routine and blend out when interrupted', () => {
  for (const kind of ['kiss', 'snuggle', 'duet', 'wave']) {
    const tapped = { start: 11, kind }
    for (let i = 0; i < 270; i++) {
      const now = 11 + i / 60
      const pose = gestures(now, 0, tapped)
      assert.deepEqual(
        [pose.wave(true), pose.wave(false), pose.hold, pose.hug, pose.kiss, pose.look],
        [0, 0, 0, 0, 0, 0],
      )
    }
    const ended = gestures(13.5, 1, { ...tapped, end: 13 })
    const idle = gestures(13.5, 1)
    for (const name of ['look', 'hug', 'settle', 'hold', 'comfort', 'laugh', 'kiss', 'cuddle']) {
      assert.equal(ended[name], idle[name])
    }
  }
})

test('Tea frees the hands, brings the cups together and lets the couple sip', () => {
  const tea = { kind: 'tea', start: 0 }
  const toast = gestures(1.4, 1, tea)
  assert.equal(toast.toast, 1)
  assert.equal(toast.sip, 0)
  assert.equal(toast.hold, 0)
  assert.equal(gestures(2.6, 1, tea).sip, 1)
  assert.equal(gestures(2.6, 0, tea).tea, 0)
  assert.equal(gestures(4.2, 1, tea).tea, 0)
})
