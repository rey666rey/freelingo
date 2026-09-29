'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

import { useTranslations } from 'next-intl'
import { PageLoading } from '@/components/ui/page-loading'
import { apiFetch } from '@/lib/api'
import { useLanguageStore } from '@/store/language'
import NoPlanBanner from '@/components/plan/NoPlanBanner'
import {
  getCurriculumUnits,
  type CurriculumUnit,
  type CEFRLevel,
} from '@/data/curriculum'
import type { VocabularySet } from '@/data/types'

// ── Types ──────────────────────────────────────────────────────────────────────

interface CompetencyRecord {
  unit_id: string
  score: number // 0–1 average
  mastered_count: number
  total_count: number
}

interface ProgressSummary {
  total_xp: number
  current_streak: number
  total_lessons: number
  total_exercises: number
  exercises_correct: number
  accuracy: number
  skills: Record<string, number>
}

interface FlashcardProgress {
  id: number
  word: string
  repetitions: number
}

interface StudyPlan {
  id: number
  cefr_level: string
}

type CompetencyStatus = 'mastered' | 'in-progress' | 'not-started'

const XP_MILESTONES = [100, 500, 1000, 2500]

// ── Helpers ────────────────────────────────────────────────────────────────────

function getCompetencyStatus(
  itemIndex: number,
  masteredCount: number,
  totalCount: number,
  score: number
): CompetencyStatus {
  if (itemIndex < masteredCount) return 'mastered'
  if (score > 0 && itemIndex < totalCount) return 'in-progress'
  return 'not-started'
}

const STATUS_ICON: Record<CompetencyStatus, string> = {
  mastered: '✅',
  'in-progress': '🔄',
  'not-started': '⬜',
}

const STATUS_COLOR: Record<CompetencyStatus, string> = {
  mastered: 'text-fl-fg',
  'in-progress': 'text-amber-600 dark:text-amber-400',
  'not-started': 'text-fl-muted-4',
}

// ── Sub-components ────────────────────────────────────────────────────────────

