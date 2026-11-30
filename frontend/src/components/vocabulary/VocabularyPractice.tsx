'use client'

import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { TargetLanguageText } from '@/components/TargetLanguageText'
import { AudioPlayer } from '@/components/ui/AudioPlayer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { VocabularyEntry } from '@/data/types'
import { VocabularyFlashcard } from './VocabularyFlashcard'

type Mode = 'cards' | 'write'
type Direction = 'toMeaning' | 'fromMeaning'
type Result = 'known' | 'repeat'
type Results = Record<string, Result>

interface Props {
  topic: string
  words: VocabularyEntry[]
  language: string
  storageKey: string
  onClose: () => void
}

function normalise(value: string) {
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

function meaningOf(word: VocabularyEntry, useRussian: boolean) {
  return (useRussian ? word.translation_ru?.trim() : undefined) || word.definition
}

function wordKey(word: VocabularyEntry, mode: Mode, direction: Direction, useRussian: boolean) {
  // Keep existing Russian practice results under their original direction keys.
  const directionKey = useRussian
    ? direction === 'fromMeaning' ? 'fromRussian' : 'toRussian'
    : direction
  return JSON.stringify([
    mode,
    directionKey,
    normalise(word.word),
    word.pos,
    normalise(meaningOf(word, useRussian)),
  ])
}

function readResults(storageKey: string): Results {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '{}')
    if (typeof data !== 'object' || data === null || Array.isArray(data)) return {}
    return Object.fromEntries(
      Object.entries(data).filter(([, result]) => result === 'known' || result === 'repeat')
    )
  } catch {
    return {}
  }
}

function acceptableAnswers(
  word: VocabularyEntry,
  words: VocabularyEntry[],
  direction: Direction,
  useRussian: boolean
) {
  const meaning = meaningOf(word, useRussian)
  if (direction === 'fromMeaning') {
    const cue = normalise(meaning)
    return words
      .filter((candidate) => normalise(meaningOf(candidate, useRussian)) === cue)
      .map((candidate) => normalise(candidate.word))
  }

  const withoutNotes = meaning.replace(/\s*\([^)]*\)/gu, '')
  // Match the primary gloss and alternate glosses. Leave comma-led explanations attached
  // to the full translation so an explanation alone cannot count as a correct answer.
  const variants = withoutNotes.split(/[,;]/u)
  return [
    meaning,
    withoutNotes,
    variants[0],
    ...variants.slice(1).filter((variant) =>
      !/^\s*(?:обычно|особенно|чем|знак(?:\s|$))/u.test(variant)
    ),
  ].map(normalise)
}

