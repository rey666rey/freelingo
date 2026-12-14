'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import {
  CheckCircle2,
  ArrowRight,
  RotateCcw,
  CircleDashed,
  Clock3,
} from 'lucide-react'
import { useLanguageStore } from '@/store/language'
import { useAuthStore } from '@/store/auth'
import {
  practiceKey,
  readResults,
  topicProgress,
  type Results,
} from '@/linger/vocabularyProgress'
import { apiFetch } from '@/lib/api'
import type { VocabularySet } from '@/data/types'
import { TargetLanguageText } from '@/components/TargetLanguageText'

function SetCard({
  set,
  progress,
}: {
  set: VocabularySet
  progress: ReturnType<typeof topicProgress>
}) {
  const href = '/vocabulary/' + encodeURIComponent(set.id)
  const { known, done, attempted } = progress
  const total = set.words.length
  const action = done ? 'Повторить' : attempted ? 'Продолжить' : 'Тренировать'
  const Icon = done ? CheckCircle2 : attempted ? Clock3 : CircleDashed
  const ActionIcon = done ? RotateCcw : ArrowRight
  return (
    <article
      className="lexCard"
      data-state={done ? 'done' : attempted ? 'active' : 'new'}
    >
      <Link href={href} className="lexInfo">
        <span className="lexState">
          <Icon size={16} aria-hidden />
          {done ? 'Пройдено' : attempted ? 'В процессе' : 'Не начато'}
        </span>
        <TargetLanguageText
          as="strong"
          languageCode="en-GB"
          className="lexTitle"
        >
          {set.topic}
        </TargetLanguageText>
        <span className="lexCount">
          Знаю {known} из {total}
        </span>
        <span className="lexTrack" aria-hidden>
          <span style={{ width: (total ? (100 * known) / total : 0) + '%' }} />
        </span>
      </Link>
      {total > 0 && (
        <Link
          href={href + '?practice=1' + (attempted && !done ? '&resume=1' : '')}
          aria-label={action + ' · ' + set.topic}
          className="lexAction"
        >
          {action}
          <ActionIcon size={16} aria-hidden />
        </Link>
      )}
    </article>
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
  const userId = useAuthStore((s) => s.user?.id)
  const planId = useLanguageStore(
    (s) => s.userLanguages.find((l) => l.target_language === 'en-GB')?.plan?.id
  )
  const key = practiceKey(JSON.stringify([userId, 'en-GB', planId]))
  const [saved, save] = useState<{ key: string; results: Results }>()
  useEffect(() => {
    if (userId == null) return
    const load = () => save({ key, results: readResults(key) })
    function sync(event: StorageEvent) {
      if (event.key === key || event.key === null) load()
    }
    load()
    window.addEventListener('storage', sync)
    window.addEventListener('pageshow', load)
    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener('pageshow', load)
    }
  }, [key, userId])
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
  const progress = useMemo(
    () =>
      Object.fromEntries(
        sets.map((set) => [
          set.id,
          topicProgress(set.words, saved?.key === key ? saved.results : {}),
        ])
      ),
    [sets, saved, key]
  )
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
          Пройдено {sets.filter((s) => progress[s.id].done).length} из{' '}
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
                <SetCard key={set.id} set={set} progress={progress[set.id]} />
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
