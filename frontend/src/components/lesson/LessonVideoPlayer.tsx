'use client'

import { useEffect, useRef, useState } from 'react'
import { Play } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { apiFetch } from '@/lib/api'
import { cn } from '@/lib/utils'
import type { LessonRecording } from './lesson-activities'
import { useCourseMedia } from './useCourseMedia'

const PRIVATE_MEDIA_PREFIX = '/api/empower/media/'

export function LessonVideoPlayer({ recording }: { recording: LessonRecording }) {
  const tLesson = useTranslations('lesson')
  const tCommon = useTranslations('common')
  const isPrivate = recording.src.startsWith(PRIVATE_MEDIA_PREFIX)
  const [ready, setReady] = useState(!isPrivate)
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  const player = useRef<HTMLVideoElement>(null)
  const request = useRef<AbortController | null>(null)
  const captions = useCourseMedia(ready ? recording.captions?.src : undefined)

  useEffect(() => () => request.current?.abort(), [])

  async function start() {
    const video = player.current
    if (!video || request.current) return
    const controller = new AbortController()
    request.current = controller
    setPending(true)
    setFailed(false)
    const url = '/api/empower/playback/' + recording.src.slice(PRIVATE_MEDIA_PREFIX.length)
    try {
      const response = await apiFetch(url, { method: 'POST', signal: controller.signal })
      if (!response.ok) throw new Error('Video playback is unavailable')
      if (controller.signal.aborted) return
      const position = video.currentTime
      video.src = url
      if (position > 0) video.currentTime = position
      setReady(true)
      // When autoplay is blocked after the request, native controls are ready to use.
      void video.play().catch(() => {})
    } catch {
      if (!controller.signal.aborted) setFailed(true)
    } finally {
      if (!controller.signal.aborted) {
        request.current = null
        setPending(false)
      }
    }
  }

  return (
    <div className="space-y-2">
      {isPrivate && (!ready || failed) && (
        <div className="bg-fl-bg border-fl-border grid min-h-24 place-items-center rounded-lg border p-3">
          <Button type="button" onClick={() => void start()} disabled={pending}>
            <Play aria-hidden="true" />
            {pending ? tCommon('loading') : failed ? tCommon('retry') : tLesson('playVideo')}
          </Button>
        </div>
      )}
      <video
        ref={player}
        aria-label={recording.label}
        className={cn(
          'bg-fl-bg max-h-[55vh] w-full rounded-lg',
          !ready || (isPrivate && failed) ? 'hidden' : 'block'
        )}
        controls
        playsInline
        preload="none"
        src={isPrivate ? undefined : recording.src}
        onError={() => setFailed(true)}
      >
        {recording.captions && captions.url && (
          <track
            kind="captions"
            src={captions.url}
            srcLang={recording.captions.language}
            label={recording.captions.label}
          />
        )}
      </video>
      {failed && <p role="alert" className="text-fl-error text-sm">{tLesson('videoError')}</p>}
    </div>
  )
}
