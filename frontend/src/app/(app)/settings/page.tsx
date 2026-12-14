'use client'
import { useState } from 'react'
import { useAuthStore } from '@/store/auth'
import { mapUser } from '@/lib/mappers'
import { get } from '@/linger/course'
import { useLogout } from '@/hooks/useLogout'
export default function Settings() {
  const user = useAuthStore((s) => s.user),
    logout = useLogout()
  const [name, set] = useState(user?.displayName || ''),
    [msg, note] = useState('')
  return (
    <form
      className="panel profile"
      onSubmit={async (e) => {
        e.preventDefault()
        try {
          useAuthStore
            .getState()
            .setUser(
              mapUser(
                await get('/auth/me', 'PATCH', { display_name: name.trim() })
              )
            )
          note('Сохранено')
        } catch {
          note('Не удалось сохранить имя')
        }
      }}
    >
      <h2>Мой профиль</h2>
      <label>
        Имя
        <input
          required
          maxLength={50}
          value={name}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <button className="btn" disabled={!name.trim()}>
        Сохранить
      </button>
      <span role="status">{msg}</span>
      <p>
        {user?.username.startsWith('guest')
          ? 'Гостевой профиль доступен до выхода из аккаунта.'
          : user?.email}
      </p>
      <button type="button" className="link" onClick={logout}>
        Выйти из аккаунта
      </button>
    </form>
  )
}
