'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'

export default function BillingCanceledPage() {
  const t = useTranslations('billing')

  return (
    <div className="bg-fl-bg flex min-h-screen items-center justify-center px-4">
      <div className="border-fl-border bg-fl-surface w-full max-w-sm space-y-5 border p-8 text-center rounded-xl">
        <div className="text-fl-muted-2 text-2xl">△</div>
        <p className="text-sm text-fl-muted-2 font-sans">
          {t('canceledLabel')}
        </p>
        <h1 className="text-fl-fg font-sans text-2xl font-semibold tracking-tight">
          {t('canceledTitle')}
        </h1>
        <p className="text-fl-muted-1 font-sans text-sm leading-relaxed">
          {t('canceledDesc')}
        </p>
        <div className="flex flex-col gap-2">
          <Link
            href="/dashboard"
            className="block py-3 font-sans text-sm font-bold transition-colors bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-hover-foreground active:bg-primary-hover active:text-primary-hover-foreground rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            {t('canceledCtaDashboard')}
          </Link>
          <Link
            href="/settings"
            className="border-fl-border text-fl-muted-1 hover:text-fl-fg hover:border-fl-border-2 block border py-3 font-sans text-sm transition-colors rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            {t('canceledCtaSettings')}
          </Link>
        </div>
        <p className="text-sm text-fl-muted-3 font-sans">
          {t('canceledNoCharge')}
        </p>
      </div>
    </div>
  )
}
