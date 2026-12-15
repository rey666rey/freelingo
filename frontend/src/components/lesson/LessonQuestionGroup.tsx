'use client'

import { useRef, useState, type ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import { TargetLanguageText } from '@/components/TargetLanguageText'
import { LessonIllustration } from './LessonIllustration'
import { ExerciseAnswerReview } from './ExerciseAnswerReview'
import type { GrammarRule } from './AuthoredGrammar'
import { LessonOptionAudio } from './LessonOptionAudio'
import { LessonVideoPlayer } from './LessonVideoPlayer'
import { WordCompletion } from './WordCompletion'
import { useCourseMedia } from './useCourseMedia'
import { cn } from '@/lib/utils'
import { getLessonIllustration, type LessonActivity } from './lesson-activities'

interface GroupQuestion {
  id: number
  exercise_type: string
  question: string
  options: string[] | null
  correct_answer: string
  explanation: string | null
  native_explanation: string | null
  native_hint: string | null
  user_answer: string | null
  score: number | null
  feedback: string | null
  review_rule?: GrammarRule | null
}

interface Props {
  xpValues?: Record<number,number>
  activity?: LessonActivity
  questions: GroupQuestion[]
  categories: string[]
  language: string
  optionAudio?: Record<string, unknown>
  exerciseImages?: Record<string, unknown>
  authored?: boolean
  review: boolean
  nativeLanguageName: string
  loadingExplanationId: number | null
  explanationErrorId: number | null
  openHintIds: Set<number>
  loadingHintId: number | null
  hintErrorId: number | null
  onHint: (id: number) => void
  onExplain: (id: number) => void
  onSubmit: (id: number, answer: string) => Promise<void>
  ruleStart?: number
  onRule?: (index: number, open: boolean) => void
  retryId?: number | null
  onRetry?: (id: number | null) => void
  onBusy?: (busy: boolean) => void
  player?: ReactNode
}

const primaryButton =
  'bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-hover-foreground active:bg-primary-hover active:text-primary-hover-foreground rounded-lg px-5 py-2.5 font-sans text-sm font-medium transition-colors disabled:opacity-50'

export function LessonQuestionGroup({
  xpValues,
  ruleStart,
  onRule,
  retryId,
  onRetry,
  onBusy,
  activity,
  questions,
  categories,
  language,
  optionAudio,
  exerciseImages,
  authored = false,
  review,
  nativeLanguageName,
  loadingExplanationId,
  explanationErrorId,
  openHintIds,
  loadingHintId,
  hintErrorId,
  onHint,
  onExplain,
  onSubmit,
  player,
}: Props) {
  const tListening = useTranslations('listening')
  const tReading = useTranslations('reading')
  const reading = activity?.kind === 'reading' ? activity : undefined
  const recording =
    activity?.kind === 'audio' || activity?.kind === 'video' ? activity : undefined
  const media = useCourseMedia(recording?.kind === 'audio' ? recording.src : undefined)
  const tLesson = useTranslations('lesson')
  const tCommon = useTranslations('common')
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(false)
  const [mediaError, setMediaError] = useState(false)
  const submittingRef = useRef(false)
  const pending = questions.filter((question) => question.score == null)
  const showResults = review || !pending.length
  const illustrations = questions.map((question) =>
    getLessonIllustration(exerciseImages?.[question.id])
  )
  const spellingGrid = questions.every(
    (question, index) => question.exercise_type === 'word_completion' && illustrations[index]
  )

  const hints = new Map<string, number[]>()
  function hintKey(question: GroupQuestion) {
    return (question.explanation || question.native_explanation || '').trim().replace(/\s+/g, ' ')
  }
  if (authored && showResults) {
    questions.forEach((question, index) => {
      if (question.score == null || question.score >= 1) return
      if (question.user_answer != null && question.review_rule) return
      const key = hintKey(question)
      if (key) hints.set(key, [...(hints.get(key) ?? []), index + 1])
    })
  }

  function renderExplanation(question: GroupQuestion) {
    return (
      <>
        {question.explanation && (
          <TargetLanguageText as="p" languageCode={language} className="text-fl-muted-1">
            {question.explanation}
          </TargetLanguageText>
        )}
        {question.native_explanation && (
          <p className="text-fl-muted-1">{question.native_explanation}</p>
        )}
        {!question.native_explanation &&
          question.explanation && nativeLanguageName && (
            <button
              type="button"
              className="text-fl-muted-1 hover:text-fl-fg underline disabled:opacity-50"
              disabled={loadingExplanationId !== null}
              onClick={() => onExplain(question.id)}
            >
              {loadingExplanationId === question.id
                ? tCommon('checking')
                : explanationErrorId === question.id
                  ? tCommon('retry')
                  : `${tLesson('showNativeExplanation')} ${nativeLanguageName}`}
            </button>
          )}
      </>
    )
  }

  async function submit() {
    if (
      review ||
      submittingRef.current ||
      pending.some(({ id }) => !answers[id]?.trim())
    ) {
      return
    }
    submittingRef.current = true
    onBusy?.(true)
    setSubmitting(true)
    setSubmitError(false)
    try {
      for (const question of pending) {
        await onSubmit(question.id, answers[question.id].trim())
      }
    } catch {
      setSubmitError(true)
    } finally {
      submittingRef.current = false
      onBusy?.(false)
      setSubmitting(false)
    }
  }

  function selectAnswer(id: number, answer: string) {
    setAnswers((prev) => ({ ...prev, [id]: answer }))
  }

  return (
    <section className={activity&&!spellingGrid?'task splitTask':'task'}>
      {ruleStart != null && !activity && !player ? (
        <h2 className="ruleQuestions">Вопросы {ruleStart + 1}–{ruleStart + questions.length}</h2>
      ) : (
      <div className="material space-y-4">
      <header className="space-y-1">
        {categories.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {categories.map((category) => (
              <span
                key={category}
                className="text-fl-hint text-fl-muted-2 border-fl-border rounded-md border px-2 py-1 font-sans"
              >
                {category}
              </span>
            ))}
          </div>
        ) : reading && (
          <p className="text-fl-caption text-fl-muted-2 font-sans">
            {tReading('title')}
          </p>
        )}
        <h2 lang={activity ? language : undefined} className="text-fl-fg font-sans text-base font-medium">
          {activity?.label ?? tListening('questionsLabel')}
        </h2>
      </header>
      {activity?.illustration && !spellingGrid && (
        <LessonIllustration illustration={activity.illustration} language={language} />
      )}
      {reading && (
        <div className="border-fl-border bg-fl-bg space-y-3 rounded-lg border p-4 sm:p-5">
          {reading.paragraphs.map((paragraph, index) => (
            <TargetLanguageText
              as="p"
              key={index}
              languageCode={language}
              className="text-fl-fg word-selectable max-w-[70ch] cursor-text leading-relaxed select-text"
            >
              {paragraph}
            </TargetLanguageText>
          ))}
        </div>
      )}
      {player}
      {recording?.kind === 'audio' && media.url && (
        <audio
          aria-label={recording.label}
          className="block w-full"
          controls
          preload="metadata"
          src={media.url}
          onError={() => setMediaError(true)}
        />
      )}
      {recording?.kind === 'video' && (
        <LessonVideoPlayer key={recording.src} recording={recording} />
      )}
      {(media.error || mediaError) && (
        <p role="alert" className="text-fl-error text-sm">
          {tListening('audioError')}
        </p>
      )}

      </div>
      )}
      <div className="questions space-y-5">
      <ol className={spellingGrid ? 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3' : 'space-y-5'}>
        {questions.map((question, index) => {
          const evaluated = showResults && question.score != null
          const correct = (question.score ?? 0) >= 0.5
          const canDiscuss = evaluated && (question.score ?? 0) < 1 && question.user_answer != null
          const related = hints.get(hintKey(question))
          const showExplanation = authored
            ? related?.length === 1 && related[0] === index + 1
            : !(canDiscuss && question.review_rule)
          const selected = question.user_answer ?? answers[question.id] ?? ''
          const disabled = review || submitting || question.score != null
          const promptId = `lesson-question-${question.id}`
          const illustration = illustrations[index]
          const wordCompletion = question.exercise_type === 'word_completion'
          const prompt = recording
            ? question.question.replace(
                /^\[(?:(?:SB|WB) \d{2}\.\d{2}|Video \d+[a-z]|Pronunciation)\]\s*/,
                ''
              )
            : question.question
          return (
            <li
              key={question.id + (retryId === question.id ? '-retry' : '')}
              className={cn(
                'border-fl-border space-y-3',
                spellingGrid ? 'bg-fl-bg min-w-0 rounded-lg border p-3' : 'border-t pt-4'
              )}
            >
              {illustration && <LessonIllustration illustration={illustration} language={language} />}
              {wordCompletion ? (
                <div className="flex items-baseline gap-2">
                  <span className="text-fl-muted-1 text-sm">{index + 1}.</span>
                  <WordCompletion
                    pattern={prompt}
                    savedAnswer={question.user_answer}
                    language={language}
                    disabled={disabled}
                    onChange={(answer) => selectAnswer(question.id, answer)}
                  />
                  {evaluated && (
                    <LessonOptionAudio
                      option={question.correct_answer}
                      clips={optionAudio?.[question.id]}
                    />
                  )}
                </div>
              ) : (
                <TargetLanguageText
                  as="p"
                  id={promptId}
                  languageCode={language}
                  className="text-fl-fg word-selectable cursor-text select-text"
                >
                  {index + 1}. {prompt}
                </TargetLanguageText>
              )}
              {!authored && nativeLanguageName &&
                (openHintIds.has(question.id) && question.native_hint ? (
                  <p className="text-fl-muted-1 text-sm">{question.native_hint}</p>
                ) : (
                  !disabled && (
                    <button
                      type="button"
                      className="text-fl-muted-1 hover:text-fl-fg text-sm underline disabled:opacity-50"
                      disabled={loadingHintId !== null}
                      onClick={() => onHint(question.id)}
                    >
                      {loadingHintId === question.id
                        ? tCommon('checking')
                        : hintErrorId === question.id
                          ? tCommon('retry')
                          : `${tLesson('showNativeHint')} ${nativeLanguageName}`}
                    </button>
                  )
                ))}
              {question.exercise_type === 'multiple_choice' ? (
                <div role="group" aria-labelledby={promptId} className="space-y-2">
                  {question.options?.map((option) => (
                    <div key={option} className="flex gap-2">
                      <button
                        type="button"
                        aria-pressed={selected === option}
                        aria-disabled={disabled}
                        tabIndex={disabled ? -1 : undefined}
                        className={cn(
                          'border-fl-border text-fl-fg block w-full rounded-lg border px-4 py-2.5 text-left text-sm transition-colors',
                          !disabled && 'hover:bg-fl-bg',
                          selected === option && 'border-fl-accent bg-fl-bg',
                          evaluated && option === question.correct_answer && 'border-fl-success text-fl-success',
                          evaluated && !correct && selected === option && 'border-fl-error text-fl-error'
                        )}
                        onClick={() => {
                          if (!disabled) {
                            selectAnswer(question.id, option)
                            onRule?.(index, false)
                          }
                        }}
                      >
                        <TargetLanguageText languageCode={language}>{option}</TargetLanguageText>
                      </button>
                      <LessonOptionAudio option={option} clips={optionAudio?.[question.id]} />
                    </div>
                  ))}
                </div>
              ) : !wordCompletion && (
                <input
                  aria-labelledby={promptId}
                  lang={language}
                  className="border-fl-border bg-fl-bg text-fl-fg w-full rounded-lg border px-4 py-2.5"
                  value={selected}
                  disabled={disabled}
                  spellCheck={question.exercise_type === 'anagram' ? false : undefined}
                  autoComplete={question.exercise_type === 'anagram' ? 'off' : undefined}
                  placeholder={tLesson('yourAnswer')}
                  onChange={(event) => selectAnswer(question.id, event.target.value)}
                />
              )}
              {retryId === question.id && (
                <div className="flex flex-wrap gap-3">
                  <button type="button" className={primaryButton} onClick={submit}
                    disabled={submitting || !answers[question.id]?.trim()}>
                    {submitting ? tCommon('checking') : tLesson('submitAnswer')}
                  </button>
                  <button type="button" disabled={submitting} className="lessonRetry"
                    onClick={() => { setSubmitError(false); onRetry?.(null) }}>
                    Отменить повтор
                  </button>
                </div>
              )}
              {evaluated && (
                <div className="space-y-2 text-sm">
                  {(!canDiscuss || question.exercise_type === 'fill_blank') && (
                    <p className={correct ? 'text-fl-success' : 'text-fl-error'}>
                      {question.feedback || tLesson(correct ? 'correct' : 'incorrect')}
                    </p>
                  )}
                  {!review && xpValues?.[question.id] && (
                    <p className="earnedXp">
                      {tLesson('xpEarned', { xp: xpValues[question.id] })}
                    </p>
                  )}
                  {canDiscuss && (
                    <ExerciseAnswerReview
                      exerciseId={question.id}
                      language={language}
                      answer={selected}
                      expected={question.correct_answer}
                      rule={question.review_rule}
                    />
                  )}
                  {showExplanation && renderExplanation(question)}
                  {canDiscuss && onRule && (
                    <button type="button" className="lessonRetry mr-2" onClick={() => onRule(index, true)}>
                      Посмотреть правило
                    </button>
                  )}
                  {onRetry && (
                    <button className="lessonRetry" type="button" onClick={() => {
                      selectAnswer(question.id, '')
                      onRetry(question.id)
                    }}>Решить заново</button>
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ol>
      {Array.from(hints, ([key, numbers]) => {
        if (numbers.length < 2) return null
        const source = numbers.map(number => questions[number - 1])
          .find(question => question.native_explanation) ?? questions[numbers[0] - 1]
        return (
          <aside key={key} className="border-fl-border space-y-2 rounded-lg border p-4">
            <p className="font-semibold">Подсказка к вопросам {numbers.join(', ')}</p>
            {renderExplanation(source)}
          </aside>
        )
      })}

      {submitError && (
        <p role="alert" className="text-fl-error text-sm">
          {authored ? 'Не удалось проверить ответ. Попробуй ещё раз — ответы остались в форме.'
            : reading ? tReading('errorSubmit') : tListening('errorSubmit')}
        </p>
      )}
      {!showResults && retryId == null && (
        <button
          type="button"
          onClick={submit}
          disabled={submitting || pending.some(({ id }) => !answers[id]?.trim())}
          className={primaryButton}
        >
          {submitting
            ? tCommon('checking')
            : activity?.kind === 'image'
              ? tLesson('submitAnswer')
              : reading
                ? tReading('submit')
                : tListening('submit')}
        </button>
      )}
      </div>
    </section>
  )
}
