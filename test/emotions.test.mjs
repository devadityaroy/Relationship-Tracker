import test from 'node:test'
import assert from 'node:assert/strict'
import { choices, interaction } from '../src/emotions.ts'

test('each pair has matching speech and compatible gestures', () => {
  for (const her of choices.her)
    for (const him of choices.him) {
      const scene = interaction({ her, him })
      if (her !== 'idle') assert.ok(scene.words.her)
      if (him !== 'idle') assert.ok(scene.words.him)
      if (her === 'angry' || him === 'focus' || him === 'talk') {
        assert.equal(scene.kiss, false)
        assert.equal(scene.hug, false)
      }
      if (her === 'baby' || scene.asleep) assert.equal(scene.kiss, false)
      if (scene.kiss) assert.ok(scene.hug)
    }
})

test('apology waits for anger to clear and talk keeps the hand gesture', () => {
  const waiting = interaction({ her: 'angry', him: 'flowers' })
  assert.ok(waiting.flowers && !waiting.hug)
  assert.match(waiting.words.him, /wait/)
  assert.ok(interaction({ her: 'angry', him: 'talk' }).talk)
  const reunion = interaction({ her: 'hug', him: 'flowers' })
  assert.ok(reunion.flowers && reunion.hug && reunion.kiss)
})
