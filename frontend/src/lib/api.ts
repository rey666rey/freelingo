import { useAuthStore } from '@/store/auth'
import { useLoadingStore } from '@/store/loading'

const BASE_URL = ''

let refreshPromise: Promise<string | null> | null = null

export async function withAuthCookieLock<T>(callback: () => Promise<T>): Promise<T> {
  const locks = typeof navigator === 'undefined' ? undefined : navigator.locks
  return locks ? await locks.request('freelingo-auth-cookie', callback) : callback()
}

export function refreshSession(expiredToken?: string): Promise<string | null> {
  if (refreshPromise) return refreshPromise

  refreshPromise = withAuthCookieLock(async () => {
    const currentToken = useAuthStore.getState().accessToken
    if (currentToken && currentToken !== expiredToken) return currentToken

    const response = await fetch(`${BASE_URL}/api/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    })
    if (response.status === 401) return null
    if (!response.ok) throw new Error('Session refresh is temporarily unavailable')

    const { access_token: token } = (await response.json()) as { access_token: string }
    useAuthStore.getState().setTokens(token)
    return token
  }).finally(() => {
    refreshPromise = null
  })
  return refreshPromise
}

export async function apiFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const { inc, dec } = useLoadingStore.getState()
  inc()
  try {
    return await _apiFetch(url, options)
  } finally {
    dec()
  }
}

async function _apiFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const token = useAuthStore.getState().accessToken
  const headers = new Headers(options.headers)
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const send = () => fetch(`${BASE_URL}${url}`, {
    ...options,
    headers,
    credentials: 'include',
  })
  const res = await send()

  if (res.status === 401 && token && !options.signal?.aborted) {
    const newToken = await refreshSession(token)
    if (newToken) {
      headers.set('Authorization', `Bearer ${newToken}`)
      return send()
    }
    if (useAuthStore.getState().accessToken === token) {
      useAuthStore.getState().logout()
      if (typeof window !== 'undefined') window.location.assign('/login')
    }
  }

  return res
}

export function apiUrl(path: string): string {
  return `${BASE_URL}${path}`
}