export function VocabularyPractice({
  topic,
  words,
  language,
  storageKey,
  onClose,
}: Props) {
  const t = useTranslations('vocabulary.practice')
  const tCommon = useTranslations('common')
  const inputId = useId()
  const useRussian = words.every((word) => Boolean(word.translation_ru?.trim()))
  const meaningLanguage = useRussian ? 'ru' : language
  const [mode, setMode] = useState<Mode>('cards')
  const [direction, setDirection] = useState<Direction>('fromMeaning')
  const [results, setResults] = useState(() => readResults(storageKey))
  const [storageFailed, setStorageFailed] = useState(false)
  const [queue, setQueue] = useState<VocabularyEntry[] | null>(null)
  const [position, setPosition] = useState(0)
  const [graded, setGraded] = useState<Partial<Record<number, Result>>>({})
  const [round, setRound] = useState(1)
  const [revealed, setRevealed] = useState(false)
  const [dropping, setDropping] = useState(false)
  const [answer, setAnswer] = useState('')
  const [feedback, setFeedback] = useState<Result | null>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const actionRef = useRef<HTMLButtonElement>(null)
  const flashcardRef = useRef<HTMLButtonElement>(null)
  const word = queue?.[position]
  const queueLength = queue?.length ?? 0
  const repeatWords = words.filter(
    (item) => results[wordKey(item, mode, direction, useRussian)] === 'repeat'
  )
  const knownCount = words.filter(
    (item) => results[wordKey(item, mode, direction, useRussian)] === 'known'
  ).length

  useEffect(() => {
    if (queue === null) return
    if (!queue.length) headingRef.current?.focus()
    else if (mode === 'cards' && !dropping) flashcardRef.current?.focus()
  }, [dropping, mode, queue])

  useEffect(() => {
    if (queue?.length && mode === 'write') {
      if (feedback === null) inputRef.current?.focus()
      else actionRef.current?.focus()
    }
  }, [queue, position, mode, feedback])

  const browse = useCallback((next: number) => {
    setPosition(next)
    setRevealed(false)
  }, [])

  const flipCard = useCallback(() => {
    if (!dropping) setRevealed((current) => !current)
  }, [dropping])

  useEffect(() => {
    if (mode !== 'cards' || !queueLength || dropping) return
    function handleArrow(event: KeyboardEvent) {
      if (
        event.defaultPrevented || event.altKey || event.metaKey ||
        event.ctrlKey || event.shiftKey
      ) return
      if (event.key === ' ' && event.target === document.body) {
        event.preventDefault()
        if (!event.repeat) flipCard()
        return
      }
      const step = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0
      if (!step) return
      event.preventDefault()
      const next = position + step
      if (next < 0 || next >= queueLength) return
      browse(next)
    }
    window.addEventListener('keydown', handleArrow)
    return () => window.removeEventListener('keydown', handleArrow)
  }, [browse, dropping, flipCard, mode, position, queueLength])

  function start(items: VocabularyEntry[]) {
    setQueue(items)
    setPosition(0)
    setRound(1)
    setGraded({})
    resetQuestion()
  }

  function resetQuestion() {
    setRevealed(false)
    setDropping(false)
    setAnswer('')
    setFeedback(null)
  }

  function remember(item: VocabularyEntry, result: Result) {
    const key = wordKey(item, mode, direction, useRussian)
    const saved = { ...readResults(storageKey), [key]: result }
    setResults((current) => ({ ...current, ...saved }))
    try {
      localStorage.setItem(storageKey, JSON.stringify(saved))
    } catch {
      setStorageFailed(true)
    }
  }

  function advance(result: Result) {
    if (!word || !queue) return
    const nextGraded = { ...graded, [position]: result }
    resetQuestion()

    const after = queue.findIndex((_, index) => index > position && !nextGraded[index])
    const next = after >= 0 ? after : queue.findIndex((_, index) => !nextGraded[index])
    if (next >= 0) {
      setGraded(nextGraded)
      setPosition(next)
      return
    }

    setQueue(queue.filter((_, index) => nextGraded[index] === 'repeat'))
    setGraded({})
    setPosition(0)
    setRound(round + 1)
  }

  function gradeCard(result: Result) {
    if (!word || dropping) return
    remember(word, result)
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (result === 'known' && !reducedMotion) {
      setDropping(true)
    } else {
      advance(result)
    }
  }

  function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!word || !answer.trim() || feedback !== null) return
    const result = acceptableAnswers(word, words, direction, useRussian).includes(normalise(answer))
      ? 'known'
      : 'repeat'
    remember(word, result)
    setFeedback(result)
  }

  const meaningPrompt = direction === 'fromMeaning'

  return (
    <div className={word && mode === 'cards'
      ? 'mx-auto max-w-6xl space-y-4 px-3 py-5 sm:px-6'
      : 'mx-auto max-w-4xl space-y-4 p-6'}
    >
      <Button variant="ghost" onClick={onClose}>
        ← {t('backToSet')}
      </Button>
      <section
        aria-labelledby={`${inputId}-heading`}
        className={word && mode === 'cards'
          ? 'space-y-5 sm:space-y-6'
          : 'border-fl-border bg-fl-surface space-y-6 rounded-xl border p-5 sm:p-6'}
      >
        <h1
          ref={headingRef}
          id={`${inputId}-heading`}
          tabIndex={-1}
          className="text-fl-fg text-xl font-semibold"
        >
          {t('title')} · {topic}
        </h1>
        {queue === null ? (
          <>
            <fieldset className="space-y-2">
              <legend className="text-fl-muted-2 text-sm">{t('mode')}</legend>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant={mode === 'cards' ? 'default' : 'outline'}
                  aria-pressed={mode === 'cards'}
                  onClick={() => setMode('cards')}
                >
                  {t('cards')}
                </Button>
                <Button
                  variant={mode === 'write' ? 'default' : 'outline'}
                  aria-pressed={mode === 'write'}
                  onClick={() => {
                    setMode('write')
                    if (!useRussian) setDirection('fromMeaning')
                  }}
                >
                  {t('write')}
                </Button>
              </div>
            </fieldset>
            <fieldset className="space-y-2">
              <legend className="text-fl-muted-2 text-sm">{t('direction')}</legend>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant={meaningPrompt ? 'default' : 'outline'}
                  aria-pressed={meaningPrompt}
                  onClick={() => setDirection('fromMeaning')}
                >
                  {t(useRussian ? 'fromRussian' : 'fromDefinition')}
                </Button>
                {(useRussian || mode === 'cards') && (
                  <Button
                    variant={meaningPrompt ? 'outline' : 'default'}
                    aria-pressed={!meaningPrompt}
                    onClick={() => setDirection('toMeaning')}
                  >
                    {t(useRussian ? 'toRussian' : 'toDefinition')}
                  </Button>
                )}
              </div>
            </fieldset>
            <p className="text-fl-muted-2 text-sm">{t('progress', { known: knownCount, total: words.length })}</p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => start(words)}>{t('start')}</Button>
              {repeatWords.length > 0 && (
                <Button variant="outline" onClick={() => start(repeatWords)}>
                  {t('practiceMissed', { count: repeatWords.length })}
                </Button>
              )}
            </div>
          </>
        ) : word ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p id={`${inputId}-position`} aria-live="polite" className="text-fl-muted-2 text-sm tabular-nums">
                {round > 1 && `${t('repeatRound')} · `}
                {position + 1} / {queue.length}
              </p>
              <Button variant="ghost" onClick={() => setQueue(null)}>{t('end')}</Button>
            </div>
            {mode === 'cards' ? (
              <>
                <div
                  role="progressbar"
                  aria-labelledby={`${inputId}-position`}
                  aria-valuenow={position + 1}
                  aria-valuemax={queueLength}
                  aria-valuemin={1}
                  className="bg-fl-border h-1 overflow-hidden rounded-full"
                >
                  <div
                    className="bg-fl-fg h-full rounded-full transition-[width] motion-reduce:transition-none"
                    style={{ width: `${((position + 1) / queueLength) * 100}%` }}
                  />
                </div>
                <div className="grid grid-cols-[2.25rem_minmax(0,1fr)_2.25rem] items-center gap-1.5 sm:grid-cols-[3rem_minmax(0,1fr)_3rem] sm:gap-4">
                  <Button
                    variant="outline"
                    size="icon-lg"
                    className="size-9 rounded-full sm:size-12"
                    aria-label={t('previousCard')}
                    title={t('previousCard')}
                    aria-keyshortcuts="ArrowLeft"
                    disabled={dropping || position === 0}
                    onClick={() => browse(position - 1)}
                  >
                    <ChevronLeft className="size-5" aria-hidden="true" />
                  </Button>
                  <VocabularyFlashcard
                    key={`${round}-${position}`}
                    buttonRef={flashcardRef}
                    headword={word.word}
                    meaning={meaningOf(word, useRussian)}
                    language={language}
                    meaningLanguage={meaningLanguage}
                    audioUrl={word.audio_url}
                    meaningFirst={meaningPrompt}
                    flipped={revealed}
                    dropping={dropping}
                    onFlip={flipCard}
                    onDropComplete={() => advance('known')}
                  />
                  <Button
                    variant="outline"
                    size="icon-lg"
                    className="size-9 rounded-full sm:size-12"
                    aria-label={t('nextCard')}
                    title={t('nextCard')}
                    aria-keyshortcuts="ArrowRight"
                    disabled={dropping || position + 1 === queueLength}
                    onClick={() => browse(position + 1)}
                  >
                    <ChevronRight className="size-5" aria-hidden="true" />
                  </Button>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  <Button
                    variant="outline"
                    size="lg"
                    aria-pressed={graded[position] === 'repeat'}
                    disabled={dropping}
                    onClick={() => gradeCard('repeat')}
                  >
                    {t('repeat')}
                  </Button>
                  <Button
                    size="lg"
                    aria-pressed={graded[position] === 'known'}
                    disabled={dropping}
                    onClick={() => gradeCard('known')}
                  >
                    {t('known')}
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div className="border-fl-border bg-fl-bg flex min-h-36 flex-col items-center justify-center gap-3 rounded-lg border px-4 py-6 text-center">
                  <p className="text-fl-fg text-2xl leading-snug font-semibold" aria-live="polite">
                    <TargetLanguageText languageCode={meaningPrompt ? meaningLanguage : language}>
                      {meaningPrompt ? meaningOf(word, useRussian) : word.word}
                    </TargetLanguageText>
                  </p>
                  {feedback !== null && (
                    <p className="text-fl-fg text-lg" aria-live="polite">
                      <TargetLanguageText languageCode={meaningPrompt ? language : meaningLanguage}>
                        {meaningPrompt ? word.word : meaningOf(word, useRussian)}
                      </TargetLanguageText>
                    </p>
                  )}
                  {word.audio_url && (!meaningPrompt || feedback !== null) && (
                    <AudioPlayer
                      key={word.word}
                      text={word.word}
                      labelText={word.word}
                      audioUrl={word.audio_url}
                      fallbackToTts
                      className="min-h-9 min-w-9"
                    />
                  )}
                </div>
                {feedback === null ? (
                  <form key={`${round}-${position}`} onSubmit={check} className="space-y-2">
                    <label htmlFor={inputId} className="text-fl-fg text-sm">{t('answer')}</label>
                    <Input
                      ref={inputRef}
                      id={inputId}
                      value={answer}
                      onChange={(event) => setAnswer(event.target.value)}
                      autoComplete="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      lang={meaningPrompt ? language : meaningLanguage}
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button type="submit" disabled={!answer.trim()}>{t('check')}</Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          remember(word, 'repeat')
                          setFeedback('repeat')
                        }}
                      >
                        {t('reveal')}
                      </Button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-2">
                    <p role="status" className={feedback === 'known' ? 'text-fl-success' : 'text-fl-muted-1'}>
                      {t(feedback === 'known' ? 'correct' : 'needsRepeat')}
                    </p>
                    <Button ref={actionRef} onClick={() => advance(feedback)}>{tCommon('next')}</Button>
                  </div>
                )}
              </>
            )}
          </>
        ) : (
          <>
            <p role="status" className="text-fl-fg">{t('finished')}</p>
            <Button onClick={() => setQueue(null)}>{t('settings')}</Button>
          </>
        )}
        {storageFailed && <p role="status" className="text-fl-muted-2 text-sm">{t('storageError')}</p>}
      </section>
    </div>
  )
}
