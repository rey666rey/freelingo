'use client'

import { useEffect, useRef, useState } from 'react'
import { Volume2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useAuthStore } from '@/store/auth'
import { getLogger } from '@/lib/logger'

const TTS_TIMEOUT_MS = 15_000
const ttsLogger = getLogger('tts')

interface AudioPlayerProps {
  text: string
  voice?: string
  size?: 'sm' | 'md'
  className?: string
  labelText?: string
  /** If set, fetches pre-cached audio via GET from this URL instead of POST /api/tts */
  audioUrl?: string
  fallbackToTts?: boolean
}

type PlayerState = 'idle' | 'loading' | 'playing' | 'error'

export function AudioPlayer({
  text,
  voice,
  size = 'sm',
  className = '',
  labelText,
  audioUrl,
  fallbackToTts = false,
}: AudioPlayerProps) {
  const [state, setState] = useState<PlayerState>('idle')
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const controllerRef = useRef<AbortController | null>(null)
  const accessToken = useAuthStore((s) => s.accessToken)
  const t = useTranslations('audioPlayer')

  // Resolve voice: explicit prop > user localStorage preference > backend default
  const resolvedVoice =
    voice ??
    (typeof window !== 'undefined'
      ? (localStorage.getItem('tts_voice') ?? undefined)
      : undefined)

  const objectUrlRef = useRef<string | null>(null)

  useEffect(() => {
    return () => {
      controllerRef.current?.abort()
      controllerRef.current = null
      audioRef.current?.pause()
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
    }
  }, [])

  async function handleClick() {
    if (state === 'loading') return

    if (state === 'playing') {
      audioRef.current?.pause()
      audioRef.current = null
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
      objectUrlRef.current = null
      setState('idle')
      return
    }

    setState('loading')
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    const timeoutId = setTimeout(() => controller.abort(), TTS_TIMEOUT_MS)
    try {
      const traceId = `tts-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
      const t0 = performance.now()

      const fetchStart = performance.now()
      const authHeaders = accessToken
        ? { Authorization: `Bearer ${accessToken}` }
        : undefined
      let res = audioUrl
        ? await fetch(audioUrl, {
            headers: authHeaders,
            credentials: 'include',
            signal: controller.signal,
          })
        : null

      if (!res || (fallbackToTts && res.status === 404)) {
        res = await fetch('/api/tts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-TTS-Trace-ID': traceId,
            ...authHeaders,
          },
          body: JSON.stringify({ text, voice: resolvedVoice }),
          signal: controller.signal,
        })
      }
      clearTimeout(timeoutId)
      const fetchMs = performance.now() - fetchStart
      if (!res.ok) throw new Error(`TTS error ${res.status}`)

      const blobStart = performance.now()
      const blob = await res.blob()
      if (controller.signal.aborted) return
      const blobMs = performance.now() - blobStart

      const url = URL.createObjectURL(blob)
      objectUrlRef.current = url
      const audio = new Audio(url)
      audioRef.current = audio

      const playStart = performance.now()
      await audio.play()
      if (controllerRef.current !== controller) return
      setState('playing')
      const playMs = performance.now() - playStart
      const totalMs = performance.now() - t0

      const backendSynthMs = res.headers.get('X-TTS-Backend-Synth-Ms')
      const backendTotalMs = res.headers.get('X-TTS-Backend-Total-Ms')
      const proxyFetchMs = res.headers.get('X-TTS-Proxy-Fetch-Ms')
      const proxyBufferMs = res.headers.get('X-TTS-Proxy-Buffer-Ms')
      const proxyTotalMs = res.headers.get('X-TTS-Proxy-Total-Ms')
      const responseTraceId = res.headers.get('X-TTS-Trace-ID') || traceId

      // TTS latency metrics — only logged in development
      if (process.env.NODE_ENV === 'development') {
        ttsLogger.info('tts-metrics', {
          traceId: responseTraceId,
          textLength: text.length,
          blobBytes: blob.size,
          client: {
            fetchMs: Number(fetchMs.toFixed(1)),
            blobMs: Number(blobMs.toFixed(1)),
            playMs: Number(playMs.toFixed(1)),
            totalMs: Number(totalMs.toFixed(1)),
          },
          proxy: {
            fetchMs: proxyFetchMs ? Number(proxyFetchMs) : null,
            bufferMs: proxyBufferMs ? Number(proxyBufferMs) : null,
            totalMs: proxyTotalMs ? Number(proxyTotalMs) : null,
          },
          backend: {
            synthMs: backendSynthMs ? Number(backendSynthMs) : null,
            totalMs: backendTotalMs ? Number(backendTotalMs) : null,
          },
        })
      }

      audio.onended = () => {
        URL.revokeObjectURL(url)
        objectUrlRef.current = null
        audioRef.current = null
        setState('idle')
      }
      audio.onerror = () => {
        URL.revokeObjectURL(url)
        objectUrlRef.current = null
        audioRef.current = null
        setState('error')
        setTimeout(() => setState('idle'), 2000)
      }
    } catch {
      clearTimeout(timeoutId)
      if (controllerRef.current !== controller) return
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
      objectUrlRef.current = null
      audioRef.current = null
      setState('error')
      setTimeout(() => setState('idle'), 2000)
    }
  }

  const sizeClass =
    size === 'sm' ? 'px-2 py-1 text-fl-hint' : 'px-3 py-2 text-xs'

  const label =
    state === 'loading'
      ? '...'
      : state === 'playing'
        ? '■'
        : state === 'error'
          ? '✕'
          : '▶'

  const colorClass =
    state === 'playing'
      ? 'border-fl-border-2 text-fl-fg'
      : state === 'loading'
        ? 'border-fl-border text-fl-muted-3 animate-pulse'
        : state === 'error'
          ? 'border-fl-error/40 text-fl-error-fg'
          : 'border-fl-border text-fl-muted-2 hover:border-fl-border-2 hover:text-fl-fg'
  const actionLabel = state === 'playing' ? t('ariaStop') : t('ariaListen')

  return (
    <button
      type="button"
      onClick={handleClick}
      title={state === 'playing' ? t('stop') : t('listen')}
      aria-label={labelText ? `${actionLabel} · ${labelText}` : actionLabel}
      className={`border font-sans transition-colors rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${colorClass}  ${sizeClass}  ${className}`}
    >
      {labelText && state === 'idle' ? <Volume2 className="mx-auto size-4" aria-hidden /> : label}
    </button>
  )
}
