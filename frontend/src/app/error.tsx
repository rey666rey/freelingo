'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { getLogger } from '@/lib/logger'

const errorLogger = getLogger('global-error')

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const t = useTranslations('error')

  useEffect(() => {
    errorLogger.error('Unhandled error', error)
  }, [error])

  return (
    <div className="welcome sky">
      <div className="wrap">
        <header>
          <Link href="/">
            <img src="/linger/logo.png" alt="Linger" />
          </Link>
          <a href="/dashboard">→ {t('dashboard')}</a>
        </header>
        <div className="sheet" style={{ textAlign: 'center' }}>
          <img
            src="/linger/cat1.svg"
            alt="Тигрокот"
            style={{ width: '110px', margin: '0 auto 14px' }}
          />
          <p style={{ fontWeight: 700, opacity: 0.7 }}>{t('label')}</p>
          <h1>{t('title')}</h1>
          <p>{t('body')}</p>
          {error.digest && (
            <p style={{ fontSize: '13px', opacity: 0.75, marginTop: '8px' }}>
              {t('digest')}: {error.digest}
            </p>
          )}
          <button onClick={reset} className="btn primary">
            {t('retry')}
          </button>
          <a href="/dashboard" className="switch">
            {t('dashboard')}
          </a>
        </div>
      </div>
      <img className="clouds" src="/linger/clouds.svg" alt="" />
    </div>
  )
}
