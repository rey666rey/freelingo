'use client'

import { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/api'

export function useCourseMedia(source: string | undefined) {
  const [result, setResult] = useState<{ source: string; url?: string }>()
  const isPrivate = source?.startsWith('/api/empower/media/') ?? false

  useEffect(() => {
    if (!isPrivate || !source) return
    const controller = new AbortController()
    let objectUrl: string | undefined
    void apiFetch(source, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Course media unavailable')
        const blob = await response.blob()
        if (controller.signal.aborted) return
        objectUrl = URL.createObjectURL(blob)
        setResult({ source, url: objectUrl })
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ source })
      })
    return () => {
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [isPrivate, source])

  if (!isPrivate) return { url: source, error: false }
  if (result?.source !== source) return { url: undefined, error: false }
  return { url: result?.url, error: !result?.url }
}
