export const choices = {
  her: ['hug', 'angry', 'sorry', 'sad', 'baby', 'happy', 'sleep', 'idle'],
  him: ['sad', 'focus', 'happy', 'talk', 'flowers', 'hug', 'sleep', 'idle'],
} as const
export type Person = keyof typeof choices
export type Mood = (typeof choices)[Person][number]
export type Pair = Record<Person, Mood>
export const feelings: Record<Mood, [string, string, string]> = {
  idle: ['💗', 'Just us', ''],
  hug: ['🤗', 'Need a hug', 'Hug me?'],
  angry: ['😠', 'Angry', 'I’m still mad.'],
  sorry: ['🥺', 'I’m sorry', 'I’m sorry. Will you talk to me?'],
  sad: ['😢', 'Sad', 'I’m feeling low.'],
  baby: ['🥹', 'Baby me', 'Baby me, please?'],
  happy: ['🥰', 'Happy', 'Love you!'],
  sleep: ['😴', 'Sleepy', 'So sleepy…'],
  focus: ['🎧', 'Serious', 'Let me focus a bit.'],
  talk: ['👉', 'Let’s talk', 'Can we talk?'],
  flowers: ['💐', 'Sorry hug', 'I’m sorry, love.'],
}

export function interaction({ her, him }: Pair) {
  const angry = her === 'angry'
  const baby = her === 'baby'
  const focus = him === 'focus'
  const flowers = him === 'flowers'
  const talk = him === 'talk'
  const happy = him === 'happy' || her === 'happy'
  const asleep = her === 'sleep' || him === 'sleep'
  const kiss = !angry && !baby && !focus && !talk && !asleep && (flowers || him === 'happy')
  const hug =
    !angry && !focus && !talk && (flowers || happy || her === 'hug' || him === 'hug' || baby)
  const words = { her: feelings[her][2], him: feelings[him][2] }
  if (angry && flowers) words.him = 'I’m sorry. I’ll wait.'
  if (angry && (him === 'happy' || him === 'hug')) words.him = 'I’m here when you’re ready.'
  if (angry && talk) words.him = 'Psst… can we talk?'
  if (her === 'sorry' && him === 'idle') words.him = 'I’m listening.'
  if (her === 'hug' && him === 'idle') words.him = 'Come here.'
  if (baby && him === 'idle') words.him = 'Aww, come here!'
  return { angry, baby, focus, flowers, talk, happy, asleep, kiss, hug, words }
}
