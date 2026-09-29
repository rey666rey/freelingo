'use client'

import { useState, useEffect, useRef } from 'react'
import { useTranslations } from 'next-intl'
import { apiFetch } from '@/lib/api'
import { useConfigStore } from '@/store/config'

const TTS_VOICE_STORAGE_KEY = 'tts_voice'

export function VoiceSection({ title }: { title?: string } = {}) {
  const t = useTranslations('settings')
  const ttsProvider = useConfigStore((s) => s.ttsProvider)
  const ttsDefaultVoice = useConfigStore((s) => s.ttsDefaultVoice)
  const ttsVoices = useConfigStore((s) => s.ttsVoices)

  const [selectedVoice, setSelectedVoice] = useState<string>('')
  const [playingVoice, setPlayingVoice] = useState<string | null>(null)
  const [loadingVoice, setLoadingVoice] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    if (ttsProvider !== 'openai' && ttsProvider !== 'openrouter') return
    const stored =
      typeof window !== 'undefined'
        ? localStorage.getItem(TTS_VOICE_STORAGE_KEY)
        : null
    const nextVoice =
      stored && ttsVoices.includes(stored)
        ? stored
        : ttsDefaultVoice || ttsVoices[0] || ''
    setSelectedVoice(nextVoice)
    if (nextVoice && nextVoice !== stored) {
      localStorage.setItem(TTS_VOICE_STORAGE_KEY, nextVoice)
    }
  }, [ttsProvider, ttsDefaultVoice, ttsVoices])

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      audioRef.current?.pause()
      audioRef.current = null
    }
  }, [])

  function selectVoice(voice: string) {
    setSelectedVoice(voice)
    localStorage.setItem(TTS_VOICE_STORAGE_KEY, voice)
  }

  async function togglePreview(voice: string) {
    if (playingVoice === voice) {
      audioRef.current?.pause()
      audioRef.current = null
      setPlayingVoice(null)
      return
    }
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
      setPlayingVoice(null)
    }
    setLoadingVoice(voice)
    try {
      const res = await apiFetch(`/api/tts/preview/${voice}`)
      if (!res.ok) return
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const audio = new Audio(url)
      audioRef.current = audio
      setPlayingVoice(voice)
      audio.onended = () => {
        URL.revokeObjectURL(url)
        setPlayingVoice(null)
        audioRef.current = null
      }
      audio.onerror = () => {
        URL.revokeObjectURL(url)
        setPlayingVoice(null)
        audioRef.current = null
      }
      await audio.play()
    } finally {
      setLoadingVoice(null)
    }
  }

  if (ttsProvider !== 'openai' && ttsProvider !== 'openrouter') return null

  return (
    <div className="border-fl-border bg-fl-surface border p-6 rounded-xl">
      <div className="border-fl-border mb-5 flex items-center gap-2 border-b pb-4">
        <span className="text-sm text-fl-muted-2">●</span>
        <span className="text-sm text-fl-muted-2 font-sans">
          {title ?? t('sectionVoice')}
        </span>
      </div>
      <p className="text-xs text-fl-muted-3 mb-4 font-sans">
        {t('voiceHint')}
      </p>
      <div className="flex items-center gap-3">
        <select
          value={selectedVoice}
          onChange={(e) => selectVoice(e.target.value)}
          className="bg-fl-bg border-fl-border text-fl-fg focus:border-fl-border-2 flex-1 appearance-none border px-4 py-3 font-sans text-sm transition-colors focus:outline-none rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background min-w-0"
        >
          {ttsVoices.map((voice) => (
            <option key={voice} value={voice}>
              {voice}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => void togglePreview(selectedVoice)}
          disabled={!selectedVoice || loadingVoice === selectedVoice}
          className="text-fl-muted-3 hover:text-fl-fg border-fl-border hover:border-fl-border-2 border px-4 py-3 font-sans text-sm whitespace-nowrap transition-colors disabled:opacity-40 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          {loadingVoice === selectedVoice
            ? '...'
            : playingVoice === selectedVoice
              ? t('voiceStop')
              : t('voicePlay')}
        </button>
      </div>
    </div>
  )
}
