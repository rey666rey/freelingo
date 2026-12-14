'use client'

import { Suspense, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { apiFetch } from '@/lib/api'

function ResetPasswordContent() {
  const t = useTranslations('auth.resetPassword')
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get('token') ?? ''
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (password !== confirm) {
      setError(t('mismatch'))
      return
    }
    if (password.length < 8) {
      setError(t('tooShort'))
      return
    }
    setLoading(true)
    try {
      const res = await apiFetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, new_password: password }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.detail || t('error'))
      }
      setDone(true)
      setTimeout(() => router.push('/login'), 2000)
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
          {done ? (
            <p>{t('success')}</p>
          ) : (
            <form onSubmit={handleSubmit}>
              {!token && (
                <p role="alert" className="error">
                  {t('missingToken')}
                </p>
              )}
              <label>
                {t('newPassword')}
                <input
                  type="password"
                  placeholder={t('newPassword')}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                />
              </label>
              <label>
                {t('confirmPassword')}
                <input
                  type="password"
                  placeholder={t('confirmPassword')}
                  required
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  autoComplete="new-password"
                />
              </label>
              {error && (
                <p role="alert" className="error">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={loading || !token}
                className="btn primary"
              >
                {loading ? t('saving') : t('submit')}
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

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordContent />
    </Suspense>
  )
}
