'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { apiFetch } from '@/lib/api'

export default function ForgotPasswordPage() {
  const t = useTranslations('auth.forgotPassword')
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await apiFetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      if (!res.ok) throw new Error(t('error'))
      setSent(true)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('error'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="welcome sky">
      <div className="wrap">
        <header>
          <Link href="/">
            <img src="/linger/logo.png" alt="Linger" />
          </Link>
          <Link href="/login">← {t('backToLogin')}</Link>
        </header>
        <div className="sheet">
          <h1>{t('title')}</h1>
          {sent ? (
            <>
              <p>{t('sent')}</p>
              <Link href="/login" className="btn primary">
                {t('backToLogin')}
              </Link>
            </>
          ) : (
            <form onSubmit={handleSubmit}>
              <p>{t('description')}</p>
              <label>
                {t('emailPlaceholder')}
                <input
                  type="email"
                  placeholder={t('emailPlaceholder')}
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                />
              </label>
              {error && (
                <p role="alert" className="error">
                  {error}
                </p>
              )}
              <button type="submit" disabled={loading} className="btn primary">
                {loading ? t('sending') : t('submit')}
              </button>
              <Link href="/login" className="switch">
                {t('backToLogin')}
              </Link>
            </form>
          )}
        </div>
      </div>
      <img className="clouds" src="/linger/clouds.svg" alt="" />
    </div>
  )
}
