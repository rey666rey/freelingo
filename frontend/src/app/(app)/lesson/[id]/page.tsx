'use client'

import {RewardCard} from '@/linger/Growth'
import type {Rewards} from '@/linger/rank'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { useLocale, useTranslations } from 'next-intl'
import { Check, Diff, X } from 'lucide-react'
import { apiFetch } from '@/lib/api'
import { useProgressStore } from '@/store/progress'
import { useLanguageStore } from '@/store/language'
import { useAuthStore, isSubscribed, isFreemiumTrialActive } from '@/store/auth'
import { AudioPlayer } from '@/components/ui/AudioPlayer'
import { DialogueAudioPlayer } from '@/components/ui/dialogue-audio-player'
import { VoiceRecorder } from '@/components/ui/VoiceRecorder'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { LessonSelectionTranslation } from '@/components/lesson/LessonSelectionTranslation'
import { PageLoading } from '@/components/ui/page-loading'
import { FreemiumQuotaBanner } from '@/components/billing/FreemiumQuotaBanner'
import { PaywallBanner } from '@/components/billing/PaywallBanner'
import { useFreemiumStore } from '@/store/freemium'
import { useConfigStore } from '@/store/config'
import { TargetLanguageText } from '@/components/TargetLanguageText'
import { LessonQuestionGroup } from '@/components/lesson/LessonQuestionGroup'
import { ExerciseAnswerReview } from '@/components/lesson/ExerciseAnswerReview'
import { WordCompletion } from '@/components/lesson/WordCompletion'
import {
  AuthoredGrammar,
  getAuthoredGrammar,
  type RulePanel,
  type GrammarRule,
} from '@/components/lesson/AuthoredGrammar'
import { LessonOptionAudio } from '@/components/lesson/LessonOptionAudio'
import { LessonIllustration } from '@/components/lesson/LessonIllustration'
import {
  isWordBankAnswerComplete,
  WordBankExercise,
} from '@/components/lesson/WordBankExercise'
import {
  getLessonActivities,
  getLessonIllustration,
  type LessonActivity,
} from '@/components/lesson/lesson-activities'
import {
  ReviewPrompt,
  getReviewPromptDismissal,
} from '@/components/reviews/ReviewPrompt'
import { shouldShowUnitReviewPrompt } from '@/lib/review-prompt-triggers'
import { cn } from '@/lib/utils'
import {
  annotateAnswer,
  type FreeWriteCorrection,
} from '@/lib/free-write-corrections'
import { getDialogueTurns, getLessonTextBlocks } from '@/lib/dialogue'
import {
  formatLanguageName,
  getTargetLanguageTextClass,
} from '@/lib/target-languages'

type ExerciseCategory = 'grammar' | 'vocabulary' | 'reading' | 'listening' | 'writing'

interface ExerciseItem {
  id: number
  exercise_type: string
  category?: ExerciseCategory | null
  question: string
  options: string[] | null
  correct_answer: string
  explanation: string | null
  native_explanation: string | null
  user_answer: string | null
  score: number | null
  feedback: string | null
  corrections: FreeWriteCorrection[] | null
  native_hint: string | null
  review_rule?: GrammarRule | null
}

interface LessonData {
  id: number
  study_plan_id: number
  title: string
  lesson_type: string
  cefr_level: string
  content: Record<string, unknown>
  is_completed: boolean
}

interface TodayPlan {
  plan_id: number
  progress_day: number
  total_days: number
  lessons: {
    id: number | null
    unit_id: string | null
    is_completed: boolean
  }[]
}

interface LessonVocabularyItem {
  word?: string
  definition?: string
  translation?: string | null
  example?: string
  example_translation?: string | null
  note?: string | null
  reading?: string | null
}

interface RemediationResult {
  is_correct: boolean
  feedback: string
  suggested_answer: string | null
  correction_index: number
  previous_score: number
  new_score: number
  score_recovery: number
  xp_earned: number
}

function getLessonUnitId(lesson: LessonData | null): string | null {
  const unitId = lesson?.content?.unit_id
  return typeof unitId === 'string' && unitId ? unitId : null
}

function getActivityBlocks(
  lesson: LessonData | null,
  exercises: ExerciseItem[],
  start: number
) {
  const activities = getLessonActivities(lesson?.content ?? {})
  const blocks: { activity?: LessonActivity; questions: ExerciseItem[] }[] = []
  let next = start
  for (const exercise of exercises.slice(start)) {
    const activity = activities.get(exercise.id)
    const multipleChoice =
      exercise.exercise_type === 'multiple_choice' &&
      (exercise.options?.length ?? 0) >= 2 &&
      (activity || exercise.options?.includes(exercise.correct_answer))
    if (
      (!multipleChoice &&
        exercise.exercise_type !== 'anagram' &&
        exercise.exercise_type !== 'word_completion' &&
        !(
          exercise.exercise_type === 'fill_blank' &&
          exercise.question.includes('___')
        )) ||
      (!activity && !multipleChoice && lesson?.lesson_type !== 'listening')
    ) {
      break
    }
    const last = blocks.at(-1)
    if (last && (last.activity !== activity || (!activity && last.questions.length >= 4))) break
    if (last && last.activity === activity) {
      last.questions.push(exercise)
    } else {
      blocks.push({ activity, questions: [exercise] })
    }
    next += 1
  }
  return { blocks, next }
}

export default function LessonPage() {
  const { id } = useParams<{ id: string }>()
  return <LessonSession key={id} id={id} />
}

