'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { apiFetch } from '@/lib/api'
import type { VocabularySet } from '@/data/types'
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
        className="group focus-visible:ring-ring focus-visible:ring-offset-background block grow space-y-2 rounded-lg px-4 py-4 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
      >
        <TargetLanguageText
          as="p"
          languageCode={language}
          className="text-fl-fg group-hover:text-fl-fg-bright text-sm font-medium"
        >
          {set.topic}
        </TargetLanguageText>
        <p className="text-fl-muted-2 text-sm">
          {set.words.length} {wordsLabel}
        </p>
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
  return [...units].sort(([left], [right]) =>
    left.localeCompare(right, undefined, { numeric: true })
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function VocabularyIndexPage() {
  const t = useTranslations('vocabulary')
  const [search, setSearch] = useState('')
  const [sets, setSets] = useState<VocabularySet[]>([])
  const [status, setStatus] = useState('Загружаем слова…')
  useEffect(() => {
    const controller = new AbortController()
    apiFetch('/api/vocabulary/level/A1?language=en-GB', {
      signal: controller.signal,
    })
      .then(async (r) => {
        if (!r.ok) throw Error()
        const data: { sets: VocabularySet[] } = await r.json()
        setSets(data.sets.filter((s) => s.id.startsWith('empower_a1_')))
        setStatus('')
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setStatus('Не удалось загрузить лексику. Обнови страницу.')
      })
    return () => controller.abort()
  }, [])
  const units = useMemo(() => {
    const q = search.toLowerCase().trim()
    return groupByUnit(
      sets.filter((s) =>
        [
          s.topic,
          'Unit ' + s.unit_ref.split('-').pop(),
          ...s.words.flatMap((w) => [w.word, w.translation_ru]),
        ]
          .join(' ')
          .toLowerCase()
          .includes(q)
      )
    )
  }, [search, sets])
  return (
    <div className="wordlist">
      <div className="between">
        <strong>Слова из уроков</strong>
        <small>
          {sets.length} тем · {sets.reduce((n, s) => n + s.words.length, 0)}{' '}
          слов и фраз
        </small>
      </div>
      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        aria-label="Поиск по лексике"
        placeholder="Слово, перевод или тема"
      />
      {status ||
        (!units.length && <p>Совпадений нет. Попробуй другое слово.</p>)}
      {units.map(([unit, items]) => {
        const n = unit.split('-').pop()
        return (
          <section key={unit}>
            <h3>
              <Link href={'/plan?unit=' + n}>Unit {n} →</Link>
            </h3>
            <div className="topics">
              {items.map((set) => (
                <SetCard
                  key={set.id}
                  set={set}
                  wordsLabel={t('words')}
                  practiceLabel={t('practice.title')}
                  language="en-GB"
                />
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
