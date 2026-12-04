'use client'

import { useRef, useState, type ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import { TargetLanguageText } from '@/components/TargetLanguageText'
import { LessonIllustration } from './LessonIllustration'
import { ExerciseAnswerReview } from './ExerciseAnswerReview'
import type { GrammarRule } from './AuthoredGrammar'
import { LessonOptionAudio } from './LessonOptionAudio'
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
  player?: ReactNode
}

const primaryButton =
  'bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-hover-foreground active:bg-primary-hover active:text-primary-hover-foreground rounded-lg px-5 py-2.5 font-sans text-sm font-medium transition-colors disabled:opacity-50'

export function LessonQuestionGroup({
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
  const media = useCourseMedia(recording?.src)
  const captions = useCourseMedia(recording?.kind === 'video' ? recording.captions?.src : undefined)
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

  async function submit() {
    if (
      review ||
      submittingRef.current ||
      pending.some(({ id }) => !answers[id]?.trim())
    ) {
      return
    }
    submittingRef.current = true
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
      setSubmitting(false)
    }
  }

  function selectAnswer(id: number, answer: string) {
    setAnswers((prev) => ({ ...prev, [id]: answer }))
  }

  return (
    <section className="border-fl-border bg-fl-surface space-y-5 rounded-xl border p-5 sm:p-6">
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
      {recording?.kind === 'video' && media.url && (
        <video
          aria-label={recording.label}
          className="bg-fl-bg block max-h-[55vh] w-full rounded-lg"
          controls
          playsInline
          preload="metadata"
          src={media.url}
          onError={() => setMediaError(true)}
        >
          {recording.captions && captions.url && (
            <track
              kind="captions"
              src={captions.url}
              srcLang={recording.captions.language}
              label={recording.captions.label}
            />
          )}
        </video>
      )}
      {(media.error || mediaError) && (
        <p role="alert" className="text-fl-error text-sm">
          {tListening('audioError')}
        </p>
      )}

      <ol className={spellingGrid ? 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3' : 'space-y-5'}>
        {questions.map((question, index) => {
          const evaluated = showResults && question.score != null
          const correct = (question.score ?? 0) >= 0.5
          const canDiscuss = evaluated && (question.score ?? 0) < 1 && question.user_answer != null
          const showLanguageHelp = !authored || !correct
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
              key={question.id}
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
                          if (!disabled) selectAnswer(question.id, option)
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
              {evaluated && (
                <div className="space-y-2 text-sm">
                  {(!canDiscuss || question.exercise_type === 'fill_blank') && (
                    <p className={correct ? 'text-fl-success' : 'text-fl-error'}>
                      {question.feedback || tLesson(correct ? 'correct' : 'incorrect')}
                    </p>
                  )}
                  {!review && (
                    <p className="text-fl-success text-xs font-medium">
                      {tLesson('xpEarned', { xp: correct ? 5 : 1 })}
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
                  {question.explanation && !(canDiscuss && question.review_rule) && (
                    <TargetLanguageText as="p" languageCode={language} className="text-fl-muted-1">
                      {question.explanation}
                    </TargetLanguageText>
                  )}
                  {showLanguageHelp && !(canDiscuss && question.review_rule) && question.native_explanation && (
                    <p className="text-fl-muted-1">{question.native_explanation}</p>
                  )}
                  {showLanguageHelp && !(canDiscuss && question.review_rule) && !question.native_explanation &&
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
                </div>
              )}
            </li>
          )
        })}
      </ol>

      {submitError && (
        <p role="alert" className="text-fl-error text-sm">
          {reading ? tReading('errorSubmit') : tListening('errorSubmit')}
        </p>
      )}
      {!showResults && (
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
    </section>
  )
}