function LessonSession({ id }: { id: string }) {
  const t = useTranslations('lesson')
  const tCommon = useTranslations('common')
  const tPlan = useTranslations('plan')
  const tError = useTranslations('error')
  const tLang = useTranslations('languages')
  const locale = useLocale()
  const router = useRouter()
  const completeLesson = useProgressStore((s) => s.completeLesson)
  const activeLanguage = useLanguageStore((s) => s.activeLanguage)
  const user = useAuthStore((s) => s.user)
  const stripeEnabled = useConfigStore((s) => s.stripeEnabled)
  const fetchFreemium = useFreemiumStore((s) => s.fetchStatus)
  const freemiumStatus = useFreemiumStore((s) => s.status)
  const freemiumExhausted =
    stripeEnabled &&
    !isSubscribed(user, stripeEnabled) &&
    !isFreemiumTrialActive(user, stripeEnabled) &&
    freemiumStatus &&
    freemiumStatus.lessons_remaining <= 0
  const nativeLanguageName = user?.native_language
    ? formatLanguageName(tLang(user.native_language), locale)
    : ''
  const langAtLoad = useRef(activeLanguage?.code ?? null)
  const rulePanel = useRef<RulePanel>(null)
  const lessonTextRef = useRef<HTMLDivElement>(null)

  const [lesson, setLesson] = useState<LessonData | null>(null)
  const [exercises, setExercises] = useState<ExerciseItem[]>([])
  const [currentExercise, setCurrentExercise] = useState(0)
  const [answer, setAnswer] = useState('')
  const [evaluating, setEvaluating] = useState(false)
  const rewards = lesson?.content?.rewards as Rewards | undefined
  const [receipt, setReceipt] = useState<Rewards>()
  const [completed, setCompleted] = useState(false)
  const [dayComplete, setDayComplete] = useState(false)
  const [reviewPromptOpen, setReviewPromptOpen] = useState(false)
  const [progressDayAtStart, setProgressDayAtStart] = useState(-1)
  const [todayPlan, setTodayPlan] = useState<TodayPlan | null>(null)
  const [remediationCorrectionIndex, setRemediationCorrectionIndex] = useState<
    number | null
  >(null)
  const [remediationAnswer, setRemediationAnswer] = useState('')
  const [remediationResult, setRemediationResult] =
    useState<RemediationResult | null>(null)
  const [remediationLoading, setRemediationLoading] = useState(false)
  const [remediationError, setRemediationError] = useState(false)

  useEffect(() => {
    if (stripeEnabled && !isSubscribed(user, stripeEnabled)) {
      fetchFreemium()
    }
  }, [stripeEnabled, user, fetchFreemium])

  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [submitError, setSubmitError] = useState(false)
  const [regeneratingExercise, setRegeneratingExercise] = useState(false)
  const [regenerateError, setRegenerateError] = useState<string | null>(null)
  const [showExitConfirm, setShowExitConfirm] = useState(false)
  const [loadingNativeExplanation, setLoadingNativeExplanation] =
    useState(false)
  const [nativeExplanationError, setNativeExplanationError] = useState(false)
  const [nativeExplanationOpen, setNativeExplanationOpen] = useState(false)
  const [
    loadingExerciseNativeExplanationId,
    setLoadingExerciseNativeExplanationId,
  ] = useState<number | null>(null)
  const [
    exerciseNativeExplanationErrorId,
    setExerciseNativeExplanationErrorId,
  ] = useState<number | null>(null)
  const [openNativeHintIds, setOpenNativeHintIds] = useState<Set<number>>(
    () => new Set()
  )
  const [loadingExerciseNativeHintId, setLoadingExerciseNativeHintId] =
    useState<number | null>(null)
  const [exerciseNativeHintErrorId, setExerciseNativeHintErrorId] = useState<
    number | null
  >(null)
  const completingLessonRef = useRef(false)
  const [completingLesson, setCompletingLesson] = useState(false)
  const [retryId, setRetryId] = useState<number | null>(null)
  const [earnedIds, setEarnedIds] = useState<Set<number>>(new Set())
  const [groupBusy, setGroupBusy] = useState(false)
  const isReview = lesson?.is_completed ?? false
  const readOnly = isReview && retryId === null
  const isAuthoredLesson = lesson?.content.authored === true
  const nextLesson =
    lesson && todayPlan && todayPlan.plan_id === lesson.study_plan_id
      ? todayPlan.lessons?.find(
          (item) => item.id != null && item.id !== lesson.id && !item.is_completed
        )
      : undefined
  const nextLessonHref = nextLesson ? `/lesson/${nextLesson.id}` : null

  const loadLesson = useCallback(async () => {
    setLoading(true)
    try {
      const res = await apiFetch(`/api/lessons/${id}`)
      if (!res.ok) throw new Error('Unable to load the lesson')
      const data = await res.json()
      setLesson(data.lesson)
      setExercises(data.exercises)
      // Reopen the first unfinished activity with its original material and numbering.
      let cursor = 0
      if (!data.lesson.is_completed) {
        while (cursor < data.exercises.length) {
          const group = getActivityBlocks(data.lesson, data.exercises, cursor)
          const end = Math.max(cursor + 1, group.next)
          if (end === data.exercises.length ||
            data.exercises.slice(cursor, end).some((q: ExerciseItem) => q.score == null)) break
          cursor = end
        }
      }
      setCurrentExercise(cursor)
      setNativeExplanationOpen(
        data.lesson?.cefr_level === 'A1' || data.lesson?.cefr_level === 'A2'
      )
    } catch {
      setLoadError(true)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadLesson()
  }, [loadLesson])

  const generateNativeExplanation = async () => {
    setLoadingNativeExplanation(true)
    setNativeExplanationError(false)
    try {
      const res = await apiFetch(`/api/lessons/${id}/native-explanation`, {
        method: 'POST',
      })
      if (!res.ok) {
        setNativeExplanationError(true)
        return
      }
      const data = await res.json()
      if (data.native_explanation) {
        setLesson((prev) => {
          if (!prev) return prev
          return {
            ...prev,
            content: {
              ...prev.content,
              native_explanation: data.native_explanation,
            },
          }
        })
      }
    } catch {
      setNativeExplanationError(true)
    } finally {
      setLoadingNativeExplanation(false)
    }
  }

  const generateExerciseNativeExplanation = async (exerciseId: number) => {
    setLoadingExerciseNativeExplanationId(exerciseId)
    setExerciseNativeExplanationErrorId(null)
    try {
      const res = await apiFetch(
        `/api/lessons/exercises/${exerciseId}/native-explanation`,
        { method: 'POST' }
      )
      if (!res.ok) {
        setExerciseNativeExplanationErrorId(exerciseId)
        return
      }
      const data = await res.json()
      if (data.native_explanation) {
        setExercises((prev) =>
          prev.map((item) =>
            item.id === exerciseId
              ? { ...item, native_explanation: data.native_explanation }
              : item
          )
        )
      }
    } catch {
      setExerciseNativeExplanationErrorId(exerciseId)
    } finally {
      setLoadingExerciseNativeExplanationId(null)
    }
  }

  const showExerciseNativeHint = async (exerciseId: number) => {
    const existing = exercises.find((item) => item.id === exerciseId)
    setOpenNativeHintIds((prev) => new Set(prev).add(exerciseId))
    if (existing?.native_hint) return

    setLoadingExerciseNativeHintId(exerciseId)
    setExerciseNativeHintErrorId(null)
    try {
      const res = await apiFetch(
        `/api/lessons/exercises/${exerciseId}/native-hint`,
        { method: 'POST' }
      )
      if (!res.ok) {
        setExerciseNativeHintErrorId(exerciseId)
        return
      }
      const data = await res.json()
      if (data.native_hint) {
        setExercises((prev) =>
          prev.map((item) =>
            item.id === exerciseId
              ? { ...item, native_hint: data.native_hint }
              : item
          )
        )
      }
    } catch {
      setExerciseNativeHintErrorId(exerciseId)
    } finally {
      setLoadingExerciseNativeHintId(null)
    }
  }

  // Capture progress_day at the time the lesson starts (for day-complete detection)
  useEffect(() => {
    apiFetch('/api/study-plan/today')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: TodayPlan | null) => {
        if (data) {
          setProgressDayAtStart(data.progress_day)
          setTodayPlan(data)
        }
      })
      .catch(() => {})
  }, [])

  // Redirect to plan page if the user switches language while viewing a lesson
  useEffect(() => {
    const current = activeLanguage?.code ?? null
    if (langAtLoad.current && current && current !== langAtLoad.current) {
      router.replace('/plan')
    }
  }, [activeLanguage?.code, router])

  // Restore the answer field whenever the active exercise changes
  // (seeds previous user_answer for already-answered exercises, clears for fresh ones)
  useEffect(() => {
    const ex = exercises[currentExercise]
    setAnswer(
      ex?.score !== null && ex?.score !== undefined
        ? (ex.user_answer ?? '')
        : ''
    )
    setRegenerateError(null)
  }, [currentExercise, exercises])

  const activeQuestion = exercises[currentExercise]?.question
  useEffect(() => {
    setRemediationCorrectionIndex(null)
    setRemediationAnswer('')
    setRemediationResult(null)
    setRemediationError(false)
  }, [currentExercise, activeQuestion])

  async function persistExerciseAnswer(exerciseId: number, finalAnswer: string) {
    const res = await apiFetch(`/api/lessons/exercises/${exerciseId}/answer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answer: finalAnswer, ...(retryId === exerciseId && { retry: true }) }),
    })
    if (res.status === 409 && retryId !== exerciseId) {
      const detail = await apiFetch(`/api/lessons/${id}`)
      if (!detail.ok) throw new Error('Unable to load the saved answer')
      const data: { exercises: ExerciseItem[] } = await detail.json()
      const saved = data.exercises.find((item) => item.id === exerciseId)
      if (saved?.score == null) throw new Error('Saved answer not found')
      setExercises((prev) =>
        prev.map((item) => (item.id === exerciseId ? saved : item))
      )
      return
    }
    if (!res.ok) throw new Error('Unable to submit the answer')
    const result = await res.json()
    setRetryId(null)
    setEarnedIds(prev => {
      const next = new Set(prev)
      if (retryId === exerciseId) next.delete(exerciseId)
      else next.add(exerciseId)
      return next
    })
    setExercises((prev) =>
      prev.map((item) =>
        item.id === exerciseId
          ? {
              ...item,
              score: result.score,
              feedback: result.feedback,
              corrections: result.corrections ?? null,
              user_answer: finalAnswer,
            }
          : item
      )
    )
  }

  async function submitAnswer(overrideAnswer?: string) {
    if (readOnly) return
    const finalAnswer = overrideAnswer ?? answer
    if (!finalAnswer.trim()) return
    const exercise = exercises[currentExercise]
    setEvaluating(true)
    try {
      await persistExerciseAnswer(exercise.id, finalAnswer)
      if (overrideAnswer !== undefined) setAnswer(overrideAnswer)
      setSubmitError(false)
    } catch {
      setSubmitError(true)
    } finally {
      setEvaluating(false)
    }
  }

  function startRemediation(correctionIndex: number) {
    setRemediationCorrectionIndex(correctionIndex)
    setRemediationAnswer('')
    setRemediationResult(null)
    setRemediationError(false)
  }

  async function submitRemediation() {
    const exercise = exercises[currentExercise]
    if (
      !exercise ||
      remediationCorrectionIndex === null ||
      !remediationAnswer.trim() ||
      remediationLoading
    ) {
      return
    }

    setRemediationLoading(true)
    setRemediationError(false)
    try {
      const res = await apiFetch(
        `/api/lessons/exercises/${exercise.id}/remediation`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            correction_index: remediationCorrectionIndex,
            answer: remediationAnswer.trim(),
          }),
        }
      )
      if (!res.ok) {
        setRemediationError(true)
        return
      }

      const result = (await res.json()) as RemediationResult
      setRemediationResult(result)
      if (result.is_correct) {
        setExercises((prev) =>
          prev.map((item) => {
            if (item.id !== exercise.id) return item
            const corrections = [...(item.corrections ?? [])]
            const correction = corrections[result.correction_index]
            if (correction) {
              corrections[result.correction_index] = {
                ...correction,
                remediated: true,
                remediation_answer: remediationAnswer.trim(),
                remediation_feedback: result.feedback,
                remediation_score_recovery: result.score_recovery,
              }
            }
            return { ...item, score: result.new_score, corrections }
          })
        )
      }
    } catch {
      setRemediationError(true)
    } finally {
      setRemediationLoading(false)
    }
  }

  async function regenerateCurrentExercise() {
    const exercise = exercises[currentExercise]
    if (!exercise || isEvaluated || isReview) return

    setRegeneratingExercise(true)
    setRegenerateError(null)
    try {
      const res = await apiFetch(
        `/api/lessons/exercises/${exercise.id}/regenerate`,
        { method: 'POST' }
      )
      if (!res.ok) {
        setRegenerateError(
          res.status === 400 ? t('regenerateNotNeeded') : t('regenerateError')
        )
        return
      }
      const regenerated = await res.json()
      setExercises((prev) => {
        const copy = [...prev]
        copy[currentExercise] = regenerated
        return copy
      })
      setAnswer('')
      setSubmitError(false)
    } catch {
      setRegenerateError(t('regenerateError'))
    } finally {
      setRegeneratingExercise(false)
    }
  }

  function nextExercise() {
    if (currentExercise < exercises.length - 1) {
      setCurrentExercise(currentExercise + 1)
      window.scrollTo(0,0)
    }
  }

  async function completeLessonHandler() {
    if (completingLessonRef.current) return
    completingLessonRef.current = true
    setCompletingLesson(true)

    try {
      const completedUnitId = getLessonUnitId(lesson)
      const res = await apiFetch(`/api/lessons/${id}/complete`, {
        method: 'POST',
      })
      if (!res.ok) return
      const saved = await res.json()
      setReceipt(saved?.content?.rewards)
      if (
        !isSubscribed(user, stripeEnabled) &&
        !isFreemiumTrialActive(user, stripeEnabled)
      ) {
        await fetchFreemium(true)
      }
      if (lesson) completeLesson(lesson.id)
      // Detect if completing this lesson advanced the plan to the next day
      try {
        const todayRes = await apiFetch('/api/study-plan/today')
        if (todayRes.ok) {
          const data: TodayPlan = await todayRes.json()
          setTodayPlan(data)
          if (data.plan_id === lesson?.study_plan_id) {
            if (progressDayAtStart >= 0 && data.progress_day > progressDayAtStart) {
              setDayComplete(true)
            }
            const nextUnitId = data.lessons?.find(
              (item) => item.id != null && !item.is_completed && item.unit_id
            )?.unit_id
            const planComplete = data.progress_day >= data.total_days
            const unitCompleted =
              !!completedUnitId &&
              ((!!nextUnitId && nextUnitId !== completedUnitId) || planComplete)
            if (
              shouldShowUnitReviewPrompt(getReviewPromptDismissal(), unitCompleted)
            ) {
              setReviewPromptOpen(true)
            }
          }
        }
      } catch {
        // Non-fatal: failing to detect day-advance does not prevent lesson completion
      }
      setCompleted(true)
    } finally {
      completingLessonRef.current = false
      setCompletingLesson(false)
    }
  }

  if (loading) {
    return <PageLoading label={t('loading')} />
  }

  if (loadError) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-6">
        <p className="text-fl-muted-2 font-sans text-sm">{tError('body')}</p>
        <button
          onClick={() => {
            setLoadError(false)
            loadLesson()
          }}
          className="text-fl-accent font-sans text-xs underline"
        >
          {tError('retry')}
        </button>
        <Link
          href="/dashboard"
          className="text-fl-muted-3 font-sans text-xs underline"
        >
          {t('backToPlan')}
        </Link>
      </div>
    )
  }

  if (completed) {
    return (
      <>
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6 p-6">
          <div className="border-fl-border bg-fl-surface w-full max-w-xl rounded-xl border px-6 py-10 text-center sm:px-10">
            <p className="text-fl-label text-fl-muted-2 mb-4 flex items-center justify-center gap-2 font-sans">
              <Check className="size-4 shrink-0" aria-hidden="true" />
              {tCommon('complete')}
            </p>
            <p className="text-fl-fg font-sans text-xl font-medium tracking-widest">
              {t('lessonDone')}
            </p>
            <p className="text-fl-muted-1 mt-3 font-sans text-sm">
              {lesson?.title}
            </p>
            {receipt && <RewardCard result={receipt} initial={rewards?.total ?? receipt.total}/>}
            {exercises.length > 0 && (
              <p className="text-fl-caption text-fl-muted-1 mt-4 font-sans">
                {t('exerciseSummary', {
                  completed: exercises.filter((item) => item.score != null)
                    .length,
                  total: exercises.length,
                })}
              </p>
            )}
            {dayComplete && (
              <div className="border-fl-accent/30 bg-fl-accent/5 mt-6 rounded-lg border px-6 py-4">
                <p className="text-fl-accent font-sans text-sm font-medium tracking-widest">
                  {t('dayComplete')}
                </p>
                <p className="text-fl-muted-1 mt-1 font-sans text-xs">
                  {t('dayCompleteMsg')}
                </p>
              </div>
            )}
            <div className="mt-8 flex flex-col items-center gap-4">
              <Link
                href={nextLessonHref ?? '/plan'}
                className="bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-hover-foreground active:bg-primary-hover active:text-primary-hover-foreground focus-visible:outline-fl-fg rounded-lg px-8 py-3 font-sans text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                {t(nextLessonHref ? 'nextLesson' : 'backToPlan')}
              </Link>
              {nextLessonHref && (
                <Link
                  href="/plan"
                  className="text-fl-muted-1 hover:text-fl-fg focus-visible:outline-fl-fg font-sans text-xs underline underline-offset-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  {t('backToPlan')}
                </Link>
              )}
              <Link
                href="/dashboard"
                className="text-fl-muted-1 hover:text-fl-fg focus-visible:outline-fl-fg font-sans text-xs underline underline-offset-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                {tCommon('backToDashboard')}
              </Link>
              <Link
                href="/progress"
                className="text-fl-muted-1 hover:text-fl-fg focus-visible:outline-fl-fg font-sans text-xs underline underline-offset-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                {t('viewXpProgress')}
              </Link>
            </div>
          </div>
        </div>
        <ReviewPrompt
          open={reviewPromptOpen}
          onClose={() => setReviewPromptOpen(false)}
          onSubmitted={() => setReviewPromptOpen(false)}
        />
      </>
    )
  }

  // Keep the persisted answer intact until the replacement has been graded.
  const visibleExercises = exercises.map(q => q.id === retryId
    ? { ...q, user_answer: null, feedback: null, corrections: null, score: null }
    : q)
  const exercise = visibleExercises[currentExercise]
  const images: unknown = lesson?.content.exercise_images
  const exerciseImages = images && typeof images === 'object'
    ? (images as Record<string, unknown>)
    : undefined
  const exerciseIllustration =
    exercise
      ? getLessonIllustration(exerciseImages?.[exercise.id])
      : undefined
  const isEvaluated = exercise?.score !== null
  const isWordBank = exercise?.exercise_type === 'word_bank'
  const isWordCompletion = exercise?.exercise_type === 'word_completion'
  const isAnswerCorrect = (exercise?.score ?? 0) >= 1
  const canDiscussAnswer =
    exercise?.score != null && !isAnswerCorrect && exercise.user_answer != null
  const showAnswerComparison = canDiscussAnswer &&
    ['multiple_choice', 'fill_blank', 'anagram', 'word_completion'].includes(exercise.exercise_type)
  const showExerciseLanguageHelp =
    nativeLanguageName && (!isAuthoredLesson || !isAnswerCorrect)
  const exerciseCorrectionEntries = (exercise?.corrections ?? [])
    .map((correction, index) => ({ correction, index }))
    .filter(({ correction }) => correction.original && correction.corrected)
  const exerciseCorrections = exerciseCorrectionEntries.map(
    ({ correction }) => correction
  )
  const isPartiallyCorrect =
    exercise?.exercise_type === 'free_write' &&
    isEvaluated &&
    !isAnswerCorrect &&
    (exercise?.score ?? 0) > 0 &&
    exerciseCorrections.length > 0
  const answerSegments =
    exercise?.exercise_type === 'free_write' &&
    isEvaluated &&
    exercise?.user_answer &&
    exerciseCorrections.length > 0
      ? annotateAnswer(exercise.user_answer, exerciseCorrections)
      : null
  const showAnnotatedAnswer = !!answerSegments?.some((s) => s.type === 'fix')
  const isNativeHintOpen = exercise ? openNativeHintIds.has(exercise.id) : false
  const hasMultipleChoiceOptions =
    exercise?.exercise_type === 'multiple_choice' &&
    Array.isArray(exercise.options) &&
    exercise.options.length > 0
  const freeWriteCriteria =
    exercise?.exercise_type === 'free_write' && Array.isArray(exercise.options)
      ? exercise.options.filter((criterion) => criterion.trim())
      : []
  const targetLanguageCode = activeLanguage?.code ?? 'en-GB'
  const explanation = lesson?.content?.explanation as
    | Record<string, unknown>
    | undefined
  const authoredGrammar = isAuthoredLesson
    ? getAuthoredGrammar(explanation?.authored_grammar)
    : undefined
  const nativeExplanation = isAuthoredLesson
    ? undefined
    : (lesson?.content.native_explanation as Record<string, unknown> | undefined)
  const isListeningLesson = lesson?.lesson_type === 'listening'
  const grouped = getActivityBlocks(lesson, visibleExercises, currentExercise)
  const ranges: { start: number; end: number }[] = []
  for (let start = 0; start < exercises.length;) {
    const end = Math.max(start + 1, getActivityBlocks(lesson, exercises, start).next)
    ranges.push({ start, end })
    start = end
  }
  const firstOpen = ranges.find(({ start, end }) =>
    exercises.slice(start, end).some(q => q.score == null)
  )?.start ?? exercises.length
  const busy = evaluating || groupBusy || completingLesson
  function navigateTo(start: number) {
    if (busy) return
    setRetryId(null)
    setSubmitError(false)
    setCurrentExercise(start)
    window.scrollTo(0, 0)
  }
  function retryQuestion(id: number | null) {
    setRetryId(id)
    setSubmitError(false)
    setRemediationCorrectionIndex(null)
    setAnswer(id === null || exercise.exercise_type === 'free_write'
      ? exercises[currentExercise].user_answer ?? '' : '')
  }
  const optionAudio = lesson?.content.option_audio
  const optionAudioByExercise =
    optionAudio && typeof optionAudio === 'object'
      ? (optionAudio as Record<string, unknown>)
      : undefined
  const shouldRenderDialogue =
    isListeningLesson || lesson?.lesson_type === 'conversation'
  const explanationBlocks = explanation
    ? getLessonTextBlocks(explanation, {
        allowInlineDialogue: shouldRenderDialogue,
      })
    : []
  const nativeExplanationBlocks = nativeExplanation
    ? getLessonTextBlocks(nativeExplanation, {
        allowInlineDialogue: shouldRenderDialogue,
      })
    : []
  const sourceSpeakerLabels = explanationBlocks
    .filter((block) => block.type === 'turn')
    .map((block) => block.speaker)
  const dialogueTurns = explanation ? getDialogueTurns(explanation) : []
  const generatedListeningPlayer =
    !isAuthoredLesson && isListeningLesson && (
      dialogueTurns.length > 0 ? (
        <DialogueAudioPlayer turns={dialogueTurns} />
      ) : typeof explanation?.text === 'string' && explanation.text.trim() ? (
        <AudioPlayer text={explanation.text} size="md" />
      ) : null
    )
  const nativeDisplayBlocks = (() => {
    if (sourceSpeakerLabels.length === 0) return nativeExplanationBlocks
    const result: typeof nativeExplanationBlocks = []
    let turnCount = 0
    for (const block of nativeExplanationBlocks) {
      if (block.type === 'turn') {
        turnCount += 1
        if (turnCount > sourceSpeakerLabels.length) {
          const previous = result[result.length - 1]
          if (previous?.type === 'turn') {
            result[result.length - 1] = {
              ...previous,
              text: `${previous.text} ${block.text}`,
            }
            continue
          }
        }
      }
      result.push(block)
    }
    return result
  })()
  const speakerLabels =
    sourceSpeakerLabels.length > 0
      ? sourceSpeakerLabels
      : dialogueTurns.map((turn) => turn.speaker)
  const speakerColumnWidth = speakerLabels.length
    ? `calc(${Math.max(...speakerLabels.map((label) => label?.length ?? 0))}ch + 1rem)`
    : undefined
  const hasStructuredDialogue = Array.isArray(explanation?.dialogue)
  const isPronunciationCorrect =
    exercise?.exercise_type === 'pronunciation' &&
    isEvaluated &&
    (exercise.score ?? 0) >= 0.5

  const categoryLabel = (category: ExerciseCategory) =>
    tPlan(`lessonTypes.${category}`)

  return (
    <>
      <div
        ref={lessonTextRef}
        className="lesson-translation-scope mx-auto w-full max-w-4xl space-y-6 px-4 py-6 sm:px-8 sm:py-8"
      >
        {!isReview && <FreemiumQuotaBanner feature="lessons" />}
        <div className="lessonHead">
          <div className="lessonTop">
            <button type="button" aria-label={t('exit')} onClick={()=>isReview?router.push('/plan'):setShowExitConfirm(true)}>✕</button>
            <div className="questionMeter" role="group" aria-label="Прогресс урока">
              {ranges.map(({ start, end }) => (
                <button
                  key={start}
                  type="button"
                  style={{ flex: end - start }}
                  aria-label={end === start + 1 ? 'Задание ' + end : 'Задания ' + (start + 1) + '–' + end}
                  aria-current={currentExercise === start ? 'step' : undefined}
                  disabled={busy || (!isReview && start > firstOpen)}
                  onClick={() => navigateTo(start)}
                >
                  {exercises.slice(start, end).map(q => (
                    <span key={q.id} className={q.score != null ? 'answered' : start === currentExercise ? 'activeQ' : ''} />
                  ))}
                </button>
              ))}
            </div>
            <b>{exercises.filter(q=>q.score!=null).length} / {exercises.length}</b>
            <img width="42" src="/linger/cat1.svg" alt="Тигрокот"/>
          </div>
          {currentExercise > 0 && (
            <button type="button" className="lessonRetry" disabled={busy}
              onClick={() => navigateTo(ranges.find(r => r.end === currentExercise)!.start)}>
              ← Назад
            </button>
          )}
          <div className={authoredGrammar ? "introLesson rulesIntro" : "introLesson"}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1><span>{lesson?.title.split(' · ')[0]}</span>{lesson?.title.split(' · ').slice(1).join(' · ')}</h1>
              {isReview && nextLessonHref && (
                <Link
                  href={nextLessonHref}
                  className="bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-hover-foreground active:bg-primary-hover active:text-primary-hover-foreground focus-visible:outline-fl-fg rounded-lg px-4 py-2 font-sans text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  {t('nextLesson')}
                </Link>
              )}
            </div>
            {explanation && !authoredGrammar && (
              <div className="mx-auto mt-4 w-full max-w-[70ch] space-y-3">
                {!isListeningLesson &&
                  explanationBlocks.map((block, index) =>
                    block.type === 'turn' ? (
                      <div
                        key={`${block.speaker}-${index}`}
                        className="border-fl-border bg-fl-bg flex items-start gap-0 rounded-lg border px-4 py-2"
                      >
                        <span
                          className="text-fl-accent shrink-0 font-sans text-xs font-medium"
                          style={{ width: speakerColumnWidth }}
                        >
                          {block.speaker}
                        </span>
                        <TargetLanguageText
                          languageCode={targetLanguageCode}
                          className="text-fl-muted-1 word-selectable cursor-text select-text"
                        >
                          {block.text}
                        </TargetLanguageText>
                      </div>
                    ) : (
                      <TargetLanguageText
                        key={index}
                        as="p"
                        languageCode={targetLanguageCode}
                        className="text-fl-muted-1 word-selectable cursor-text leading-relaxed select-text"
                      >
                        {block.text}
                      </TargetLanguageText>
                    )
                  )}
                {!isListeningLesson &&
                  shouldRenderDialogue &&
                  hasStructuredDialogue &&
                  dialogueTurns.length > 0 && (
                    <div className="space-y-3">
                      {dialogueTurns.map((turn, index) => (
                        <div
                          key={`${turn.speaker}-${index}`}
                          className="border-fl-border bg-fl-bg flex items-start gap-0 rounded-lg border px-4 py-2"
                        >
                          <span
                            className="text-fl-accent shrink-0 font-sans text-xs font-medium"
                            style={{ width: speakerColumnWidth }}
                          >
                            {turn.speaker}
                          </span>
                          <TargetLanguageText
                            languageCode={targetLanguageCode}
                            className="text-fl-muted-1 word-selectable cursor-text select-text"
                          >
                            {turn.text}
                          </TargetLanguageText>
                        </div>
                      ))}
                    </div>
                  )}
                {generatedListeningPlayer && grouped.blocks.length === 0 && (
                  <div className="space-y-3">
                    <p className="text-fl-muted-1 text-base leading-relaxed">
                      {t('tapToListen')}
                    </p>
                    {generatedListeningPlayer}
                  </div>
                )}
                {!isListeningLesson &&
                  (explanation.key_points as string[])?.length > 0 && (
                    <ul className="border-fl-border space-y-1 border-t pt-3">
                      {(explanation.key_points as string[]).map((kp, i) => (
                        <li key={i} className="text-fl-muted-1">
                          <span className="text-fl-muted-2 mr-2">·</span>
                          <TargetLanguageText languageCode={targetLanguageCode}>
                            {kp}
                          </TargetLanguageText>
                        </li>
                      ))}
                    </ul>
                  )}
                {!isListeningLesson &&
                  (
                    explanation.examples as {
                      sentence: string
                      note: string
                    }[]
                  )?.length > 0 && (
                    <div className="border-fl-border space-y-2 border-t pt-3">
                      <p className="text-fl-label text-fl-muted-3 font-sans">
                        {t('examples')}
                      </p>
                      {(
                        explanation.examples as {
                          sentence: string
                          note: string
                        }[]
                      ).map((ex, i) => (
                        <div key={i} className="flex items-start gap-3">
                          <span className="text-fl-muted-3 mt-0.5">·</span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <TargetLanguageText
                                languageCode={targetLanguageCode}
                                className="text-fl-muted-1 italic"
                              >
                                {ex.sentence}
                              </TargetLanguageText>
                              <AudioPlayer text={ex.sentence} size="sm" />
                            </div>
                            {ex.note && (
                              <p className="text-fl-muted-1 mt-0.5 font-sans text-sm leading-relaxed">
                                {ex.note}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
              </div>
            )}
            {/* Native explanation */}
            {!isAuthoredLesson && !isListeningLesson && nativeLanguageName && (
              <div className="border-fl-border mt-4 border-t pt-4">
                <button
                  type="button"
                  onClick={() => setNativeExplanationOpen((open) => !open)}
                  className="text-fl-label text-fl-muted-3 hover:text-fl-fg flex w-full items-center justify-between font-sans transition-colors"
                  aria-expanded={nativeExplanationOpen}
                >
                  <span>{nativeLanguageName}</span>
                  <span>{nativeExplanationOpen ? '−' : '+'}</span>
                </button>
                {nativeExplanationOpen &&
                  (nativeExplanation ? (
                    <div className="mx-auto mt-3 w-full max-w-[70ch] space-y-3">
                      {nativeDisplayBlocks.map((block, index) =>
                        block.type === 'turn' ? (
                          <div
                            key={`${block.speaker}-${index}`}
                            className="border-fl-border bg-fl-bg flex items-start gap-0 rounded-lg border px-4 py-2"
                          >
                            <span
                              className="text-fl-accent shrink-0 font-sans text-xs font-medium"
                              style={{ width: speakerColumnWidth }}
                            >
                              {sourceSpeakerLabels[
                                nativeDisplayBlocks
                                  .slice(0, index)
                                  .filter((item) => item.type === 'turn').length
                              ] ?? block.speaker}
                            </span>
                            <p className="text-fl-muted-1 text-base leading-relaxed">
                              {block.text}
                            </p>
                          </div>
                        ) : (
                          <p
                            key={index}
                            className="text-fl-muted-1 text-base leading-relaxed"
                          >
                            {block.text}
                          </p>
                        )
                      )}
                      {(nativeExplanation.key_points as string[])?.length >
                        0 && (
                        <ul className="space-y-1">
                          {(nativeExplanation.key_points as string[]).map(
                            (kp, i) => (
                              <li
                                key={i}
                                className="text-fl-muted-1 text-base leading-relaxed"
                              >
                                <span className="text-fl-muted-2 mr-2">·</span>
                                {kp}
                              </li>
                            )
                          )}
                        </ul>
                      )}
                      {(
                        nativeExplanation.examples as {
                          sentence: string
                          note: string
                        }[]
                      )?.length > 0 && (
                        <div className="space-y-3">
                          <p className="text-fl-label text-fl-muted-3 font-sans text-xs">
                            {t('examples')}
                          </p>
                          {(
                            nativeExplanation.examples as {
                              sentence: string
                              note: string
                            }[]
                          ).map((ex, i) => (
                            <div key={i} className="flex items-start gap-3">
                              <span className="text-fl-muted-3 mt-0.5 text-sm">
                                ·
                              </span>
                              <div className="min-w-0 flex-1">
                                <TargetLanguageText
                                  languageCode={targetLanguageCode}
                                  className="text-fl-muted-1 text-sm italic"
                                >
                                  {ex.sentence}
                                </TargetLanguageText>
                                {ex.note && (
                                  <p className="text-fl-muted-1 mt-0.5 text-sm leading-relaxed">
                                    {ex.note}
                                  </p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      {(
                        nativeExplanation.common_traps as {
                          mistake: string
                          fix: string
                        }[]
                      )?.length > 0 && (
                        <div className="border-fl-border space-y-2 border-t pt-3">
                          <p className="text-fl-label text-fl-muted-3 font-sans text-xs">
                            {t('commonTraps')}
                          </p>
                          {(
                            nativeExplanation.common_traps as {
                              mistake: string
                              fix: string
                            }[]
                          ).map((trap, i) => (
                            <div key={i} className="space-y-0.5">
                              <p className="text-fl-muted-2 text-sm">
                                {trap.mistake}
                              </p>
                              <p className="text-fl-muted-1 text-sm leading-relaxed">
                                {trap.fix}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                      {(
                        nativeExplanation.mini_glossary as {
                          term: string
                          meaning: string
                          note?: string
                        }[]
                      )?.length > 0 && (
                        <div className="border-fl-border space-y-2 border-t pt-3">
                          <p className="text-fl-label text-fl-muted-3 font-sans text-xs">
                            {t('miniGlossary')}
                          </p>
                          {(
                            nativeExplanation.mini_glossary as {
                              term: string
                              meaning: string
                              note?: string
                            }[]
                          ).map((item, i) => (
                            <div key={i}>
                              <TargetLanguageText
                                languageCode={targetLanguageCode}
                                className="text-fl-muted-1 text-sm font-medium"
                              >
                                {item.term}
                              </TargetLanguageText>
                              <p className="text-fl-muted-2 text-sm">
                                {item.meaning}
                              </p>
                              {item.note && (
                                <p className="text-fl-muted-1 text-sm leading-relaxed">
                                  {item.note}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="mt-3 text-center">
                      <button
                        onClick={generateNativeExplanation}
                        disabled={loadingNativeExplanation}
                        className="text-fl-hint text-fl-muted-3 hover:text-fl-fg font-sans text-sm transition-colors"
                      >
                        {loadingNativeExplanation
                          ? '...'
                          : nativeExplanationError
                            ? tCommon('retry')
                            : `${t('showNativeExplanation')} ${nativeLanguageName}`}
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>

        <div className={authoredGrammar ? 'ruleLayout' : 'contents'}>
        <div className={authoredGrammar ? 'ruleTasks' : 'contents'}>
        {/* Exercise */}
        {grouped.blocks.length > 0 && (
          <>
            {grouped.blocks.map(({ activity, questions }) => (
              <LessonQuestionGroup
                key={questions[0].id}
                ruleStart={authoredGrammar ? currentExercise : undefined}
                onRule={authoredGrammar ? (index, open) => rulePanel.current?.reveal(currentExercise + index, open) : undefined}
                retryId={retryId}
                onRetry={retryQuestion}
                onBusy={setGroupBusy}
                xpValues={Object.fromEntries(questions.filter(q => earnedIds.has(q.id))
                  .map(q => [q.id, rewards?.values[q.id] ?? 0]))}
                activity={activity}
                questions={questions}
                categories={[...new Set(questions.flatMap(({ category }) =>
                  category ? [categoryLabel(category)] : []
                ))]}
                language={targetLanguageCode}
                optionAudio={optionAudioByExercise}
                exerciseImages={exerciseImages}
                authored={isAuthoredLesson}
                review={readOnly}
                nativeLanguageName={nativeLanguageName}
                loadingExplanationId={loadingExerciseNativeExplanationId}
                explanationErrorId={exerciseNativeExplanationErrorId}
                openHintIds={openNativeHintIds}
                loadingHintId={loadingExerciseNativeHintId}
                hintErrorId={exerciseNativeHintErrorId}
                onHint={showExerciseNativeHint}
                onExplain={generateExerciseNativeExplanation}
                onSubmit={persistExerciseAnswer}
                player={activity ? undefined : generatedListeningPlayer}
              />
            ))}
            {(readOnly ||
              grouped.blocks.every(({ questions }) =>
                questions.every((question) => question.score != null)
              )) && (
              <div className="flex justify-end">
                {grouped.next < exercises.length ? (
                  <button
                    type="button"
                    onClick={() => {setCurrentExercise(grouped.next);window.scrollTo(0,0)}}
                    className="border-fl-border text-fl-muted-1 hover:text-fl-fg hover:border-fl-border-2 rounded-lg border px-6 py-2 font-sans text-sm"
                  >
                    {tCommon('next')} →
                  </button>
                ) : freemiumExhausted && !isReview ? (
                  <PaywallBanner feature="lessons" compact />
                ) : (
                  <button
                    type="button"
                    onClick={
                      isReview ? () => router.push('/plan') : completeLessonHandler
                    }
                    disabled={completingLesson}
                    className="bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-hover-foreground active:bg-primary-hover active:text-primary-hover-foreground rounded-lg px-6 py-2 font-sans text-sm font-medium disabled:opacity-60"
                  >
                    {isReview ? t('backToPlan') : t('completeLesson')}
                  </button>
                )}
              </div>
            )}
          </>
        )}
        {exercise && grouped.blocks.length === 0 && (
          <div className="singleExercise border-fl-border bg-fl-surface overflow-hidden rounded-xl border">
            <div className="border-fl-border flex flex-wrap items-center justify-between gap-3 border-b px-6 py-4">
              <div className="flex items-center gap-2">
                <span className="text-fl-label text-fl-muted-2">●</span>
                <span className="text-fl-caption text-fl-muted-1 font-sans">
                  {t('exercise')} {currentExercise + 1} / {exercises.length}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {exercise.category && (
                  <span className="text-fl-hint text-fl-muted-2 border-fl-border rounded-md border px-2 py-1 font-sans">
                    {categoryLabel(exercise.category)}
                  </span>
                )}
                <span className="text-fl-hint text-fl-muted-2 border-fl-border rounded-md border px-2 py-1 font-sans">
                  {(
                    {
                      multiple_choice: t('exerciseTypeMultipleChoice'),
                      fill_blank: t('exerciseTypeFillBlank'),
                      word_completion: t('exerciseTypeFillBlank'),
                      word_bank: t('wordBank.title'),
                      free_write: t('exerciseTypeFreeWrite'),
                      pronunciation: t('exerciseTypePronunciation'),
                    } as Record<string, string>
                  )[exercise.exercise_type] ?? exercise.exercise_type}
                </span>
                {!isAuthoredLesson && !isEvaluated && !readOnly &&
                  !isWordBank && !exerciseIllustration && (
                  <button
                    type="button"
                    onClick={regenerateCurrentExercise}
                    disabled={regeneratingExercise}
                    className="text-fl-caption text-fl-muted-1 hover:text-fl-fg border-fl-border hover:border-fl-border-2 rounded-md border px-2 py-1 font-sans transition-colors disabled:opacity-50"
                  >
                    {regeneratingExercise
                      ? t('regeneratingExercise')
                      : t('regenerateExercise')}
                  </button>
                )}
              </div>
            </div>

            {/* Progress bar */}
            <div className="bg-fl-border h-1">
              <div
                className="bg-fl-accent h-full transition-[width] duration-300 motion-reduce:transition-none"
                style={{
                  width: `${Math.round(((currentExercise + 1) / exercises.length) * 100)}%`,
                }}
              />
            </div>

            <div className="space-y-5 px-6 py-6">
              {exerciseIllustration && (
                <LessonIllustration
                  illustration={exerciseIllustration}
                  language={targetLanguageCode}
                />
              )}
              {!isWordBank && !isWordCompletion && (
                <TargetLanguageText
                  as="p"
                  languageCode={targetLanguageCode}
                  className="text-fl-fg word-selectable cursor-text select-text"
                >
                  {exercise.question}
                </TargetLanguageText>
              )}
              {freeWriteCriteria.length > 0 && (
                <div className="border-fl-border bg-fl-bg rounded-lg border px-4 py-3">
                  <p className="text-fl-label text-fl-muted-3 mb-2 font-sans">
                    {t('criteria')}
                  </p>
                  <ul className="text-fl-muted-1 list-disc space-y-1 pl-5">
                    {freeWriteCriteria.map((criterion) => (
                      <TargetLanguageText
                        as="li"
                        key={criterion}
                        languageCode={targetLanguageCode}
                      >
                        {criterion}
                      </TargetLanguageText>
                    ))}
                  </ul>
                </div>
              )}
              {regenerateError && (
                <p className="text-fl-error font-sans text-xs">
                  {regenerateError}
                </p>
              )}

              {!isAuthoredLesson && !isWordBank && nativeLanguageName &&
                (!isEvaluated ||
                  (isNativeHintOpen && exercise.native_hint)) && (
                  <div className="border-fl-border bg-fl-bg rounded-lg border px-4 py-3">
                    {isNativeHintOpen && exercise.native_hint ? (
                      <div className="space-y-3">
                        <p className="text-fl-label text-fl-muted-3 font-sans tracking-widest">
                          {t('hint')}
                        </p>
                        <p className="text-fl-muted-1 max-w-[70ch] text-sm leading-relaxed">
                          {exercise.native_hint}
                        </p>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => showExerciseNativeHint(exercise.id)}
                        disabled={loadingExerciseNativeHintId === exercise.id}
                        className="text-fl-hint text-fl-muted-3 hover:text-fl-fg font-sans text-sm transition-colors disabled:opacity-50"
                      >
                        {loadingExerciseNativeHintId === exercise.id
                          ? '...'
                          : exerciseNativeHintErrorId === exercise.id
                            ? tCommon('retry')
                            : `${t('showNativeHint')} ${nativeLanguageName}`}
                      </button>
                    )}
                  </div>
                )}

              {isWordBank ? (
                <WordBankExercise
                  key={exercise.id}
                  question={exercise.question}
                  options={exercise.options ?? []}
                  answer={answer}
                  correctAnswer={exercise.correct_answer}
                  language={targetLanguageCode}
                  disabled={isEvaluated || readOnly || evaluating}
                  evaluated={isEvaluated}
                  onChange={setAnswer}
                />
              ) : isWordCompletion ? (
                <WordCompletion
                  key={exercise.id}
                  pattern={exercise.question}
                  savedAnswer={exercise.user_answer}
                  language={targetLanguageCode}
                  disabled={isEvaluated || readOnly || evaluating}
                  onChange={setAnswer}
                />
              ) : hasMultipleChoiceOptions ? (
                <div key={exercise.id} className="space-y-3">
                  {exercise.options!.map((opt) => {
                    const isSelected = answer === opt
                    const isCorrect =
                      isEvaluated && opt === exercise.correct_answer
                    const isWrongSelection =
                      isEvaluated && isSelected && !isCorrect
                    return (
                      <div key={opt} className="flex gap-2">
                        <button
                          type="button"
                          aria-disabled={isEvaluated || readOnly}
                          tabIndex={isEvaluated || readOnly ? -1 : undefined}
                          onClick={() => {
                            if (!isEvaluated && !readOnly) setAnswer(opt)
                          }}
                          className={`flex w-full items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left transition-colors disabled:opacity-100 ${
                            isCorrect
                              ? 'text-fl-fg border-fl-success/50 bg-fl-success/5'
                              : isWrongSelection
                                ? 'text-fl-fg border-fl-error-fg/50 bg-fl-error-fg/5'
                                : isSelected
                                  ? 'border-fl-accent bg-fl-accent text-fl-accent-fg'
                                  : 'border-fl-border text-fl-muted-1 hover:border-fl-border-2 hover:text-fl-fg'
                          }`}
                        >
                          <TargetLanguageText
                            languageCode={targetLanguageCode}
                            className="min-w-0 flex-1"
                          >
                            {opt}
                          </TargetLanguageText>
                          {isCorrect && (
                            <span
                              role="img"
                              aria-label={t('correct')}
                              className="text-fl-success shrink-0"
                            >
                              <Check className="size-4" aria-hidden="true" />
                            </span>
                          )}
                          {isWrongSelection && (
                            <span
                              role="img"
                              aria-label={t('incorrect')}
                              className="text-fl-error-fg shrink-0"
                            >
                              <X className="size-4" aria-hidden="true" />
                            </span>
                          )}
                        </button>
                        <LessonOptionAudio
                          option={opt}
                          clips={optionAudioByExercise?.[exercise.id]}
                        />
                      </div>
                    )
                  })}
                </div>
              ) : exercise.exercise_type === 'pronunciation' ? (
                <div className="space-y-4">
                  {/* Target phrase + listen button */}
                  <div
                    className={cn(
                      'bg-fl-bg flex flex-wrap items-center gap-3 rounded-lg border px-4 py-4',
                      !isEvaluated
                        ? 'border-fl-border'
                        : isPronunciationCorrect
                          ? 'border-fl-success/50 bg-fl-success/5'
                          : 'border-fl-error-fg/50 bg-fl-error-fg/5'
                    )}
                  >
                    <TargetLanguageText
                      languageCode={targetLanguageCode}
                      className="text-fl-fg flex-1 font-medium"
                    >
                      {exercise.correct_answer}
                    </TargetLanguageText>
                    <AudioPlayer text={exercise.correct_answer} size="md" />
                    {isEvaluated &&
                      (isPronunciationCorrect ? (
                        <Check
                          className="text-fl-success size-5"
                          aria-label={t('correct')}
                        />
                      ) : (
                        <X
                          className="text-fl-error-fg size-5"
                          aria-label={t('incorrect')}
                        />
                      ))}
                  </div>
                  {exercise.options?.[0] && (
                    <TargetLanguageText
                      as="p"
                      languageCode={targetLanguageCode}
                      className="text-fl-muted-1"
                    >
                      {exercise.options[0]}
                    </TargetLanguageText>
                  )}
                  {!isEvaluated && !readOnly && lesson && (
                    <VoiceRecorder
                      studyPlanId={lesson.study_plan_id}
                      onTranscription={(text) => submitAnswer(text)}
                      maxSeconds={8}
                      disabled={evaluating}
                    />
                  )}
                  {evaluating && (
                    <p className="text-fl-hint text-fl-muted-3 animate-pulse font-sans">
                      {tCommon('checking')}
                    </p>
                  )}
                </div>
              ) : (
                <div className="relative">
                  {showAnnotatedAnswer && answerSegments ? (
                    <div
                      lang={targetLanguageCode}
                      className={cn(
                        getTargetLanguageTextClass(targetLanguageCode),
                        'bg-fl-bg text-fl-fg min-h-[90px] w-full rounded-lg border px-4 py-3 pr-10 whitespace-pre-wrap',
                        isAnswerCorrect
                          ? 'border-fl-success/50'
                          : isPartiallyCorrect
                            ? 'border-fl-warning/50'
                            : 'border-fl-error-fg/50'
                      )}
                    >
                      {answerSegments.map((segment, index) =>
                        segment.type === 'plain' ? (
                          <span key={index}>{segment.text}</span>
                        ) : (
                          <span key={index}>
                            <del className="text-fl-error-fg decoration-fl-error-fg/70 line-through">
                              {segment.original}
                            </del>{' '}
                            <ins className="text-fl-success decoration-fl-success/70 font-semibold">
                              {segment.corrected}
                            </ins>
                          </span>
                        )
                      )}
                    </div>
                  ) : (
                    <textarea
                      lang={targetLanguageCode}
                      className={cn(
                        getTargetLanguageTextClass(targetLanguageCode),
                        'bg-fl-bg border-fl-border text-fl-fg placeholder:text-fl-muted-4 focus:border-fl-border-2 min-h-[90px] w-full resize-y rounded-lg border px-4 py-3 transition-colors focus:outline-none disabled:opacity-100',
                        isEvaluated && 'pr-10',
                        isEvaluated &&
                          (isAnswerCorrect
                            ? 'border-fl-success/50'
                            : isPartiallyCorrect
                              ? 'border-fl-warning/50'
                              : 'border-fl-error-fg/50')
                      )}
                      placeholder={t('yourAnswer')}
                      value={answer}
                      onChange={(e) => setAnswer(e.target.value)}
                      disabled={isEvaluated || readOnly}
                    />
                  )}
                  {isEvaluated && (
                    <span
                      role="img"
                      aria-label={
                        isAnswerCorrect
                          ? t('correct')
                          : isPartiallyCorrect
                            ? t('corrections')
                            : t('incorrect')
                      }
                      className={`absolute top-3 right-3 ${
                        isAnswerCorrect
                          ? 'text-fl-success'
                          : isPartiallyCorrect
                            ? 'text-fl-warning'
                            : 'text-fl-error-fg'
                      }`}
                    >
                      {isAnswerCorrect ? (
                        <Check className="size-4" aria-hidden="true" />
                      ) : isPartiallyCorrect ? (
                        <Diff className="size-4" aria-hidden="true" />
                      ) : (
                        <X className="size-4" aria-hidden="true" />
                      )}
                    </span>
                  )}
                </div>
              )}

              {retryId === exercise.id && (
                <button type="button" className="lessonRetry" disabled={evaluating}
                  onClick={() => retryQuestion(null)}>Отменить повтор</button>
              )}
              {!isEvaluated && !readOnly ? (
                exercise.exercise_type !== 'pronunciation' ? (
                  <>
                    <button
                      onClick={() => submitAnswer()}
                      disabled={
                        evaluating ||
                        (isWordBank
                          ? !isWordBankAnswerComplete(
                              exercise.question,
                              exercise.options,
                              answer
                            )
                          : !answer.trim())
                      }
                      className="bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-hover-foreground active:bg-primary-hover active:text-primary-hover-foreground focus-visible:outline-fl-fg w-full rounded-lg py-3 font-sans text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-40"
                    >
                      {evaluating ? tCommon('checking') : t('submitAnswer')}
                    </button>
                    {submitError && (
                      <p className="text-fl-error font-sans text-xs">
                        Сейчас не удалось проверить ответ. Текст остался в поле. Попробуй ещё раз.
                      </p>
                    )}
                  </>
                ) : null
              ) : (
                <div className="space-y-4">
                  {exercise.feedback && (!showAnswerComparison || exercise.exercise_type === 'fill_blank') && (
                    <div className="border-fl-border rounded-lg border px-4 py-4">
                      <p className="text-fl-label text-fl-muted-2 mb-2 font-sans">
                        {t('feedback')}
                      </p>
                      <TargetLanguageText
                        as="p"
                        languageCode={targetLanguageCode}
                        className="text-fl-muted-1 max-w-[70ch]"
                      >
                        {exercise.feedback}
                      </TargetLanguageText>
                    </div>
                  )}
                  {exerciseCorrections.length > 0 && (
                    <div className="border-fl-border rounded-lg border px-4 py-4">
                      <p className="text-fl-label text-fl-muted-2 mb-2 font-sans">
                        {t('corrections')}
                      </p>
                      <ul className="space-y-3">
                        {exerciseCorrectionEntries.map(
                          ({ correction, index: correctionIndex }) => (
                            <li key={correctionIndex} className="space-y-3">
                              <p className="text-fl-label text-fl-muted-3 mb-1 font-sans">
                                {t(
                                  correction.severity === 'major'
                                    ? 'severityMajor'
                                    : correction.severity === 'style'
                                      ? 'severityStyle'
                                      : 'severityMinor'
                                )}
                              </p>
                              <p
                                className={getTargetLanguageTextClass(
                                  targetLanguageCode
                                )}
                              >
                                <del className="text-fl-error-fg decoration-fl-error-fg/70 line-through">
                                  {correction.original}
                                </del>
                                <span className="text-fl-muted-3"> → </span>
                                <ins className="text-fl-success decoration-fl-success/70 font-semibold">
                                  {correction.corrected}
                                </ins>
                              </p>
                              {correction.explanation && (
                                <div>
                                  <p className="text-fl-muted-2 mt-1 text-sm">
                                    {correction.explanation}
                                  </p>
                                </div>
                              )}
                              {correction.remediated ? (
                                <div className="border-fl-success/40 bg-fl-success/5 mt-3 rounded-lg border px-3 py-3">
                                  <p className="text-fl-success font-sans text-xs font-medium tracking-wider uppercase">
                                    {t('remediationCompleted')}
                                  </p>
                                  {correction.remediation_answer && (
                                    <TargetLanguageText
                                      as="p"
                                      languageCode={targetLanguageCode}
                                      className="text-fl-fg mt-2"
                                    >
                                      {correction.remediation_answer}
                                    </TargetLanguageText>
                                  )}
                                  {correction.remediation_feedback && (
                                    <p className="text-fl-muted-2 mt-1 text-sm">
                                      {correction.remediation_feedback}
                                    </p>
                                  )}
                                  <p className="text-fl-success mt-2 font-sans text-xs">
                                    {t('remediationScoreRecovered', {
                                      points: Math.round(
                                        (correction.remediation_score_recovery ??
                                          0) * 100
                                      ),
                                    })}
                                  </p>
                                </div>
                              ) : correction.severity !== 'style' &&
                                !readOnly ? (
                                remediationCorrectionIndex ===
                                correctionIndex ? (
                                  <div className="border-fl-border bg-fl-bg mt-3 space-y-3 rounded-lg border p-3">
                                    <div>
                                      <p className="text-fl-fg font-sans text-xs font-medium tracking-wider uppercase">
                                        {t('remediationTitle')}
                                      </p>
                                      <p className="text-fl-muted-2 mt-1 text-sm">
                                        {t('remediationPrompt')}
                                      </p>
                                    </div>
                                    <textarea
                                      className={cn(
                                        getTargetLanguageTextClass(
                                          targetLanguageCode
                                        ),
                                        'bg-fl-surface border-fl-border text-fl-fg placeholder:text-fl-muted-4 focus:border-fl-border-2 min-h-[76px] w-full resize-y rounded-lg border px-3 py-2 focus:outline-none'
                                      )}
                                      value={remediationAnswer}
                                      onChange={(event) => {
                                        setRemediationAnswer(event.target.value)
                                        setRemediationResult(null)
                                        setRemediationError(false)
                                      }}
                                      placeholder={t('remediationPlaceholder')}
                                      disabled={
                                        remediationLoading ||
                                        remediationResult?.is_correct
                                      }
                                    />
                                    {remediationResult && (
                                      <div
                                        className={cn(
                                          'rounded-md border px-3 py-2 text-sm',
                                          remediationResult.is_correct
                                            ? 'border-fl-success/40 text-fl-success'
                                            : 'border-fl-error-fg/40 text-fl-error-fg'
                                        )}
                                      >
                                        <p className="font-semibold">
                                          {t(
                                            remediationResult.is_correct
                                              ? 'remediationCorrect'
                                              : 'remediationIncorrect'
                                          )}
                                        </p>
                                        <p className="mt-1">
                                          {remediationResult.feedback}
                                        </p>
                                        {remediationResult.suggested_answer && (
                                          <p className="mt-1">
                                            {t('remediationSuggested')}:{' '}
                                            {remediationResult.suggested_answer}
                                          </p>
                                        )}
                                      </div>
                                    )}
                                    {remediationError && (
                                      <p className="text-fl-error-fg text-sm">
                                        {t('remediationError')}
                                      </p>
                                    )}
                                    {!remediationResult?.is_correct && (
                                      <button
                                        type="button"
                                        onClick={submitRemediation}
                                        disabled={
                                          remediationLoading ||
                                          !remediationAnswer.trim()
                                        }
                                        className="bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-hover-foreground active:bg-primary-hover active:text-primary-hover-foreground focus-visible:outline-fl-fg rounded-lg px-4 py-2 font-sans text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-40"
                                      >
                                        {remediationLoading
                                          ? tCommon('checking')
                                          : t('remediationSubmit')}
                                      </button>
                                    )}
                                    <p className="text-fl-muted-3 font-sans text-xs">
                                      {t('remediationNoXp')}
                                    </p>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      startRemediation(correctionIndex)
                                    }
                                    className="border-fl-border text-fl-muted-1 hover:border-fl-border-2 hover:text-fl-fg mt-3 rounded-lg border px-3 py-2 font-sans text-xs transition-colors"
                                  >
                                    {t('remediationAction')}
                                  </button>
                                )
                              ) : null}
                            </li>
                          )
                        )}
                      </ul>
                    </div>
                  )}
                  {canDiscussAnswer && authoredGrammar && (
                    <button className="lessonRetry" type="button" onClick={() => rulePanel.current?.reveal(currentExercise, true)}>
                      Посмотреть правило
                    </button>
                  )}
                  {canDiscussAnswer && (
                    <ExerciseAnswerReview
                      key={exercise.id}
                      exerciseId={exercise.id}
                      language={targetLanguageCode}
                      answer={exercise.user_answer ?? ''}
                      expected={showAnswerComparison ? exercise.correct_answer : undefined}
                      rule={exercise.review_rule}
                    />
                  )}
                  {exercise.explanation && (!isAuthoredLesson || !isAnswerCorrect) && !(canDiscussAnswer && exercise.review_rule) && (
                    <div className="border-fl-border rounded-lg border px-4 py-4">
                      <p className="text-fl-label text-fl-muted-2 mb-2 font-sans">
                        {t('explanation')}
                      </p>
                      <TargetLanguageText
                        as="p"
                        languageCode={targetLanguageCode}
                        className="text-fl-muted-1 max-w-[70ch]"
                      >
                        {exercise.explanation}
                      </TargetLanguageText>
                      {exercise.native_explanation && showExerciseLanguageHelp && (
                        <div className="border-fl-border mt-4 border-t pt-4">
                          <p className="text-fl-label text-fl-muted-3 mb-2 font-sans">
                            {nativeLanguageName}
                          </p>
                          <p className="text-fl-muted-1 max-w-[70ch] text-base leading-relaxed">
                            {exercise.native_explanation}
                          </p>
                        </div>
                      )}
                      {!exercise.native_explanation && showExerciseLanguageHelp && (
                        <div className="border-fl-border mt-4 border-t pt-4 text-center">
                          <button
                            type="button"
                            onClick={() =>
                              generateExerciseNativeExplanation(exercise.id)
                            }
                            disabled={
                              loadingExerciseNativeExplanationId === exercise.id
                            }
                            className="text-fl-hint text-fl-muted-3 hover:text-fl-fg font-sans text-sm transition-colors disabled:opacity-50"
                          >
                            {loadingExerciseNativeExplanationId === exercise.id
                              ? '...'
                              : exerciseNativeExplanationErrorId === exercise.id
                                ? tCommon('retry')
                                : `${t('showNativeExplanation')} ${nativeLanguageName}`}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-4">
                    <button className="lessonRetry" type="button" disabled={busy}
                      onClick={() => retryQuestion(exercise.id)}>Решить заново</button>
                    <div className="border-fl-border rounded-lg border px-4 py-2">
                      <span className="text-fl-label text-fl-muted-2 font-sans">
                        {tCommon('score')}{' '}
                      </span>
                      <span className="text-fl-fg font-sans text-sm font-medium">
                        {exercise.score !== null
                          ? Math.round((exercise.score ?? 0) * 100) + '%'
                          : 'N/A'}
                      </span>
                    </div>
                    {!isReview && earnedIds.has(exercise.id) && rewards?.values[exercise.id] && (
                      <span className="earnedXp">
                        {t('xpEarned', {
                          xp: rewards.values[exercise.id],
                        })}
                      </span>
                    )}
                    {currentExercise < exercises.length - 1 ? (
                      <button
                        onClick={nextExercise}
                        className="border-fl-border text-fl-muted-1 hover:text-fl-fg hover:border-fl-border-2 rounded-lg border px-6 py-2 font-sans text-xs transition-colors"
                      >
                        {tCommon('next')} →
                      </button>
                    ) : isReview ? (
                      <button
                        onClick={() => router.push('/plan')}
                        className="bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-hover-foreground active:bg-primary-hover active:text-primary-hover-foreground rounded-lg px-6 py-2 font-sans text-sm font-medium transition-colors"
                      >
                        {t('backToPlan')}
                      </button>
                    ) : freemiumExhausted ? (
                      <PaywallBanner feature="lessons" compact />
                    ) : (
                      <button
                        onClick={completeLessonHandler}
                        disabled={completingLesson}
                        className="bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-hover-foreground active:bg-primary-hover active:text-primary-hover-foreground rounded-lg px-6 py-2 font-sans text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {t('completeLesson')}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        </div>
        {authoredGrammar && (
          <AuthoredGrammar key={currentExercise} ref={rulePanel} {...authoredGrammar}
            lessonTitle={lesson?.title ?? ''} language={targetLanguageCode}
            start={currentExercise} count={exercises.length} />
        )}
        </div>
        {/* Vocabulary */}
        {(() => {
          const vocabItems = (lesson?.content?.vocabulary ??
            []) as LessonVocabularyItem[]
          if (!vocabItems.length) return null
          return (
            <div className="border-fl-border bg-fl-surface rounded-xl border p-5">
              <p className="text-fl-label text-fl-muted-2 mb-3 font-sans">
                {t('vocabulary')}
              </p>
              <div className="space-y-3">
                {vocabItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="border-fl-border rounded-lg border px-4 py-3"
                  >
                    <div className="mb-2 flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        {item.word && (
                          <TargetLanguageText
                            as="p"
                            languageCode={targetLanguageCode}
                            className="text-fl-fg font-semibold"
                            reading={item.reading}
                          >
                            {item.word}
                          </TargetLanguageText>
                        )}
                        {item.translation && (
                          <p className="text-fl-muted-2 mt-1 text-sm">
                            {item.translation}
                          </p>
                        )}
                      </div>
                      {item.example && (
                        <AudioPlayer text={item.example} size="sm" />
                      )}
                    </div>
                    {item.definition && (
                      <TargetLanguageText
                        as="p"
                        languageCode={targetLanguageCode}
                        className="text-fl-muted-1"
                      >
                        {item.definition}
                      </TargetLanguageText>
                    )}
                    {item.example && (
                      <div className="border-fl-border mt-3 border-t pt-3">
                        <TargetLanguageText
                          as="p"
                          languageCode={targetLanguageCode}
                          className="text-fl-muted-2 italic"
                        >
                          {item.example}
                        </TargetLanguageText>
                        {item.example_translation && (
                          <p className="text-fl-hint text-fl-muted-3 mt-1 text-sm">
                            {item.example_translation}
                          </p>
                        )}
                      </div>
                    )}
                    {item.note && (
                      <p className="text-fl-hint text-fl-muted-3 mt-3 text-sm">
                        {item.note}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )
        })()}

      </div>

      <ConfirmDialog
        open={showExitConfirm}
        title={t('exitConfirmTitle')}
        message={t('exitConfirmMessage')}
        confirmLabel={t('exit')}
        danger
        onConfirm={() => router.push('/plan')}
        onCancel={() => setShowExitConfirm(false)}
      />

      {lesson && (
        <LessonSelectionTranslation
          key={JSON.stringify([lesson.id, currentExercise, activeQuestion, targetLanguageCode])}
          rootRef={lessonTextRef}
          lessonId={lesson.id}
          language={targetLanguageCode}
        />
      )}
    </>
  )
}
