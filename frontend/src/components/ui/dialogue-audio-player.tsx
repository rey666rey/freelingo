'use client'

import { useEffect, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { useAuthStore } from '@/store/auth'
import { useConfigStore } from '@/store/config'
import type { DialogueTurn } from '@/lib/dialogue'

interface DialogueAudioPlayerProps {
  turns: DialogueTurn[]
  className?: string
}

type PlayerState = 'idle' | 'loading' | 'playing' | 'error'

const FEMALE_VOICES = ['eve', 'ara', 'nova', 'coral', 'shimmer', 'sage']
const MALE_VOICES = ['leo', 'rex', 'sal', 'onyx', 'echo', 'ash', 'fable']

function firstAvailable(candidates: string[], available: string[]): string {
  return candidates.find((voice) => available.includes(voice)) ?? ''
}

export function DialogueAudioPlayer({
  turns,
  className = '',
}: DialogueAudioPlayerProps) {
  const t = useTranslations('audioPlayer')
  const accessToken = useAuthStore((state) => state.accessToken)
  const voices = useConfigStore((state) => state.ttsVoices)
  const defaultVoice = useConfigStore((state) => state.ttsDefaultVoice)
  const [state, setState] = useState<PlayerState>('idle')
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const blobUrlRef = useRef<string | null>(null)
  const controllerRef = useRef<AbortController | null>(null)

  useEffect(
    () => () => {
      controllerRef.current?.abort()
      audioRef.current?.pause()
      if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current)
    },
    []
  )

  async function handleClick() {
    if (state === 'loading') return
    if (state === 'playing') {
      audioRef.current?.pause()
      audioRef.current = null
      setState('idle')
      return
    }

    setState('loading')
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller

    const femaleVoice = firstAvailable(FEMALE_VOICES, voices) || defaultVoice
    const maleVoice = firstAvailable(MALE_VOICES, voices) || defaultVoice
    const speakerVoices = new Map<string, string>()

    try {
      const chunks = await Promise.all(
        turns.map(async (turn) => {
          if (!speakerVoices.has(turn.speaker)) {
            const index = speakerVoices.size
            speakerVoices.set(
              turn.speaker,
              turn.voice === 'male'
                ? maleVoice
                : turn.voice === 'female'
                  ? femaleVoice
                  : index % 2 === 0
                    ? femaleVoice
                    : maleVoice
            )
          }
          const res = await fetch('/api/tts', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
            },
            body: JSON.stringify({
              text: turn.text,
              voice: speakerVoices.get(turn.speaker) || undefined,
            }),
            signal: controller.signal,
          })
          if (!res.ok) throw new Error(`TTS error ${res.status}`)
          return res.arrayBuffer()
        })
      )

      if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current)
      const url = URL.createObjectURL(new Blob(chunks, { type: 'audio/mpeg' }))
      blobUrlRef.current = url
      const audio = new Audio(url)
      audioRef.current = audio
      audio.onended = () => setState('idle')
      audio.onerror = () => setState('error')
      await audio.play()
      setState('playing')
    } catch {
      if (!controller.signal.aborted) setState('error')
    }
  }

  const label =
    state === 'loading'
      ? '...'
      : state === 'playing'
        ? '■'
        : state === 'error'
          ? '✕'
          : '▶'

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={state === 'playing' ? t('ariaStop') : t('ariaListen')}
      title={state === 'playing' ? t('stop') : t('listen')}
      className={`border-fl-border text-fl-muted-2 hover:border-fl-border-2 hover:text-fl-fg border px-3 py-2 font-sans text-sm transition-colors disabled:opacity-40 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${className}`}
      disabled={state === 'loading'}
    >
      {label}
    </button>
  )
}
