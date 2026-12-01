'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { apiFetch } from '@/lib/api'
import type { VocabularySet } from '@/data/types'
import { CEFR_LEVELS, type CEFRLevel } from '@/data/curriculum'
import { useLanguageStore } from '@/store/language'
import { TargetLanguageText } from '@/components/TargetLanguageText'
import { buttonVariants } from '@/components/ui/button'

// ── Constants ─────────────────────────────────────────────────────────────────

// ── Set card ──────────────────────────────────────────────────────────────────

function SetCard({
  set,
  wordsLabel,
  practiceLabel,
  language,
}: {
  set: VocabularySet
  wordsLabel: string
  practiceLabel: string
  language: string
}) {
  const href = `/vocabulary/${encodeURIComponent(set.id)}`
  const hasPractice = set.words.length > 0

  return (
    <div className="border-fl-border bg-fl-surface hover:border-fl-border-2 hover:bg-fl-surface-2 flex h-full flex-col rounded-lg border transition-colors">
      <Link
        href={href}
        className="group block grow space-y-2 rounded-lg px-4 py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <TargetLanguageText
          as="p"
          languageCode={language}
          className="text-fl-fg group-hover:text-fl-fg-bright text-sm font-medium"
        >
          {set.topic}
        </TargetLanguageText>
        <p className="text-fl-muted-2 text-sm">{set.words.length} {wordsLabel}</p>
      </Link>
      {hasPractice && (
        <div className="px-4 pb-4">
          <Link
            href={`${href}?practice=1`}
            aria-label={`${practiceLabel} · ${set.topic}`}
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            {practiceLabel}
          </Link>
        </div>
      )}
    </div>
  )
}

function groupByUnit(sets: VocabularySet[]) {
  const units = new Map<string, VocabularySet[]>()
  for (const set of sets) {
    const existing = units.get(set.unit_ref)
    if (existing) existing.push(set)
    else units.set(set.unit_ref, [set])
  }
  return [...units].sort(([left], [right]) => left.localeCompare(right, undefined, { numeric: true }))
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function VocabularyIndexPage() {
  const t = useTranslations('vocabulary')
  const tCommon = useTranslations('common')
  const tNav = useTranslations('nav')
  const tPlan = useTranslations('plan')
  const activeLanguage = useLanguageStore((s) => s.activeLanguage)
  const language = activeLanguage?.code ?? 'en-GB'
  const [activeLevel, setActiveLevel] = useState<CEFRLevel | 'All'>('All')
  const [search, setSearch] = useState('')
  const [vocabSets, setVocabSets] = useState<VocabularySet[]>([])

  useEffect(() => {
    const controller = new AbortController()
    apiFetch(`/api/vocabulary?language=${encodeURIComponent(language)}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error()
        return response.json()
      })
      .then((data: { sets: VocabularySet[] }) => {
        if (!controller.signal.aborted) setVocabSets(data.sets)
      })
      .catch(() => {
        if (!controller.signal.aborted) setVocabSets([])
      })
    return () => controller.abort()
  }, [language])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return vocabSets.filter((s) => {
      const matchesLevel = activeLevel === 'All' || s.level === activeLevel
      const matchesSearch =
        !q || s.topic.toLowerCase().includes(q) || s.id.includes(q) ||
        s.words.some(({ word }) => word.toLowerCase().includes(q))
      return matchesLevel && matchesSearch
    })
  }, [vocabSets, activeLevel, search])

  const totalWords = vocabSets.reduce((acc, s) => acc + s.words.length, 0)
  const usedLevels = [...new Set(vocabSets.map((s) => s.level))] as CEFRLevel[]

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-8">
      {/* Header */}
      <div className="border-fl-border bg-fl-surface border rounded-xl">
        <div className="border-fl-border flex items-center gap-2 border-b px-6 py-4">
          <h1 className="text-fl-fg font-sans text-2xl font-semibold tracking-tight">
            {tNav('vocabulary')}
          </h1>
        </div>
        <div className="space-y-4 px-6 py-5">
          <p className="text-fl-muted-2 font-sans text-sm leading-relaxed">
            {vocabSets.length} {t('sets')} · {totalWords} {t('words')}
            {usedLevels.length > 0 && (
              <>
                {' · '}
                {usedLevels[0]} – {usedLevels[usedLevels.length - 1]}
              </>
            )}
          </p>
          {/* Search */}
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label={t('searchWords')}
            placeholder={t('searchWords')}
            className="bg-fl-bg border-fl-border text-fl-fg placeholder:text-fl-muted-3 focus:border-fl-border-2 w-full max-w-sm border px-4 py-2.5 font-sans text-sm transition-colors focus:outline-none rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background min-w-0"
          />
          {/* Level filter */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setActiveLevel('All')}
              className={`text-sm border px-3 py-1.5 font-sans transition-colors rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                activeLevel === 'All'
                  ? 'border-fl-fg text-fl-fg bg-fl-surface-2'
                  : 'border-fl-border text-fl-muted-3 hover:border-fl-border-2 hover:text-fl-fg'
              }`}
            >
              {t('all')}
            </button>
            {usedLevels.map((level) => (
              <button
                key={level}
                onClick={() =>
                  setActiveLevel(activeLevel === level ? 'All' : level)
                }
                className={`text-sm border px-3 py-1.5 font-sans transition-colors rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                  activeLevel === level
                    ? 'border-fl-fg text-fl-fg bg-fl-surface-2'
                    : 'border-fl-border text-fl-muted-3 hover:border-fl-border-2 hover:text-fl-fg'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Level sections */}
      {CEFR_LEVELS.map((level) => {
        const sets = filtered.filter((s) => s.level === level)
        if (!sets.length) return null
        return (
          <section key={level} className="space-y-3">
            <div className="flex items-center gap-3">
              <h2 className="text-fl-fg font-sans text-base font-bold">
                {level}
              </h2>
              <div className="bg-fl-border h-px flex-1" />
              <span className="text-sm text-fl-muted-3 font-sans">
                {sets.length} set{sets.length !== 1 ? 's' : ''} ·{' '}
                {sets.reduce((a, s) => a + s.words.length, 0)} {t('words')}
              </span>
            </div>
            {groupByUnit(sets).map(([unit, unitSets]) => {
              const number = unit.match(/-unit-(\d+)$/)?.[1]
              return (
                <section key={unit} className="space-y-2">
                  <h3 className="text-fl-fg text-sm font-medium">
                    {number ? `${tPlan('unitLabel')} ${number}` : unit}
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {unitSets.map((set) => (
                      <SetCard
                        key={set.id}
                        set={set}
                        wordsLabel={t('words')}
                        practiceLabel={t('practice.title')}
                        language={language}
                      />
                    ))}
                  </div>
                </section>
              )
            })}
          </section>
        )
      })}

      {filtered.length === 0 && (
        <div className="border-fl-border bg-fl-surface space-y-4 border px-6 py-10 text-center rounded-xl">
          <p className="text-fl-muted-3 font-sans text-sm">
            {t('noResults')}
          </p>
          {(search || activeLevel !== 'All') && (
            <button
              onClick={() => {
                setSearch('')
                setActiveLevel('All')
              }}
              className="text-sm border-fl-border text-fl-muted-3 hover:border-fl-border-2 hover:text-fl-fg border px-4 py-2 font-sans transition-colors rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              {tCommon('clearFilters')}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
