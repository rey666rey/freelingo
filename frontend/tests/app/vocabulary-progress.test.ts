import { expect, it } from 'vitest'
import {
  topicProgress,
  wordKey,
  readResults,
  practiceKey,
} from '@/linger/vocabularyProgress'
const words = ['cat', 'dog'].map((word) => ({
  word,
  definition: word,
  example: word,
  pos: 'noun' as const,
  translation_ru: word === 'cat' ? 'кот' : 'пёс',
}))
const key = practiceKey(JSON.stringify([1, 'en-GB', 7]))
it('reads existing results for the current plan only', () => {
  localStorage.setItem(
    'freelingo:vocabulary-practice:v1:[1,"en-GB",7]',
    JSON.stringify({ '["cards","fromRussian","cat","noun","кот"]': 'known' })
  )
  expect(topicProgress(words, readResults(key))).toMatchObject({
    known: 1,
    done: false,
  })
  expect(
    topicProgress(words, readResults(practiceKey('[1,"en-GB",8]'))).attempted
  ).toBe(0)
  localStorage.removeItem(key)
})
it('keeps mistakes in progress, counts a completed direction once', () => {
  const first = wordKey(words[0], 'write', 'toMeaning', true)
  const last = wordKey(words[1], 'write', 'toMeaning', true)
  const other = wordKey(words[1], 'cards', 'fromMeaning', true)
  expect(
    topicProgress(words, {
      [first]: 'known',
      [last]: 'repeat',
      [other]: 'known',
    })
  ).toMatchObject({
    done: false,
    known: 1,
    mode: 'write',
    direction: 'toMeaning',
  })
  expect(
    topicProgress(words, {
      [first]: 'known',
      [last]: 'known',
      [other]: 'known',
    })
  ).toMatchObject({ done: true, known: 2 })
  expect(topicProgress(words, { [first]: 'repeat' })).toMatchObject({
    attempted: 1,
    done: false,
    known: 0,
  })
  expect(topicProgress([], {}).done).toBe(false)
})
