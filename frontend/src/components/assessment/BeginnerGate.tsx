'use client'

import { useTranslations } from 'next-intl'

interface Props {
  onBeginner: () => void
  onHasExperience: () => void
  languageCode: string
}

export default function BeginnerGate({
  onBeginner,
  onHasExperience,
  languageCode,
}: Props) {
  const t = useTranslations('assessment')
  const tLang = useTranslations('targetLanguages')

  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6">
      <div className="border-fl-border bg-fl-surface w-full max-w-md border rounded-xl">
        <div className="border-fl-border flex items-center gap-2 border-b px-6 py-4">
          <span className="text-sm text-fl-muted-3">●</span>
          <span className="text-sm text-fl-muted-2 font-sans">
            {t('step1')}
          </span>
        </div>
        <div className="space-y-6 p-8">
          <div className="space-y-2 text-center">
            <p className="text-fl-body text-fl-fg font-sans">
              {t('studiedBefore', { language: tLang(languageCode) })}
            </p>
            <p className="text-sm text-fl-muted-3 font-sans">
              {t('studiedBeforeHint')}
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <button
              onClick={onBeginner}
              className="border-fl-border text-fl-muted-2 hover:border-fl-border-2 hover:text-fl-fg w-full border px-5 py-4 text-left font-sans text-sm transition-colors rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <span className="text-fl-muted-3 mr-3">○</span>
              {t('beginnerOption')}
              <span className="text-xs text-fl-muted-3 mt-1 ml-6 block normal-case">
                {t('beginnerOptionHint')}
              </span>
            </button>
            <button
              onClick={onHasExperience}
              className="w-full px-5 py-4 text-left font-sans text-sm font-bold transition-colors bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-hover-foreground rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <span className="mr-3">●</span>
              {t('hasExperienceOption')}
              <span className="text-xs mt-1 ml-6 block font-normal normal-case opacity-70">
                {t('hasExperienceOptionHint')}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
