'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowRight, Check, ChevronDown } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { TargetLanguageText } from '@/components/TargetLanguageText'
import { cn } from '@/lib/utils'

export interface RoadmapUnit {
  id: string
  number: number
  title: string
  level?: string
  blocks: { id: string; label?: string; title?: string }[]
}

export interface AuthoredRoadmapLesson {
  id: number | null
  title: string
  unit_id?: string
  block_id?: string
  short_title?: string
  completed?: boolean
}

interface Props {
  units: RoadmapUnit[]
  lessons: AuthoredRoadmapLesson[]
  activeLessonId: number | null
  language: string
  level: string
}

export function AuthoredRoadmap({
  units,
  lessons,
  activeLessonId,
  language,
  level,
}: Props) {
  const t = useTranslations('plan')
  const tCommon = useTranslations('common')
  const [search, setSearch] = useState('')
  const query = search.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const matchingUnits = units.filter((unit) => {
    const text = `${t('unitLabel')} ${unit.number} ${unit.title} ${unit.level ?? level}`.toLowerCase()
    return query.every((term) => text.includes(term))
  })

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label={t('searchUnits')}
          placeholder={t('searchUnits')}
          className="border-fl-border bg-fl-bg text-fl-fg placeholder:text-fl-muted-3 focus-visible:outline-ring w-full max-w-sm rounded-lg border px-4 py-2.5 text-sm focus-visible:outline-2"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch('')}
            className="text-fl-muted-1 hover:text-fl-fg shrink-0 text-sm"
          >
            {tCommon('clearFilters')}
          </button>
        )}
      </div>
      {matchingUnits.length === 0 && (
        <p className="text-fl-muted-1 py-3 text-sm" role="status">{t('noMatchingUnits')}</p>
      )}
      {matchingUnits.map((unit) => {
        const unitLessons = lessons.filter((lesson) => lesson.unit_id === unit.id)
        const completedCount = unitLessons.filter((lesson) => lesson.completed).length
        return (
          <details
            key={unit.id}
            name="authored-roadmap"
            className="group border-fl-border bg-fl-surface overflow-hidden rounded-xl border"
          >
            <summary className="hover:bg-fl-surface-2 focus-visible:outline-ring flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 px-5 py-4 focus-visible:-outline-offset-2 [&::-webkit-details-marker]:hidden sm:px-6">
              <span className="text-fl-fg font-sans text-base font-medium">
                {t('unitLabel')} {unit.number} ·{' '}
                <TargetLanguageText languageCode={language}>{unit.title}</TargetLanguageText>
              </span>
              <span className="text-fl-muted-1 flex items-center gap-3 text-sm">
                <span className="text-fl-muted-2">{unit.level ?? level}</span>
                {t('completed')} {completedCount}/{unitLessons.length}
                <ChevronDown className="size-4 shrink-0 group-open:rotate-180" aria-hidden="true" />
              </span>
            </summary>
            <div className="border-fl-border divide-fl-border divide-y border-t">
              {unit.blocks.map((block) => (
                <div key={block.id} className="px-5 py-4 sm:px-6">
                  <h3 className="text-fl-fg flex flex-wrap items-baseline gap-x-3 font-sans text-sm font-medium">
                    <span className="text-fl-muted-1">{block.label ?? t('lessonTypes.review')}</span>
                    {block.title && (
                      <TargetLanguageText languageCode={language}>{block.title}</TargetLanguageText>
                    )}
                  </h3>
                  <ul className="mt-2 space-y-1">
                    {unitLessons.filter((lesson) => lesson.block_id === block.id).map((lesson) => {
                      const isCurrent = lesson.id !== null && lesson.id === activeLessonId && !lesson.completed
                      const row = (
                        <>
                          <TargetLanguageText languageCode={language} className="min-w-0 flex-1">
                            {lesson.short_title ?? lesson.title}
                          </TargetLanguageText>
                          {lesson.completed ? (
                            <span className="text-fl-success flex shrink-0 items-center gap-1 text-xs">
                              <Check className="size-4" aria-hidden="true" />{t('completed')}
                            </span>
                          ) : isCurrent ? (
                            <span className="flex shrink-0 items-center gap-1 text-xs">
                              {t('resume')} <ArrowRight className="size-4" aria-hidden="true" />
                            </span>
                          ) : lesson.id != null && (
                            <ArrowRight className="text-fl-muted-2 size-4 shrink-0" aria-hidden="true" />
                          )}
                        </>
                      )
                      const className = cn(
                        'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm',
                        isCurrent
                          ? 'bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-hover-foreground active:bg-primary-hover active:text-primary-hover-foreground'
                          : 'text-fl-muted-1 hover:text-fl-fg hover:bg-fl-bg'
                      )
                      return (
                        <li key={lesson.title}>
                          {lesson.id == null ? (
                            <div className="text-fl-muted-2 px-3 py-2.5 text-sm">
                              {lesson.short_title ?? lesson.title}
                            </div>
                          ) : (
                            <Link
                              href={`/lesson/${lesson.id}`}
                              aria-current={isCurrent ? 'step' : undefined}
                              className={className}
                            >
                              {row}
                            </Link>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </details>
        )
      })}
    </div>
  )
}
