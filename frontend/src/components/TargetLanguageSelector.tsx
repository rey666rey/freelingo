'use client'

import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { TARGET_LANGUAGE_CATALOG } from '@/lib/target-languages'

interface Props {
  value: string
  onChange: (code: string) => void
  availableCodes: string[]
}

export default function TargetLanguageSelector({
  value,
  onChange,
  availableCodes,
}: Props) {
  const t = useTranslations('targetLanguages')

  const filtered = TARGET_LANGUAGE_CATALOG.filter((lang) =>
    availableCodes.includes(lang.code)
  ).sort((a, b) => t(a.code).localeCompare(t(b.code)))

  return (
    <div className="grid grid-cols-2 gap-2">
      {filtered.map((lang) => (
        <button
          key={lang.code}
          type="button"
          aria-pressed={value === lang.code}
          onClick={() => onChange(lang.code)}
          className={`flex items-center gap-2 border px-3 py-3 font-sans text-sm transition-colors rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
            value === lang.code
              ? 'border-fl-accent bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-hover-foreground active:bg-primary-hover active:text-primary-hover-foreground'
              : 'border-fl-border text-fl-muted-2 hover:border-fl-border-2 hover:text-fl-fg'
          }`}
        >
          <Image
            src={lang.flagPath}
            alt={lang.code}
            width={20}
            height={16}
            className="object-cover"
          />
          {t(lang.code)}
        </button>
      ))}
    </div>
  )
}
