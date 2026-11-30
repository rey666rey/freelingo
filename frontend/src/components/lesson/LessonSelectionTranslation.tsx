'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { AlertCircle, Check, Languages, LoaderCircle, Plus, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { apiFetch } from '@/lib/api'

const SELECTION_DELAY_MS = 350
const MAX_TEXT_LENGTH = 600
const MAX_CONTEXT_LENGTH = 800

type Selection = {
  text: string
  context: string
  anchor: DOMRect
}

type Tooltip = Selection & {
  status: 'loading' | 'ready' | 'error'
  translation?: string
}

function DictionarySaveButton({ word, context, lessonId }: {
  word: string
  context: string
  lessonId: number
}) {
  const t = useTranslations('common')
  const tNav = useTranslations('nav')
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'exists' | 'error'>('idle')
  const blocked = state === 'saving' || state === 'saved' || state === 'exists'
  const label =
    state === 'saved' ? t('wordSaved')
    : state === 'exists' ? t('wordAlreadySaved')
    : state === 'error' ? `${t('wordSaveError')} · ${t('retry')}`
    : state === 'saving' ? t('loading')
    : `${t('saveWord')} · ${tNav('dictionary')}`
  const Icon =
    state === 'saving' ? LoaderCircle
    : state === 'saved' || state === 'exists' ? Check
    : state === 'error' ? AlertCircle
    : Plus

  async function save() {
    if (blocked) return
    setState('saving')
    try {
      const response = await apiFetch('/api/flashcards/from-word', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ word, context, lesson_id: lessonId }),
      })
      if (!response.ok) throw new Error('Dictionary save failed')
      const data: { already_saved: boolean } = await response.json()
      setState(data.already_saved ? 'exists' : 'saved')
    } catch {
      setState('error')
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={save}
        onMouseDown={(event) => event.preventDefault()}
        aria-disabled={blocked}
        aria-label={label}
        title={label}
        className="hover:bg-fl-bg focus-visible:ring-ring grid size-8 shrink-0 place-items-center rounded-md focus-visible:ring-2"
      >
        <Icon className={`size-4 ${state === 'saving' ? 'motion-safe:animate-spin' : ''}`} aria-hidden="true" />
      </button>
      <span role="status" className="sr-only">{state === 'idle' ? '' : label}</span>
    </>
  )
}

function languageElement(node: Node) {
  return (node instanceof Element ? node : node.parentElement)?.closest('[lang]')
}

function readSelection(scope: HTMLElement, language: string): Selection | null {
  const field = document.activeElement
  if (
    (field instanceof HTMLTextAreaElement || field instanceof HTMLInputElement) &&
    field.lang === language &&
    scope.contains(field) &&
    field.selectionStart != null && field.selectionEnd != null &&
    field.selectionStart !== field.selectionEnd
  ) {
    const text = field.value.slice(field.selectionStart, field.selectionEnd).trim()
    return text ? { text, context: '', anchor: field.getBoundingClientRect() } : null
  }

  const selection = window.getSelection()
  if (!selection || selection.isCollapsed || !selection.rangeCount) return null
  const range = selection.getRangeAt(0)
  const start = languageElement(range.startContainer)
  const end = languageElement(range.endContainer)
  if (
    !start || !end || !scope.contains(start) || !scope.contains(end) ||
    start.getAttribute('lang') !== language || end.getAttribute('lang') !== language
  ) return null

  const text = selection.toString().trim()
  if (!text || !/\p{L}/u.test(text)) return null
  const block = start === end ? start.textContent?.trim() ?? '' : ''
  const nearby = block.indexOf(text)
  const contextStart = Math.max(0, nearby - Math.floor((MAX_CONTEXT_LENGTH - text.length) / 2))
  return {
    text,
    context: text.length <= MAX_TEXT_LENGTH ? block.slice(contextStart, contextStart + MAX_CONTEXT_LENGTH) : '',
    anchor: range.getBoundingClientRect(),
  }
}

