import type { VocabularyEntry } from '@/data/types'
export type Mode = 'cards' | 'write'
export type Direction = 'toMeaning' | 'fromMeaning'
export type Result = 'known' | 'repeat'
export type Results = Record<string, Result>

export function normalise(value: string) {
  return value
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replaceAll('ё', 'е')
    .replace(/[‘’]/g, "'")
    .replace(/[‐‑–]/g, '-')
    .replace(/[.!?]+$/u, '')
    .trimEnd()
    .replace(/\s+/gu, ' ')
}

export function meaningOf(word: VocabularyEntry, useRussian: boolean) {
  return (
    (useRussian ? word.translation_ru?.trim() : undefined) || word.definition
  )
}

export function wordKey(
  word: VocabularyEntry,
  mode: Mode,
  direction: Direction,
  useRussian: boolean
) {
  // Keep existing Russian practice results under their original direction keys.
  const directionKey = useRussian
    ? direction === 'fromMeaning'
      ? 'fromRussian'
      : 'toRussian'
    : direction
  return JSON.stringify([
    mode,
    directionKey,
    normalise(word.word),
    word.pos,
    normalise(meaningOf(word, useRussian)),
  ])
}

export function readResults(storageKey: string): Results {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '{}')
    if (typeof data !== 'object' || data === null || Array.isArray(data))
      return {}
    return Object.fromEntries(
      Object.entries(data).filter(
        ([, result]) => result === 'known' || result === 'repeat'
      )
    )
  } catch {
    return {}
  }
}

export function practiceKey(scope: string) {
  return 'freelingo:vocabulary-practice:v1:' + scope
}

// A completed round in either direction is sufficient. Never add scores from different rounds.
export function topicProgress(words: VocabularyEntry[], results: Results) {
  const russian = words.every((w) => Boolean(w.translation_ru?.trim()))
  let best: {
    mode: Mode
    direction: Direction
    known: number
    attempted: number
  } = {
    mode: 'cards',
    direction: 'fromMeaning',
    known: 0,
    attempted: 0,
  }
  for (const mode of ['cards', 'write'] as const) {
    for (const direction of ['fromMeaning', 'toMeaning'] as const) {
      let known = 0,
        attempted = 0
      for (const word of words) {
        const result = results[wordKey(word, mode, direction, russian)]
        if (result) attempted++
        if (result === 'known') known++
      }
      if (
        known > best.known ||
        (known === best.known && attempted > best.attempted)
      )
        best = { mode, direction, known, attempted }
    }
  }
  return { ...best, done: words.length > 0 && best.known === words.length }
}
