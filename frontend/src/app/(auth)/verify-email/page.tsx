'use client'

import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { apiFetch } from '@/lib/api'

const VERIFY_TIMEOUT_MS = 15_000

function VerifyEmailContent() {
  const t = useTranslations('auth.verifyEmail')
  const tCommon = useTranslations('common')
  const searchParams = useSearchParams()
  const token = searchParams.get('token')
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const controllerRef = useRef<AbortController | null>(null)

  const verify = useCallback(() => {
    if (!token) {
      setStatus('error')
      return
    }

    setStatus('loading')

    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    const timeoutId = setTimeout(() => controller.abort(), VERIFY_TIMEOUT_MS)

    apiFetch(`/api/auth/verify-email?token=${encodeURIComponent(token)}`, {
      signal: controller.signal,
    })
      .then((res) => setStatus(res.ok ? 'success' : 'error'))
      .catch(() => {
        setStatus('error')
      })
      .finally(() => {
        clearTimeout(timeoutId)
        controllerRef.current = null
      })
  }, [token])

  useEffect(() => {
    verify()
    return () => {
      controllerRef.current?.abort()
    }
  }, [verify])

  return (
    <div className="welcome sky">
      <div className="wrap">
        <header>
          <Link href="/">
            <img src="/linger/logo.png" alt="Linger" />
          </Link>
          <Link href="/login">← {t('goToLogin')}</Link>
        </header>
        <div className="sheet">
          <h1>{t('title')}</h1>
          {status === 'loading' && <p>{tCommon('loading')}</p>}
          {status === 'success' && (
            <>
              <p>{t('success')}</p>
              <Link href="/login" className="btn primary">
                {t('goToLogin')}
              </Link>
            </>
          )}
          {status === 'error' && (
            <>
              <p role="alert" className="error">
                {t('error')}
              </p>
              <button onClick={verify} className="btn primary">
                {tCommon('retry')}
              </button>
              <Link href="/login" className="switch">
                {t('goToLogin')}
              </Link>
            </>
          )}
        </div>
      </div>
      <img className="clouds" src="/linger/clouds.svg" alt="" />
    </div>
  )
}

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmailContent />
    </Suspense>
  )
}