function UnitCompetencyBlock({
  unit,
  record,
}: {
  unit: CurriculumUnit
  record: CompetencyRecord | undefined
}) {
  const t = useTranslations('progress')
  const tPlan = useTranslations('plan')
  const masteredCount = record?.mastered_count ?? 0
  const totalCount = unit.competency_checklist.length
  const score = record?.score ?? 0
  const pct =
    totalCount > 0 ? Math.round((masteredCount / totalCount) * 100) : 0

  return (
    <div className="border-fl-border bg-fl-surface border rounded-xl">
      {/* Unit header */}
      <div className="border-fl-border flex items-center justify-between border-b px-5 py-4">
        <div className="flex items-center gap-2">
          <span className="text-sm text-fl-muted-3 font-sans">
            {tPlan('unitLabel')} {unit.unit_number}
          </span>
          <span className="text-fl-fg font-sans text-xs font-bold">
            {unit.title}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-fl-muted-3 font-sans">
            {masteredCount}/{totalCount} {t('mastered')}
          </span>
          {record && (
            <span className="text-sm text-fl-muted-2 font-sans">
              {Math.round(score * 100)}%
            </span>
          )}
        </div>
      </div>

      {/* Progress bar */}
      <div className="bg-fl-border h-0.5">
        <div
          className="bg-fl-accent h-full transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Competency list */}
      <ul className="space-y-2 px-5 py-3">
        {unit.competency_checklist.map((text, idx) => {
          const status = getCompetencyStatus(
            idx,
            masteredCount,
            record?.total_count ?? 0,
            score
          )
          return (
            <li key={idx} className="flex items-start gap-3">
              <span className="mt-0.5 shrink-0 text-base leading-none">
                {STATUS_ICON[status]}
              </span>
              <span
                className={`font-sans text-xs leading-relaxed ${STATUS_COLOR[status]}`}
              >
                {text}
              </span>
              {status === 'in-progress' && record && (
                <span className="text-sm text-fl-muted-3 ml-auto shrink-0 font-sans">
                  {Math.round(score * 100)}%
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function ProgressPage() {
  const t = useTranslations('progress')
  const tVocab = useTranslations('vocabulary')
  const activeLanguage = useLanguageStore((s) => s.activeLanguage)
  const [summary, setSummary] = useState<ProgressSummary | null>(null)
  const [competencies, setCompetencies] = useState<CompetencyRecord[]>([])
  const [plan, setPlan] = useState<StudyPlan | null>(null)
  const [loading, setLoading] = useState(true)
  const [levelUnits, setLevelUnits] = useState<CurriculumUnit[]>([])
  const [flashcards, setFlashcards] = useState<FlashcardProgress[]>([])
  const [showAllLevels, setShowAllLevels] = useState(false)

  useEffect(() => {
    async function load() {
      try {
        const [sumRes, compRes, planRes, flashRes] = await Promise.all([
          apiFetch('/api/progress/summary'),
          apiFetch('/api/progress/competencies'),
          apiFetch('/api/study-plan/current'),
          apiFetch('/api/flashcards/all').catch(() => null),
        ])
        if (sumRes.ok) setSummary((await sumRes.json()) as ProgressSummary)
        if (compRes.ok)
          setCompetencies((await compRes.json()) as CompetencyRecord[])
        if (planRes.ok) setPlan((await planRes.json()) as StudyPlan)
        if (flashRes?.ok)
          setFlashcards((await flashRes.json()) as FlashcardProgress[])
      } catch {
        /* ignore */
      } finally {
        setLoading(false)
      }
    }
    void load()
  }, [activeLanguage?.code])

  const targetLanguageCode = activeLanguage?.code ?? 'en-GB'

  useEffect(() => {
    if (plan?.cefr_level) {
      getCurriculumUnits(plan.cefr_level, targetLanguageCode)
        .then(setLevelUnits)
        .catch(() => setLevelUnits([]))
    }
  }, [plan?.cefr_level, targetLanguageCode])

  const [vocabSets, setVocabSets] = useState<VocabularySet[]>([])

  useEffect(() => {
    apiFetch(`/api/vocabulary?language=${targetLanguageCode}`)
      .then((r) => r.json())
      .then((d: { sets: VocabularySet[] }) => setVocabSets(d.sets))
      .catch(() => setVocabSets([]))
  }, [targetLanguageCode])

  const compMap = Object.fromEntries(competencies.map((c) => [c.unit_id, c]))

  if (loading) {
    return <PageLoading label={t('loading')} />
  }

  if (!plan) {
    return <NoPlanBanner />
  }

  const cefrLevel = plan.cefr_level as CEFRLevel
  const displayVocabSets = showAllLevels
    ? vocabSets
    : vocabSets.filter((s) => s.level === cefrLevel)
  const totalDisplayWords = displayVocabSets.reduce(
    (a, s) => a + s.words.length,
    0
  )

  const masteredWordSet = new Set(
    flashcards.filter((f) => f.repetitions > 0).map((f) => f.word.toLowerCase())
  )
  const totalMastered = displayVocabSets.reduce(
    (a, s) =>
      a +
      s.words.filter((w) => masteredWordSet.has(w.word.toLowerCase())).length,
    0
  )
  const totalXp = summary?.total_xp ?? 0

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-8">
      {/* Header */}
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-fl-fg font-sans text-2xl font-semibold tracking-tight">
            {t('subtitle')}
          </h1>
          {activeLanguage && cefrLevel && (
            <span className="border-fl-border text-sm text-fl-muted-3 ml-auto border px-2 py-0.5 font-sans rounded-md">
              {activeLanguage.name} · {cefrLevel}
            </span>
          )}
        </div>

        {/* XP + streak */}
        {summary && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: t('xp'), value: summary.total_xp.toLocaleString() },
              { label: t('streak'), value: `${summary.current_streak}d 🔥` },
              { label: t('lessons'), value: summary.total_lessons },
              {
                label: t('accuracy'),
                value: `${Math.round(summary.accuracy * 100)}%`,
              },
            ].map(({ label, value }) => (
              <div key={label} className="border-fl-border bg-fl-surface rounded-xl border px-5 py-4">
                <p className="text-sm text-fl-muted-3 mb-1 font-sans">
                  {label}
                </p>
                <p className="text-fl-fg font-sans text-2xl font-semibold tabular-nums">
                  {value}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {summary && (
        <section className="border-fl-border bg-fl-surface overflow-hidden rounded-xl border">
          <div className="border-fl-border border-b px-6 py-4">
            <p className="text-fl-fg font-sans text-sm font-bold">
              {t('xpMilestones')}
            </p>
            <p className="text-fl-muted-2 mt-2 max-w-2xl text-sm leading-relaxed">
              {t('xpExplanation')}
            </p>
            <p className="text-fl-muted-3 mt-1 text-sm leading-relaxed">
              {t('xpSources')}
            </p>
          </div>
          <div className="divide-fl-border grid grid-cols-2 divide-x sm:grid-cols-4">
            {XP_MILESTONES.map((milestone) => {
              const unlocked = totalXp >= milestone
              return (
                <div
                  key={milestone}
                  className={`px-4 py-5 text-center ${
                    unlocked ? 'bg-fl-accent/5' : 'opacity-60'
                  }`}
                >
                  <p
                    className={`font-sans text-base font-bold ${
                      unlocked ? 'text-fl-accent' : 'text-fl-muted-3'
                    }`}
                  >
                    {unlocked ? '◆' : '◇'} {milestone.toLocaleString()} XP
                  </p>
                  <p className="text-sm text-fl-muted-3 mt-2 font-sans">
                    {unlocked
                      ? t('xpUnlocked')
                      : t('xpRemaining', {
                          xp: (milestone - totalXp).toLocaleString(),
                        })}
                  </p>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* Grammar Competencies */}
      {levelUnits.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <span className="text-fl-fg font-sans text-base font-bold">
              {cefrLevel
                ? t('competenciesSection', { level: cefrLevel })
                : t('competencies')}
            </span>
            <div className="bg-fl-border h-px flex-1" />
          </div>

          {levelUnits.map((unit) => (
            <UnitCompetencyBlock
              key={unit.id}
              unit={unit}
              record={compMap[unit.id]}
            />
          ))}

          {competencies.length === 0 && (
            <div className="border-fl-border bg-fl-surface border px-6 py-8 text-center rounded-xl">
              <p className="text-fl-muted-3 font-sans text-sm leading-relaxed">
                {t('noCompetencies')}
              </p>
              <Link
                href="/plan"
                className="text-sm text-fl-muted-2 hover:text-fl-fg mt-4 inline-block font-sans transition-colors rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                {t('goToMyPlan')}
              </Link>
            </div>
          )}
        </section>
      )}

      {/* Vocabulary Progress */}
      {displayVocabSets.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <span className="text-fl-fg font-sans text-base font-bold">
              {showAllLevels
                ? t('vocabularySection')
                : cefrLevel
                  ? t('vocabularyHeader', { level: cefrLevel })
                  : t('vocabularySection')}
            </span>
            <div className="bg-fl-border h-px flex-1" />
            <span className="text-sm text-fl-muted-3 font-sans">
              {totalMastered}/{totalDisplayWords} {tVocab('words')}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowAllLevels(false)}
              className={`text-sm border px-3 py-1.5 font-sans transition-colors rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                !showAllLevels
                  ? 'border-fl-fg text-fl-fg bg-fl-surface-2'
                  : 'border-fl-border text-fl-muted-3 hover:border-fl-border-2 hover:text-fl-fg'
              }`}
            >
              {t('currentLevelOnly')}
            </button>
            <button
              onClick={() => setShowAllLevels(true)}
              className={`text-sm border px-3 py-1.5 font-sans transition-colors rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                showAllLevels
                  ? 'border-fl-fg text-fl-fg bg-fl-surface-2'
                  : 'border-fl-border text-fl-muted-3 hover:border-fl-border-2 hover:text-fl-fg'
              }`}
            >
              {t('allLevels')}
            </button>
          </div>

          <div className="border-fl-border bg-fl-surface divide-fl-border divide-y border rounded-xl">
            {displayVocabSets.map((s) => {
              const mastered = s.words.filter((w) =>
                masteredWordSet.has(w.word.toLowerCase())
              ).length
              const pct =
                s.words.length > 0
                  ? Math.round((mastered / s.words.length) * 100)
                  : 0
              return (
                <div key={s.id} className="flex items-center gap-4 px-5 py-3">
                  <Link
                    href={`/vocabulary/${s.id}`}
                    className="text-fl-muted-1 hover:text-fl-fg min-w-0 flex-1 truncate font-sans text-sm transition-colors rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  >
                    {s.topic}
                  </Link>
                  <div className="flex items-center gap-3">
                    <div className="bg-fl-border h-1.5 w-24">
                      <div
                        className="bg-fl-accent h-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-sm text-fl-muted-3 w-12 text-right font-sans">
                      {mastered}/{s.words.length}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* Skills breakdown */}
      {summary && Object.keys(summary.skills).length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <span className="text-fl-fg font-sans text-base font-bold">
              {t('skills')}
            </span>
            <div className="bg-fl-border h-px flex-1" />
          </div>
          <div className="border-fl-border bg-fl-surface divide-fl-border divide-y border rounded-xl">
            {Object.entries(summary.skills).map(([skill, value]) => (
              <div key={skill} className="flex items-center gap-4 px-5 py-3">
                <span className="text-sm text-fl-muted-2 w-24 font-sans">
                  {skill}
                </span>
                <div className="bg-fl-border h-1.5 flex-1">
                  <div
                    className="bg-fl-accent h-full"
                    style={{ width: `${Math.round(value * 100)}%` }}
                  />
                </div>
                <span className="text-sm text-fl-muted-2 w-10 text-right font-sans">
                  {Math.round(value * 100)}%
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
