'use client'

import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { TargetLanguageText } from '@/components/TargetLanguageText'
import { PageLoading } from '@/components/ui/page-loading'
import { Pagination } from '@/components/ui/pagination'
import { apiFetch } from '@/lib/api'
import { useLanguageStore } from '@/store/language'

interface DictionaryEntry {
  id: number
  word: string
  definition: string
  translation: string
  example_sentence: string
}

const inputClass =
  'border-fl-border bg-fl-bg text-fl-fg focus-visible:outline-ring min-w-0 rounded-lg border px-4 py-2.5 text-sm focus-visible:outline-2'
const buttonClass =
  'bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-hover-foreground rounded-lg px-4 py-2.5 text-sm font-medium disabled:opacity-50'

export default function DictionaryPage() {
  const language = useLanguageStore((state) => state.activeLanguage?.code)
  const t = useTranslations('common')
  return language ? <Dictionary key={language} language={language} /> : (
    <PageLoading label={t('loading')} />
  )
}

function Dictionary({ language }: { language: string }) {
  const t = useTranslations('dictionary')
  const tCommon = useTranslations('common')
  const tNav = useTranslations('nav')
  const tPlan = useTranslations('plan')
  const switching = useLanguageStore((state) => state.isSwitching)
  const level = useLanguageStore((state) =>
    state.userLanguages.find((item) => item.target_language === language)?.plan?.cefr_level
  )
  const [word, setWord] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [pages, setPages] = useState(1)
  const [entries, setEntries] = useState<DictionaryEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [noPlan, setNoPlan] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    if (switching) return
    const controller = new AbortController()
    setLoading(true)
    setLoadError(false)
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ page: String(page + 1), search: search.trim() })
        const response = await apiFetch(`/api/flashcards/vocabulary?${params}`, {
          signal: controller.signal,
        })
        if (controller.signal.aborted) return
        setNoPlan(response.status === 404)
        if (response.status === 404) return
        if (!response.ok) throw new Error()
        const result: { items: DictionaryEntry[]; pages: number } = await response.json()
        if (controller.signal.aborted) return
        setEntries(result.items)
        setPages(result.pages)
      } catch {
        if (!controller.signal.aborted) setLoadError(true)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }, 250)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [page, reload, search, switching])

  async function addWord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = word.trim()
    if (!value || saving || switching || noPlan) return
    setSaving(true)
    setSaveError(false)
    try {
      const response = await apiFetch('/api/flashcards/from-word', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ word: value, cefr_level: level ?? 'B1' }),
      })
      if (!response.ok) throw new Error()
      const entry: DictionaryEntry = await response.json()
      setWord('')
      setSearch(entry.word)
      setPage(0)
      setReload((value) => value + 1)
    } catch {
      setSaveError(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5 px-4 py-6 sm:px-8">
      <h1 className="text-fl-fg text-2xl font-semibold">{tNav('dictionary')}</h1>
      {noPlan ? (
        <p className="text-fl-muted-1 text-sm">
          {tPlan('noPlan')}{' '}
          <Link href="/assessment" className="text-fl-fg underline">
            {tNav('assessment')}
          </Link>
        </p>
      ) : (
        <form onSubmit={addWord} className="border-fl-border bg-fl-surface space-y-3 rounded-xl border p-5">
          <label htmlFor="dictionary-word" className="text-fl-fg block text-sm font-medium">
            {t('wordOrPhrase')}
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              id="dictionary-word"
              value={word}
              onChange={(event) => setWord(event.target.value)}
              maxLength={160}
              disabled={saving || switching}
              className={`${inputClass} flex-1`}
            />
            <button type="submit" disabled={!word.trim() || saving || switching || loading || loadError}
              className={buttonClass}
            >
              {saving ? tCommon('loading') : t('add')}
            </button>
          </div>
          {saveError && <p role="alert" className="text-fl-error text-sm">{tCommon('error')}</p>}
        </form>
      )}
      {!noPlan && (
        <>
          <input
            type="search"
            aria-label={t('search')}
            placeholder={t('search')}
            value={search}
            onChange={(event) => {
              setPage(0)
              setSearch(event.target.value)
            }}
            className={`${inputClass} w-full sm:max-w-sm`}
          />
          {loading || switching ? (
            <PageLoading fullScreen={false} label={tCommon('loading')} />
          ) : loadError ? (
            <div className="flex items-center gap-3" role="alert">
              <p className="text-fl-muted-1 text-sm">{tCommon('error')}</p>
              <button type="button" className={buttonClass} onClick={() => setReload((value) => value + 1)}>
                {tCommon('retry')}
              </button>
            </div>
          ) : entries.length === 0 ? (
            <p className="text-fl-muted-1 py-2 text-sm">{t(search.trim() ? 'noResults' : 'empty')}</p>
          ) : (
            <>
              <ul className="border-fl-border bg-fl-surface divide-fl-border divide-y rounded-xl border">
                {entries.map((entry) => (
                  <li key={entry.id} className="space-y-1 px-5 py-4">
                    <TargetLanguageText as="h2" languageCode={language} className="text-fl-fg font-medium">
                      {entry.word}
                    </TargetLanguageText>
                    <p className="text-fl-fg text-sm">{entry.translation}</p>
                    <TargetLanguageText as="p" languageCode={language} className="text-fl-muted-1 text-sm">
                      {entry.definition}
                    </TargetLanguageText>
                    <TargetLanguageText as="p" languageCode={language} className="text-fl-muted-1 text-sm italic">
                      {entry.example_sentence}
                    </TargetLanguageText>
                  </li>
                ))}
              </ul>
              <Pagination
                page={page}
                totalPages={pages}
                onPageChange={setPage}
                prevLabel={tCommon('back')}
                nextLabel={tCommon('next')}
              />
            </>
          )}
        </>
      )}
    </div>
  )
}
