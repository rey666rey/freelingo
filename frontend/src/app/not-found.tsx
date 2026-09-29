import Link from 'next/link'
import { getTranslations } from 'next-intl/server'

export default async function NotFound() {
  const t = await getTranslations('notFound')

  return (
    <div className="bg-fl-bg flex min-h-screen items-center justify-center p-6">
      <div className="border-fl-border bg-fl-surface w-full max-w-md border rounded-xl">
        {/* Header */}
        <div className="border-fl-border flex items-center gap-3 border-b px-8 py-6">
          <span className="text-fl-muted-2 font-sans text-sm">●</span>
          <span className="text-fl-muted-2 font-code text-xs tracking-widest uppercase">
            FreeLingo
          </span>
        </div>

        {/* Body */}
        <div className="space-y-6 px-8 py-8">
          <div className="space-y-1">
            <p className="text-sm text-fl-muted-2 font-sans">
              404
            </p>
            <h1 className="text-fl-fg font-sans text-xl tracking-tight font-semibold">
              {t('title')}
            </h1>
          </div>

          <p className="text-fl-fg-2 font-sans text-sm leading-relaxed">
            {t('body')}
          </p>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <Link
              href="/dashboard"
              className="flex-1 px-6 py-3 text-center font-sans text-sm transition-colors bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-hover-foreground rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              {t('dashboard')}
            </Link>
            <Link
              href="/"
              className="border-fl-border text-fl-fg-2 hover:bg-fl-surface-2 flex-1 border px-6 py-3 text-center font-sans text-sm transition-colors rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              {t('home')}
            </Link>
          </div>
        </div>

        {/* Footer */}
        <div className="border-fl-border border-t px-8 py-4">
          <p className="text-sm text-fl-muted-2 text-center font-sans">
            &copy; FreeLingo
          </p>
        </div>
      </div>
    </div>
  )
}
