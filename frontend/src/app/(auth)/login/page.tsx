'use client'

import { Suspense, useRef, useState, type FormEvent } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { Loader2 } from 'lucide-react'
import { withAuthCookieLock } from '@/lib/api'
import { useAuthStore } from '@/store/auth'

function LoginForm() {
  const t = useTranslations('auth.login')
  const tCommon = useTranslations('common')
  const router = useRouter()
  const searchParams = useSearchParams()
  const registered = searchParams.get('registered') === 'true'
  const setTokens = useAuthStore((s) => s.setTokens)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const submitting = useRef(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current) return

    setError('')
    const data = new FormData(event.currentTarget)
    const email = String(data.get('email') ?? '').trim()
    const password = String(data.get('password') ?? '')
    if (!email) {
      setError(t('emailRequired'))
      return
    }
    if (!password) {
      setError(t('passwordRequired'))
      return
    }

    submitting.current = true
    setLoading(true)
    try {
      await withAuthCookieLock(async () => {
        const response = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
          credentials: 'include',
        })
        if (!response.ok) {
          const body = await response.json().catch(() => ({}))
          if (Array.isArray(body.detail) && body.detail.some(
            (item: { loc?: string[] }) => item.loc?.includes('email')
          )) {
            throw new Error(t('invalidEmail'))
          }
          throw new Error(t(response.status === 401 ? 'error' : 'loginFailed'))
        }
        const { access_token: token } = await response.json()
        setTokens(token)
      })
      // The application shell loads the profile through the shared session flow.
      router.replace('/dashboard')
    } catch (error) {
      setError(error instanceof Error ? error.message : t('loginFailed'))
    } finally {
      submitting.current = false
      setLoading(false)
    }
  }

  return (
    <div className="bg-fl-bg flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Brand */}
        <div className="mb-10 flex flex-col items-center">
          <Image
            src="/logo.png"
            alt="FreeLingo"
            width={100}
            height={100}
            className="mb-4"
          />
          <h1 className="text-fl-fg font-code text-xl font-bold tracking-widest uppercase">
            FreeLingo
          </h1>
          <p className="text-sm text-fl-muted-2 mt-1 font-sans">
            {tCommon('tagline')}
          </p>
        </div>

        <div className="border-fl-border bg-fl-surface border p-8 rounded-xl">
          {/* Header */}
          <div className="border-fl-border mb-6 flex items-center gap-2 border-b pb-4">
            <span className="text-sm text-fl-muted-2">●</span>
            <span className="text-fl-muted-2 font-sans text-xs">
              {t('title')}
            </span>
          </div>

          {registered && (
            <div className="border-fl-border text-fl-muted-1 mb-5 border px-4 py-3 font-sans text-sm rounded-xl">
              ✓ {t('accountCreated')}
            </div>
          )}
          {error && (
            <div className="border-fl-error/40 text-fl-error mb-5 border px-4 py-3 font-sans text-sm rounded-xl">
              ✕ {error}
            </div>
          )}

          <form method="post" onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label htmlFor="login-email" className="text-fl-muted-2 mb-2 block font-sans text-sm">
                {t('email')}
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                enterKeyHint="go"
                autoComplete="username"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                className="bg-fl-bg border-fl-border text-fl-fg focus:border-fl-border-2 w-full border px-4 py-3 font-sans text-sm transition-colors focus:outline-none rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background min-w-0"
              />
            </div>
            <div>
              <label htmlFor="login-password" className="text-fl-muted-2 mb-2 block font-sans text-sm">
                {t('password')}
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  enterKeyHint="go"
                  autoComplete="current-password"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className="bg-fl-bg border-fl-border text-fl-fg focus:border-fl-border-2 w-full border px-4 py-3 pr-11 font-sans text-sm transition-colors focus:outline-none rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background min-w-0"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="text-fl-muted-2 hover:text-fl-muted-0 absolute inset-y-0 right-0 flex items-center px-3 transition-colors rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  aria-label={
                    showPassword ? t('hidePassword') : t('showPassword')
                  }
                >
                  {showPassword ? (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full py-3 font-sans text-sm font-bold transition-colors disabled:opacity-40 bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-hover-foreground active:bg-primary-hover active:text-primary-hover-foreground rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />
                  {t('signingIn')}
                </>
              ) : (
                t('submit')
              )}
            </button>
          </form>

          <p className="text-sm text-fl-muted-2 mt-6 text-center font-sans">
            {t('noAccount')}{' '}
            <Link
              href="/register"
              className="text-fl-muted-1 hover:text-fl-fg transition-colors rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              {t('register')}
            </Link>
          </p>
          <p className="text-sm text-fl-muted-2 mt-3 text-center font-sans">
            <Link
              href="/forgot-password"
              className="hover:text-fl-muted-2 transition-colors rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              {t('forgotPassword')}
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  )
}