export function LessonSelectionTranslation({
  rootRef,
  lessonId,
  language,
}: {
  rootRef: RefObject<HTMLElement | null>
  lessonId: number
  language: string
}) {
  const t = useTranslations('lesson.selectionTranslation')
  const tCommon = useTranslations('common')
  const closeTooltipRef = useRef<(() => void) | null>(null)
  const [tooltip, setTooltip] = useState<Tooltip | null>(null)

  useEffect(() => {
    const scope = rootRef.current
    if (!scope) return
    let timer: number | undefined
    let controller: AbortController | undefined
    let activeKey: string | undefined
    let pointerHeld = false
    const cache = new Map<string, string>()

    function cancelTimer() {
      window.clearTimeout(timer)
      timer = undefined
    }

    function dismiss() {
      cancelTimer()
      controller?.abort()
      activeKey = undefined
      setTooltip(null)
    }

    async function translate(selection: Selection, key: string) {
      const { text, context } = selection
      const cached = cache.get(key)
      if (cached) {
        setTooltip({ ...selection, status: 'ready', translation: cached })
        return
      }
      const request = new AbortController()
      controller = request
      setTooltip({ ...selection, status: 'loading' })
      try {
        const response = await apiFetch(`/api/lessons/${lessonId}/selection-translation`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, context }),
          signal: request.signal,
        })
        if (!response.ok) throw new Error('Selection translation failed')
        const data: { translation: string } = await response.json()
        if (request.signal.aborted || activeKey !== key) return
        if (cache.size >= 64) {
          const oldest = cache.keys().next().value
          if (oldest !== undefined) cache.delete(oldest)
        }
        cache.set(key, data.translation)
        setTooltip({ ...selection, status: 'ready', translation: data.translation })
      } catch {
        if (!request.signal.aborted && activeKey === key) {
          setTooltip({ ...selection, status: 'error' })
        }
      }
    }

    function schedule() {
      cancelTimer()
      if (pointerHeld || !scope) return
      if (document.activeElement?.closest('[data-selection-translation]')) return
      const selection = readSelection(scope, language)
      if (!selection || selection.text.length > MAX_TEXT_LENGTH) {
        dismiss()
        return
      }
      const key = JSON.stringify([selection.text, selection.context])
      if (activeKey === key) return
      dismiss()
      activeKey = key
      timer = window.setTimeout(() => void translate(selection, key), SELECTION_DELAY_MS)
    }

    function pointerDown(event: PointerEvent) {
      if (event.target instanceof Element && event.target.closest('[data-selection-translation]')) {
        return
      }
      pointerHeld = true
      dismiss()
    }

    function pointerUp() {
      if (!pointerHeld) return
      pointerHeld = false
      schedule()
    }

    function keyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && activeKey) closeTooltip()
    }

    function preventAnswerClick(event: MouseEvent) {
      if (!event.detail || !scope || !(event.target instanceof Element)) return
      const button = event.target.closest('button')
      const selection = window.getSelection()
      if (
        button && selection && !selection.isCollapsed &&
        (button.contains(selection.anchorNode) || button.contains(selection.focusNode)) &&
        readSelection(scope, language)
      ) {
        event.preventDefault()
        event.stopPropagation()
      }
    }

    function scroll(event: Event) {
      if (event.target instanceof Element && event.target.closest('[data-selection-translation]')) {
        return
      }
      dismiss()
    }

    function closeTooltip() {
      window.getSelection()?.removeAllRanges()
      const field = document.activeElement
      if (
        (field instanceof HTMLTextAreaElement || field instanceof HTMLInputElement) &&
        scope?.contains(field) && field.selectionEnd != null
      ) {
        field.setSelectionRange(field.selectionEnd, field.selectionEnd)
      }
      dismiss()
    }

    closeTooltipRef.current = closeTooltip
    document.addEventListener('selectionchange', schedule)
    document.addEventListener('pointerdown', pointerDown, true)
    document.addEventListener('pointerup', pointerUp, true)
    document.addEventListener('pointercancel', pointerUp, true)
    document.addEventListener('keydown', keyDown)
    window.addEventListener('resize', dismiss)
    document.addEventListener('scroll', scroll, true)
    scope.addEventListener('select', schedule, true)
    scope.addEventListener('click', preventAnswerClick, true)

    return () => {
      cancelTimer()
      controller?.abort()
      document.removeEventListener('selectionchange', schedule)
      document.removeEventListener('pointerdown', pointerDown, true)
      document.removeEventListener('pointerup', pointerUp, true)
      document.removeEventListener('pointercancel', pointerUp, true)
      document.removeEventListener('keydown', keyDown)
      window.removeEventListener('resize', dismiss)
      document.removeEventListener('scroll', scroll, true)
      scope.removeEventListener('select', schedule, true)
      scope.removeEventListener('click', preventAnswerClick, true)
      closeTooltipRef.current = null
    }
  }, [language, lessonId, rootRef])

  if (!tooltip) return null
  const { anchor } = tooltip
  const word = tooltip.text.replace(/^[^\p{L}\p{M}\p{N}]+|[^\p{L}\p{M}\p{N}]+$/gu, '')
  const canSaveWord = /^[\p{L}\p{M}\p{N}]+(?:['’\-‐‑][\p{L}\p{M}\p{N}]+)*$/u.test(word) &&
    /\p{L}/u.test(word)
  const halfWidth = Math.min(176, (window.innerWidth - 24) / 2)
  const x = Math.max(halfWidth + 12, Math.min(anchor.left + anchor.width / 2, window.innerWidth - halfWidth - 12))
  const above = anchor.top > window.innerHeight / 2

  return createPortal(
    <div
      data-selection-translation
      style={{ left: x, top: above ? anchor.top - 8 : anchor.bottom + 8 }}
      className={`border-fl-border bg-fl-surface text-fl-fg fixed z-50 w-[min(22rem,calc(100vw-1.5rem))] -translate-x-1/2 rounded-xl border p-3 text-sm shadow-lg ${above ? '-translate-y-full' : ''}`}
    >
      <div className="flex items-center gap-2">
        <Languages className="text-fl-muted-2 size-4 shrink-0" aria-hidden="true" />
        <span className="text-fl-muted-2 flex-1 text-xs font-medium">{t('title')}</span>
        {canSaveWord && (
          <DictionarySaveButton
            key={JSON.stringify([word, tooltip.context])}
            word={word}
            context={tooltip.context}
            lessonId={lessonId}
          />
        )}
        <button
          type="button"
          onClick={() => closeTooltipRef.current?.()}
          className="hover:bg-fl-bg focus-visible:ring-ring rounded-md p-1 focus-visible:ring-2"
          aria-label={tCommon('close')}
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
      <div className="max-h-[38vh] overflow-auto">
        <p lang={language} className="text-fl-muted-2 mt-1 whitespace-pre-line break-words">{tooltip.text}</p>
        <p role="status" lang={tooltip.status === 'ready' ? 'ru' : undefined} className="mt-1.5 whitespace-pre-line break-words">
          {tooltip.status === 'ready' ? tooltip.translation : t(tooltip.status)}
        </p>
      </div>
    </div>,
    document.body
  )
}
