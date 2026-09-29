'use client'

import { useId, type ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import { Check, Circle, SquarePlus } from 'lucide-react'
import type { RoadmapLessonAction } from '@/lib/plan-roadmap'

interface UnitStatus {
  completed: boolean
  active: boolean
  locked: boolean
  isLevelTest: boolean
}

interface Props {
  title: string
  index: number
  lessonCount: number
  grammarCount: number
  competency: number // 0–1, completion ratio
  status: UnitStatus
  onClick: () => void
  /** When provided and status.active, a lesson CTA is rendered on the card. */
  onStartLesson?: () => void
  lessonAction?: Exclude<RoadmapLessonAction, 'review'>
}

function StatusIcon({
  status,
  id,
}: {
  status: UnitStatus
  id: string
}): ReactNode {
  const t = useTranslations('plan')
  const { label, Icon, className } = status.isLevelTest
    ? {
        label: 'levelTestLabel',
        Icon: SquarePlus,
        className: 'text-fl-muted-1 size-4',
      }
    : status.completed
      ? { label: 'completed', Icon: Check, className: 'text-fl-fg size-4' }
      : status.active
        ? {
            label: 'currentUnit',
            Icon: Circle,
            className:
              'text-fl-fg size-2 animate-pulse fill-current motion-reduce:animate-none',
          }
        : status.locked
          ? {
              label: 'unitLocked',
              Icon: Circle,
              className: 'text-muted-foreground size-4',
            }
          : {
              label: 'unitAvailable',
              Icon: Circle,
              className: 'text-fl-muted-2 size-2',
            }

  return (
    <span
      id={id}
      role="img"
      aria-label={t(label)}
      className="inline-flex w-4 shrink-0 items-center justify-center"
    >
      <Icon className={className} aria-hidden="true" />
    </span>
  )
}

export default function UnitCard({
  title,
  index,
  lessonCount,
  grammarCount,
  competency,
  status,
  onClick,
  onStartLesson,
  lessonAction = 'start',
}: Props) {
  const t = useTranslations('plan')
  const tCommon = useTranslations('common')
  const statusId = useId()
  const barWidth = Math.round(competency * 100)

  return (
    <div
      className={`w-full overflow-hidden rounded-xl border transition-colors ${
        status.locked
          ? 'border-fl-border bg-fl-surface-2'
          : status.active
            ? 'border-fl-fg bg-fl-surface'
            : 'border-fl-border bg-fl-surface'
      }`}
    >
      {/* Clickable card header — opens drawer */}
      <button
        onClick={onClick}
        disabled={status.locked}
        className={`group focus-visible:outline-fl-fg w-full rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 ${
          status.locked
            ? 'cursor-default'
            : status.active
              ? 'hover:bg-fl-surface-2'
              : 'hover:border-fl-border-2'
        }`}
        aria-label={t('unitAriaLabel', { index: index + 1, title })}
        aria-describedby={statusId}
      >
        {/* Top bar: status + index + title */}
        <div className="flex items-center gap-3 px-4 py-3">
          <StatusIcon status={status} id={statusId} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-fl-hint text-fl-muted-3 shrink-0 font-sans">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span
                className={`font-sans text-sm font-medium break-words ${
                  status.locked
                    ? 'text-muted-foreground'
                    : 'text-fl-fg-2 group-hover:text-fl-fg'
                }`}
              >
                {title}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
              {status.active && !status.isLevelTest && (
                <span className="text-fl-hint text-fl-accent border-fl-accent/30 rounded-md border px-1.5 py-0.5 font-sans">
                  {t('currentUnit')}
                </span>
              )}
              <span className="text-fl-caption text-fl-muted-1 font-sans">
                {t('nLessons', { count: lessonCount })}
              </span>
              {grammarCount > 0 && (
                <span className="text-fl-caption text-fl-muted-1 font-sans">
                  {t('nGrammar', { count: grammarCount })}
                </span>
              )}
              {status.isLevelTest && (
                <span className="text-fl-hint text-fl-muted-2 border-fl-border rounded-md border px-1.5 py-0.5 font-sans">
                  {t('levelTestLabel')}
                </span>
              )}
            </div>
          </div>
          {!status.locked && (
            <span className="text-fl-caption text-fl-muted-1 shrink-0 font-sans">
              {barWidth}%
            </span>
          )}
        </div>

        {/* Progress bar */}
        {!status.locked && (
          <div className="bg-fl-border h-1">
            <div
              className="bg-fl-fg h-full transition-[width] duration-300 motion-reduce:transition-none"
              style={{ width: `${barWidth}%` }}
            />
          </div>
        )}
      </button>

      {/* Lesson CTA — only shown on the active unit when a lesson is ready */}
      {status.active && onStartLesson && (
        <div className="border-fl-fg/30 flex justify-end border-t px-4 py-2.5">
          <button
            onClick={onStartLesson}
            className="bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-hover-foreground active:bg-primary-hover active:text-primary-hover-foreground focus-visible:outline-fl-fg rounded-lg px-4 py-2 font-sans text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {lessonAction === 'continue' ? t('resume') : tCommon('start')} →
          </button>
        </div>
      )}
    </div>
  )
}
