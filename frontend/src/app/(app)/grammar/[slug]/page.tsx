'use client'

import { useState, useEffect, useCallback } from 'react'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { use } from 'react'
import { useTranslations } from 'next-intl'
import {
  getGrammarNativeHelp,
  getGrammarTopics,
  type GrammarNativeHelp,
  type GrammarTopic,
} from '@/data/grammar'
import { TargetLanguageText } from '@/components/TargetLanguageText'
import { useAuthStore } from '@/store/auth'
import { useLanguageStore } from '@/store/language'
import { PageLoading } from '@/components/ui/page-loading'

function renderExplanation(text: string) {
  const lines = text.split('\n')
  return lines.map((line, i) => {
    if (line.startsWith('- ')) {
      return (
        <li
          key={i}
          className="text-fl-muted-1 font-sans text-base leading-relaxed"
        >
          <span className="text-fl-muted-3 mr-2">{'\u00b7'}</span>
          <RichText text={line.slice(2)} />
        </li>
      )
    }
    if (line.trim() === '') return null
    if (line.startsWith('|')) {
      return (
        <tr key={i}>
          {line
            .split('|')
            .filter(Boolean)
            .map((cell, ci) => (
              <td
                key={ci}
                className="text-sm text-fl-muted-1 border-fl-border border px-3 py-1.5 font-sans"
              >
                <RichText text={cell.trim()} />
              </td>
            ))}
        </tr>
      )
    }
    return (
      <p
        key={i}
        className="text-fl-muted-1 font-sans text-base leading-relaxed"
      >
        <RichText text={line} />
      </p>
    )
  })
}

function RichText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/)
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return (
            <strong key={i} className="text-fl-fg font-bold">
              {part.slice(2, -2)}
            </strong>
          )
        }
        if (part.startsWith('`') && part.endsWith('`')) {
          return (
            <code key={i} className="bg-fl-surface-2 text-fl-fg font-code px-1">
              {part.slice(1, -1)}
            </code>
          )
        }
        return <span key={i}>{part}</span>
      })}
    </>
  )
}

