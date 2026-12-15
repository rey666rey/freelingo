'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  House,
  Route,
  ChartNoAxesCombined,
  BookOpen,
  Languages,
  Settings,
  Menu,
  LogOut,
} from 'lucide-react'
import { usePathname } from 'next/navigation'
import { useAuthStore } from '@/store/auth'
import { useLanguageStore } from '@/store/language'
import { refreshSession } from '@/lib/api'
import { mapUser } from '@/lib/mappers'
import { useLogout } from '@/hooks/useLogout'
import { get } from '@/linger/course'

const links = [
  ['/dashboard', 'Главная', House],
  ['/plan', 'Мой план', Route],
  ['/progress', 'Прогресс', ChartNoAxesCombined],
  ['/dictionary', 'Мой словарь', BookOpen],
  ['/vocabulary', 'Лексика', Languages],
  ['/settings', 'Настройки', Settings],
] as const

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  const logout = useLogout()
  const user = useAuthStore((s) => s.user)
  const [open, menu] = useState(false)
  const [status, set] = useState('loading')

  useEffect(() => {
    let alive = true

    async function init() {
      const auth = useAuthStore.getState()
      if (!auth.accessToken && !(await refreshSession())) {
        location.replace('/login')
        return
      }
      if (!alive) return
      let me = await get('/auth/me')
      if (!alive) return
      if (me.learning_goals === null) {
        me = await get('/auth/me', 'PATCH', {
          target_language: 'en-GB',
          learning_goals: [],
        })
      }
      auth.setUser(mapUser(me))
      const course = await get('/empower/status')
      if (!alive) return
      if (!course.active) {
        if (!course.available) throw Error('Курс Empower пока недоступен.')
        await get('/empower/enroll', 'POST')
      }
      await useLanguageStore.getState().fetchLanguages()
      if (alive) set('ready')
    }

    init().catch((e) => {
      if (alive) set(e.message)
    })
    return () => {
      alive = false
    }
  }, [])

  if (status !== 'ready') {
    return (
      <div className="waiting">
        <img width="125" src="/linger/cat1.svg" alt="" />
        {status === 'loading' ? (
          'Открываем Empower…'
        ) : (
          <>
            <p>{status}</p>
            <button onClick={() => location.reload()}>Повторить</button>
            <button onClick={logout}>Выйти</button>
          </>
        )}
      </div>
    )
  }

  if (path.startsWith('/lesson/'))
    return <div className="study">{children}</div>

  const home = path === '/dashboard'
  const resource = /^\/(dictionary|vocabulary)/.test(path)

  return (
    <div className="cabinet">
      <aside id="cabinet-menu" className={open ? 'open' : ''}>
        <Link href="/">
          <img className="brand" src="/linger/logo.png" alt="Linger" />
        </Link>
        <nav>
          {links.map(([href, title, Icon]) => (
            <Link
              key={href}
              className={'nav ' + (path.startsWith(href) ? 'selected' : '')}
              href={href}
              onClick={() => menu(false)}
            >
              <Icon className="icon" />
              {title}
            </Link>
          ))}
        </nav>
        <div className="bottom">
          <button className="nav" onClick={logout}>
            <LogOut className="icon" />
            Выйти
          </button>
        </div>
      </aside>
      <button
        id="shade"
        aria-label="Закрыть меню"
        onClick={() => menu(false)}
      />
      <main>
        <div className="container">
          <header>
            <div className="row">
              <button
                className="mobile"
                onClick={() => menu(true)}
                aria-label="Меню"
                aria-controls="cabinet-menu"
                aria-expanded={open}
              >
                <Menu />
              </button>
              <div>
                <h1>
                  {home
                    ? 'Привет, ' + user?.displayName + '!'
                    : links.find((l) => path.startsWith(l[0]))?.[1]}
                </h1>
                <p className="sub">
                  Empower A1 Starter · Британский английский
                </p>
              </div>
            </div>
            <Link
              href="/settings"
              className="circle avatar"
              aria-label="Настройки"
            >
              {user?.displayName?.[0]?.toUpperCase()}
            </Link>
          </header>
          {resource ? (
            <div className="resources panel">{children}</div>
          ) : (
            children
          )}
        </div>
      </main>
      <nav className="phoneNav" aria-label="Быстрый доступ">
        {links.slice(0, 5).map(([href, title, Icon], index) => (
          <Link
            key={href}
            href={href}
            aria-current={path.startsWith(href) ? 'page' : undefined}
            onClick={() => menu(false)}
          >
            <Icon size={21} aria-hidden />
            {['Главная', 'План', 'Прогресс', 'Словарь', 'Лексика'][index] ??
              title}
          </Link>
        ))}
      </nav>
    </div>
  )
}
