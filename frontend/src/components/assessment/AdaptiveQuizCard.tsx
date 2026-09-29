'use client'

import { useTranslations } from 'next-intl'
import type { AssessmentQuestion } from '@/data/types'
import { TargetLanguageText } from '@/components/TargetLanguageText'
import { DONT_KNOW_ANSWER } from '@/lib/assessment-answers'

interface Props {
  question: AssessmentQuestion
  questionNumber: number
  totalQuestions: number
  onAnswer: (answer: string) => void
  languageCode?: string | null
}

export default function AdaptiveQuizCard({
  question,
  questionNumber,
  totalQuestions,
  onAnswer,
  languageCode,
}: Props) {
  const t = useTranslations('assessment')
  const progress = Math.round((questionNumber / totalQuestions) * 100)

  const skillLabelMap: Record<string, string> = {
    grammar: t('skills.grammar'),
    vocabulary: t('skills.vocabulary'),
    reading: t('skills.reading'),
  }

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center p-6">
      <div className="border-fl-border bg-fl-surface w-full max-w-lg border rounded-xl">
        {/* Header */}
        <div className="border-fl-border flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2">
            <span className="text-sm text-fl-muted-3">●</span>
            <span className="text-sm text-fl-muted-2 font-sans">
              {t('step2', { questionNumber, totalQuestions })}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-fl-muted-3 border-fl-border border px-2 py-1 font-sans rounded-md">
              {question.difficulty}
            </span>
            <span className="text-xs text-fl-muted-3 border-fl-border border px-2 py-1 font-sans rounded-md">
              {skillLabelMap[question.skill] ?? question.skill}
            </span>
          </div>
        </div>

        {/* Progress bar */}
        <div className="bg-fl-border h-px">
          <div
            className="bg-fl-fg h-px transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Question */}
        <div className="space-y-6 p-5 sm:p-8">
          <TargetLanguageText
            as="p"
            languageCode={languageCode}
            className="text-fl-fg"
          >
            {question.question}
          </TargetLanguageText>

          {/* Options */}
          <div className="space-y-2">
            {question.options.map((option, i) => {
              const labels = ['A', 'B', 'C', 'D']
              return (
                <button
                  key={option}
                  onClick={() => onAnswer(option)}
                  className="border-fl-border text-fl-muted-1 hover:border-fl-border-2 hover:text-fl-fg hover:bg-fl-surface-2 flex w-full items-start gap-3 border px-4 py-3 text-left transition-colors rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  <span className="text-sm text-fl-muted-3 shrink-0 font-sans">
                    {labels[i]}.
                  </span>
                  <TargetLanguageText languageCode={languageCode}>
                    {option}
                  </TargetLanguageText>
                </button>
              )
            })}
          </div>

          {/* Declared gap — kept apart from A-D so it does not read as a fifth option */}
          <button
            onClick={() => onAnswer(DONT_KNOW_ANSWER)}
            className="text-sm text-fl-muted-1 hover:text-fl-fg w-full py-3 font-sans transition-colors rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            {t('dontKnow')}
          </button>
        </div>
      </div>
    </div>
  )
}
