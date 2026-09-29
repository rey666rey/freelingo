'use client'

import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'

interface Props {
  planId: number
  level: string
}

export default function LevelTestBanner({ planId, level }: Props) {
  const t = useTranslations('plan')
  const router = useRouter()

  return (
    <div className="border-fl-border bg-fl-surface mt-2 overflow-hidden rounded-xl border">
      <div className="border-fl-fg/20 flex items-center gap-2 border-b px-6 py-4">
        <span className="text-fl-label text-fl-fg font-sans">⊞</span>
        <span className="text-fl-label text-fl-fg font-sans">
          {t('levelComplete', { level })}
        </span>
      </div>
      <div className="space-y-4 p-6">
        <p className="text-fl-label text-fl-muted-1 font-sans leading-relaxed">
          {t('levelCompleteDesc', { level })}
        </p>
        <p className="text-fl-hint text-fl-muted-3 font-sans">
          {t('levelCompleteHint')}
        </p>
        <button
          onClick={() => router.push(`/assessment/level-test?plan=${planId}`)}
          className="bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-hover-foreground active:bg-primary-hover active:text-primary-hover-foreground rounded-lg px-6 py-3 font-sans text-sm font-medium transition-colors"
        >
          {t('beginLevelTest')} →
        </button>
      </div>
    </div>
  )
}
