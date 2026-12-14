'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { useAuthStore } from '@/store/auth'

async function sign(
  login: boolean,
  body: Record<string, string>,
  next = '/dashboard'
) {
  const res = await fetch('/api/auth/' + (login ? 'login' : 'register'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const detail = (await res.json().catch(() => ({}))).detail
    throw Error(
      res.status === 429
        ? 'Слишком много попыток. Попробуй чуть позже.'
        : res.status === 409
          ? 'Эта почта или имя уже заняты.'
          : login
            ? 'Проверь почту и пароль.'
            : typeof detail === 'string'
              ? detail
              : 'Проверь имя и сложность пароля.'
    )
  }
  useAuthStore.getState().setTokens((await res.json()).access_token)
  window.location.assign(next)
}

export function Guest({ cafe = false }: { cafe?: boolean }) {
  const [state, set] = useState('')

  async function run() {
    set('Открываем…')
    try {
      const id = crypto.randomUUID().replaceAll('-', '')
      await sign(
        false,
        {
          username: 'guest' + id.slice(0, 12),
          email: 'guest' + id + '@example.com',
          password: 'Lg!1' + id.slice(0, 19),
          native_language: 'ru',
          target_language: 'en-GB',
          display_name: 'Гость',
        },
        cafe ? '/plan?unit=3&block=3c&start=1' : '/dashboard'
      )
    } catch (e) {
      set((e as Error).message)
    }
  }

  return (
    <div>
      <button
        className={cafe ? 'btn primary' : 'softLink'}
        disabled={!!state && state === 'Открываем…'}
        onClick={run}
      >
        {cafe ? 'Попробовать урок 3C' : 'Войти как гость'}{' '}
        <ArrowRight size={18} />
      </button>
      {state && <div role="status">{state}</div>}
    </div>
  )
}

export default function Auth({ login = false, closed = false }: { login?: boolean; closed?: boolean }) {
  const [busy, setBusy] = useState(false)
  const [error, set] = useState('')

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    set('')
    const body = Object.fromEntries(new FormData(e.currentTarget)) as Record<
      string,
      string
    >
    try {
      await sign(
        login,
        login
          ? body
          : { ...body, native_language: 'ru', target_language: 'en-GB' }
      )
    } catch (e) {
      set((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <div className="welcome sky">
      <div className="wrap">
        <header>
          <Link href="/">
            <img src="/linger/logo.png" alt="Linger" />
          </Link>
          <Link href="/">← На главную</Link>
        </header>
        <form className="sheet" onSubmit={submit}>
          <h1>{login ? 'С возвращением!' : 'Начнём учиться?'}</h1>
          <p>Empower · Британский английский A1</p>
          <br />
          {!login && (
            <label>
              Имя пользователя
              <input
                name="username"
                required
                minLength={3}
                maxLength={50}
                autoComplete="username"
                placeholder="Например, rey"
              />
            </label>
          )}
          <label>
            Электронная почта
            <input type="email" name="email" required autoComplete="email" />
          </label>
          <label>
            Пароль
            <input
              type="password"
              name="password"
              required
              minLength={login ? 1 : 10}
              maxLength={25}
              autoComplete={login ? 'current-password' : 'new-password'}
            />
          </label>
          {!login && (
            <small>
              10–25 символов, заглавная латинская буква, цифра и специальный
              символ.
            </small>
          )}
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <button disabled={busy} className="btn primary">
            {busy ? 'Минутку…' : login ? 'Войти' : 'Создать аккаунт'}
          </button>
          {!closed && <Link className="switch" href={login ? '/register' : '/login'}>
            {login ? 'Создать аккаунт' : 'Уже есть аккаунт? Войти'}
          </Link>}
        </form>
      </div>
      <img className="clouds" src="/linger/clouds.svg" alt="" />
    </div>
  )
}