export default function GrammarDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const t = useTranslations('grammar')
  const tCommon = useTranslations('common')
  const tNav = useTranslations('nav')
  const tTargetLang = useTranslations('targetLanguages')
  const activeLanguage = useLanguageStore((s) => s.activeLanguage)
  const user = useAuthStore((s) => s.user)
  const nativeLanguageName = user?.native_language
    ? tTargetLang(user.native_language)
    : ''
  const { slug } = use(params)

  const [topics, setTopics] = useState<GrammarTopic[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [nativeHelpOpen, setNativeHelpOpen] = useState(false)
  const [nativeHelp, setNativeHelp] = useState<GrammarNativeHelp | null>(null)
  const [loadingNativeHelp, setLoadingNativeHelp] = useState(false)
  const [nativeHelpError, setNativeHelpError] = useState(false)

  const topic = topics.find((t) => t.slug === slug)
  const targetLanguageCode = activeLanguage?.code ?? 'en-GB'

  const fetchTopics = useCallback(async (lang: string) => {
    setLoading(true)
    setLoadError(false)
    try {
      const data = await getGrammarTopics(lang)
      setTopics(data)
    } catch {
      setLoadError(true)
      setTopics([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchTopics(targetLanguageCode)
  }, [targetLanguageCode, fetchTopics])

  useEffect(() => {
    if (!topic) return
    setNativeHelp(null)
    setNativeHelpError(false)
    setNativeHelpOpen(topic.level === 'A1' || topic.level === 'A2')
    // eslint-disable-next-line react-hooks/exhaustive-deps -- topic?.slug and topic?.level avoid unnecessary runs; topic object identity changes every render
  }, [topic?.slug, topic?.level, targetLanguageCode])

  const generateNativeHelp = useCallback(async () => {
    if (!topic || loadingNativeHelp) return
    setLoadingNativeHelp(true)
    setNativeHelpError(false)
    try {
      const help = await getGrammarNativeHelp(topic.slug, targetLanguageCode)
      if (help) {
        setNativeHelp(help)
      } else {
        setNativeHelpError(true)
      }
    } catch {
      setNativeHelpError(true)
    } finally {
      setLoadingNativeHelp(false)
    }
  }, [loadingNativeHelp, targetLanguageCode, topic])

  useEffect(() => {
    if (nativeHelpOpen && topic && !nativeHelp && !loadingNativeHelp) {
      generateNativeHelp()
    }
  }, [generateNativeHelp, loadingNativeHelp, nativeHelp, nativeHelpOpen, topic])

  if (loading) {
    return <PageLoading />
  }

  if (loadError) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <p className="text-fl-muted-2 font-sans text-sm">{tCommon('error')}</p>
        <button
          onClick={() => fetchTopics(targetLanguageCode)}
          className="text-fl-accent font-sans text-sm underline rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          {tCommon('retry')}
        </button>
      </div>
    )
  }

  if (!topic) notFound()

  const hasTable = topic.explanation.includes('|')
  const explanationLines = topic.explanation.split('\n')
  const hasList = explanationLines.some((l) => l.startsWith('- '))

  const relatedTopics = topic.related
    .map((s) => topics.find((t) => t.slug === s))
    .filter(Boolean)

  return (
    <div className="mx-auto max-w-4xl space-y-4 p-6">
      <nav className="text-sm text-fl-muted-3 flex items-center gap-2 font-sans">
        <Link
          href="/grammar"
          className="hover:text-fl-fg transition-colors rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          {tNav('grammar')}
        </Link>
        <span>{'\u203a'}</span>
        <span className="text-fl-muted-2">
          {topic.level}
        </span>
        <span>{'\u203a'}</span>
        <span className="text-fl-fg">{topic.title}</span>
      </nav>

      <div className="border-fl-border bg-fl-surface border rounded-xl">
        <div className="border-fl-border flex items-center gap-2 border-b px-6 py-4">
          <span className="text-sm text-fl-muted-3">{'\u25cf'}</span>
          <span className="text-sm text-fl-muted-2 font-sans">
            {t('backToGrammar')}
          </span>
        </div>
        <div className="space-y-3 px-6 py-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="border-fl-border text-sm text-fl-muted-3 border px-2 py-0.5 font-sans rounded-md">
              {topic.level}
            </span>
            <span className="border-fl-border text-sm text-fl-muted-3 border px-2 py-0.5 font-sans rounded-md">
              {topic.category}
            </span>
          </div>
          <h1 className="text-fl-fg font-sans text-xl font-semibold tracking-tight">
            {topic.title}
          </h1>
          <p className="text-fl-muted-1 max-w-[70ch] font-sans text-sm leading-relaxed">
            {topic.summary}
          </p>
          {topic.structure && (
            <div className="border-fl-border bg-fl-bg border px-4 py-3 rounded-xl">
              <p className="text-sm text-fl-muted-3 mb-1 font-sans">
                {t('structure')}
              </p>
              <p className="text-fl-fg font-sans text-sm leading-relaxed">
                {topic.structure}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="border-fl-border bg-fl-surface border rounded-xl">
        <div className="border-fl-border flex items-center gap-2 border-b px-6 py-4">
          <span className="text-sm text-fl-muted-2 font-sans">
            {t('explanation')}
          </span>
        </div>
        <div className="space-y-2 px-6 py-5">
          {hasTable ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <tbody>{renderExplanation(topic.explanation)}</tbody>
              </table>
            </div>
          ) : hasList ? (
            <ul className="max-w-[70ch] space-y-1">
              {renderExplanation(topic.explanation)}
            </ul>
          ) : (
            <div className="max-w-[70ch] space-y-2">
              {renderExplanation(topic.explanation)}
            </div>
          )}
        </div>
      </div>

      {nativeLanguageName && (
        <div className="border-fl-border bg-fl-surface border rounded-xl">
          <button
            type="button"
            onClick={() => setNativeHelpOpen((open) => !open)}
            className="border-fl-border text-sm text-fl-muted-2 hover:text-fl-fg flex w-full items-center justify-between border-b px-6 py-4 font-sans transition-colors rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            aria-expanded={nativeHelpOpen}
          >
            <span>
              {tCommon('nativeHelpTitle', { language: nativeLanguageName })}
            </span>
            <span>{nativeHelpOpen ? '−' : '+'}</span>
          </button>
          {nativeHelpOpen && (
            <div className="space-y-4 px-6 py-5">
              {loadingNativeHelp ? (
                <p className="text-fl-muted-3 font-sans text-sm">
                  {tCommon('nativeHelpLoading', {
                    language: nativeLanguageName,
                  })}
                </p>
              ) : nativeHelp ? (
                <>
                  <div className="space-y-2">
                    <p className="text-fl-muted-1 max-w-[70ch] text-base leading-relaxed">
                      {nativeHelp.summary}
                    </p>
                    <p className="text-fl-muted-1 max-w-[70ch] text-base leading-relaxed">
                      {nativeHelp.explanation}
                    </p>
                  </div>

                  {nativeHelp.key_points.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-sm text-fl-muted-3 font-sans">
                        {tCommon('nativeHelpKeyPoints')}
                      </p>
                      <ul className="space-y-1">
                        {nativeHelp.key_points.map((point, i) => (
                          <li
                            key={i}
                            className="text-fl-muted-1 max-w-[70ch] text-sm leading-relaxed"
                          >
                            <span className="text-fl-muted-3 mr-2">·</span>
                            {point}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {nativeHelp.examples.length > 0 && (
                    <div className="border-fl-border space-y-2 border-t pt-3">
                      <p className="text-sm text-fl-muted-3 font-sans">
                        {t('examples')}
                      </p>
                      {nativeHelp.examples.map((ex, i) => (
                        <div key={i} className="space-y-0.5">
                          <TargetLanguageText
                            languageCode={targetLanguageCode}
                            className="text-fl-muted-1 text-sm italic"
                          >
                            {ex.sentence}
                          </TargetLanguageText>
                          <p className="text-fl-muted-1 text-sm leading-relaxed">
                            {ex.note}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {nativeHelp.common_traps.length > 0 && (
                    <div className="border-fl-border space-y-2 border-t pt-3">
                      <p className="text-sm text-fl-muted-3 font-sans">
                        {tCommon('nativeHelpCommonTraps')}
                      </p>
                      {nativeHelp.common_traps.map((trap, i) => (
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

                  {nativeHelp.mini_glossary.length > 0 && (
                    <div className="border-fl-border space-y-2 border-t pt-3">
                      <p className="text-sm text-fl-muted-3 font-sans">
                        {tCommon('nativeHelpMiniGlossary')}
                      </p>
                      {nativeHelp.mini_glossary.map((item, i) => (
                        <div key={i}>
                          <TargetLanguageText
                            languageCode={targetLanguageCode}
                            className="text-fl-muted-1 text-sm font-bold"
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
                </>
              ) : (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={generateNativeHelp}
                    className="text-fl-muted-3 hover:text-fl-fg font-sans text-sm transition-colors rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  >
                    {nativeHelpError
                      ? tCommon('retry')
                      : tCommon('nativeHelpShow', {
                          language: nativeLanguageName,
                        })}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {topic.rules.length > 0 && (
        <div className="border-fl-border bg-fl-surface border rounded-xl">
          <div className="border-fl-border flex items-center gap-2 border-b px-6 py-4">
            <span className="text-sm text-fl-muted-2 font-sans">
              {t('keyRules')}
            </span>
          </div>
          <ul className="space-y-2 px-6 py-5">
            {topic.rules.map((rule, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-sm text-fl-muted-3 mt-0.5 shrink-0 font-sans">
                  {i + 1}.
                </span>
                <p className="text-fl-muted-1 max-w-[70ch] font-sans text-sm leading-relaxed">
                  {rule}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {topic.examples.length > 0 && (
        <div className="border-fl-border bg-fl-surface border rounded-xl">
          <div className="border-fl-border flex items-center gap-2 border-b px-6 py-4">
            <span className="text-sm text-fl-muted-2 font-sans">
              {t('examples')}
            </span>
          </div>
          <div className="space-y-3 px-6 py-5">
            {topic.examples.map((ex, i) => (
              <div
                key={i}
                className="border-fl-border bg-fl-bg space-y-1 rounded-lg border px-4 py-3"
              >
                <p className="text-fl-fg font-sans text-base leading-relaxed">
                  {ex.text}
                </p>
                {ex.note && (
                  <p className="text-fl-muted-1 font-sans text-sm leading-relaxed italic">
                    {ex.note}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {topic.common_mistakes.length > 0 && (
        <div className="border-fl-border bg-fl-surface border rounded-xl">
          <div className="border-fl-border flex items-center gap-2 border-b px-6 py-4">
            <span className="text-sm text-fl-muted-2 font-sans">
              {t('commonMistakes')}
            </span>
          </div>
          <div className="space-y-4 px-6 py-5">
            {topic.common_mistakes.map((m, i) => (
              <div key={i} className="space-y-1.5">
                {m.wrong && (
                  <div className="flex items-start gap-2">
                    <span className="text-sm shrink-0 font-sans text-red-500">
                      {'\u2717'}
                    </span>
                    <p className="text-fl-muted-1 font-sans text-sm leading-relaxed line-through">
                      {m.wrong}
                    </p>
                  </div>
                )}
                {m.correct && (
                  <div className="flex items-start gap-2">
                    <span className="text-sm shrink-0 font-sans text-green-500">
                      {'\u2713'}
                    </span>
                    <p className="text-fl-fg font-sans text-sm leading-relaxed">
                      {m.correct}
                    </p>
                  </div>
                )}
                {m.note && (
                  <p className="text-fl-muted-1 max-w-[70ch] pl-5 font-sans text-sm leading-relaxed">
                    {m.note}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {relatedTopics.length > 0 && (
        <div className="border-fl-border bg-fl-surface border rounded-xl">
          <div className="border-fl-border flex items-center gap-2 border-b px-6 py-4">
            <span className="text-sm text-fl-muted-2 font-sans">
              {t('relatedTopics')}
            </span>
          </div>
          <div className="flex flex-wrap gap-2 px-6 py-5">
            {relatedTopics.map(
              (rt) =>
                rt && (
                  <Link
                    key={rt.slug}
                    href={`/grammar/${rt.slug}`}
                    className="border-fl-border text-sm text-fl-muted-2 hover:border-fl-border-2 hover:text-fl-fg border px-3 py-2 font-sans transition-colors rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  >
                    {'\u25cf'} {rt.title}
                    <span className="text-fl-muted-2 ml-2">{rt.level}</span>
                  </Link>
                )
            )}
          </div>
        </div>
      )}

      <Link
        href="/grammar"
        className="text-sm text-fl-muted-2 hover:text-fl-fg inline-block font-sans transition-colors rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        {'\u2190'} {t('backLink')}
      </Link>
    </div>
  )
}
