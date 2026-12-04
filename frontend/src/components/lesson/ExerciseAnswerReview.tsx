'use client'

import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { ArrowUp, Check, ChevronDown, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { TargetLanguageText } from '@/components/TargetLanguageText'
import { Button } from '@/components/ui/button'
import { apiFetch } from '@/lib/api'
import { cn } from '@/lib/utils'
import type { GrammarRule } from './AuthoredGrammar'

interface DiscussionTurn {
  question: string
  reply: string
}

interface Props {
  exerciseId: number
  language: string
  answer: string
  expected?: string
  rule?: GrammarRule | null
}

function LinguReply({ reply }: { reply: string }) {
  return (
    <div aria-label="Lingu" className="text-fl-fg max-w-[60ch] space-y-2.5 text-sm leading-relaxed wrap-break-word">
      {reply.split(/\r?\n[ \t]*\r?\n/).map((paragraph, index) => {
        const quote = /^>\s?/.test(paragraph)
        const Element = quote ? 'blockquote' : 'p'
        const text = quote ? paragraph.replace(/^>\s?/gm, '') : paragraph
        return (
          <Element
            key={index}
            className={cn(
              'whitespace-pre-line',
              quote && 'bg-fl-bg border-fl-border rounded-r-md border-l-2 px-3 py-2'
            )}
          >
            {text.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/).map((part, partIndex) => {
              if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
                return <strong key={partIndex}>{part.slice(2, -2)}</strong>
              }
              if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
                return <code key={partIndex} className="bg-fl-bg rounded px-1 font-code">{part.slice(1, -1)}</code>
              }
              return part
            })}
          </Element>
        )
      })}
    </div>
  )
}

export function ExerciseAnswerReview({ exerciseId, language, answer, expected, rule }: Props) {
  const t = useTranslations('lesson.answerDiscussion')
  const chatId = useId()
  const initialQuestion = t('initialQuestion')
  const suggestion = t('exampleQuestion')
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [history, setHistory] = useState<DiscussionTurn[]>([])
  const [pending, setPending] = useState('')
  const [failed, setFailed] = useState('')
  const request = useRef<AbortController | null>(null)
  const messageLog = useRef<HTMLDivElement>(null)

  useEffect(() => () => request.current?.abort(), [])

  useEffect(() => {
    const log = messageLog.current
    if (open && log) log.scrollTop = log.scrollHeight
  }, [open, history, pending, failed])

  async function ask(question: string) {
    if (!question || request.current) return
    const controller = new AbortController()
    request.current = controller
    setPending(question)
    setFailed('')
    try {
      const response = await apiFetch('/api/lessons/exercises/' + exerciseId + '/discussion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, history: history.slice(-4) }),
        signal: controller.signal,
      })
      if (!response.ok) throw new Error('Discussion request failed')
      const { reply } = (await response.json()) as { reply: string }
      if (!controller.signal.aborted) {
        setHistory((turns) => [...turns, { question, reply }].slice(-5))
      }
    } catch {
      if (!controller.signal.aborted) setFailed(question)
    } finally {
      if (!controller.signal.aborted) {
        request.current = null
        setPending('')
      }
    }
  }

  function toggle() {
    setOpen(!open)
    if (!open && !history.length && !failed) void ask(initialQuestion)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const question = draft.trim()
    if (!question || pending) return
    setDraft('')
    void ask(question)
  }

  return (
    <section className="space-y-3">
      <h3 className="text-fl-fg text-sm font-semibold">{t('title')}</h3>
      {expected && (
        <dl className="flex flex-wrap gap-x-5 gap-y-1">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
            <dt className="text-fl-muted-2 text-xs">{t('yourAnswer')}</dt>
            <dd className="inline-flex min-w-0 items-baseline gap-1 whitespace-pre-wrap wrap-break-word">
              <X aria-hidden="true" className="text-fl-error-fg size-3 shrink-0 self-center" />
              <TargetLanguageText languageCode={language} className="text-fl-error-fg">{answer}</TargetLanguageText>
            </dd>
          </div>
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
            <dt className="text-fl-muted-2 text-xs">{t('expectedAnswer')}</dt>
            <dd className="inline-flex min-w-0 items-baseline gap-1 whitespace-pre-wrap wrap-break-word">
              <Check aria-hidden="true" className="text-fl-success size-3 shrink-0 self-center" />
              <TargetLanguageText languageCode={language} className="text-fl-success">{expected}</TargetLanguageText>
            </dd>
          </div>
        </dl>
      )}
      {rule && (
        <div lang="ru" className="space-y-2">
          <p className="text-fl-muted-1 text-sm leading-relaxed">{rule.text}</p>
          <details className="text-fl-fg text-sm">
            <summary className="font-medium">{rule.name}</summary>
            <TargetLanguageText as="p" languageCode={language} className="bg-fl-bg mt-2 rounded-md p-2 whitespace-pre-line">
              {rule.example}
            </TargetLanguageText>
          </details>
        </div>
      )}
      <div className="bg-fl-surface border-fl-border rounded-xl border">
        <Button
          type="button"
          variant="ghost"
          className="h-auto min-h-13 w-full justify-start gap-3 rounded-xl px-3 py-2.5 text-left whitespace-normal sm:px-4"
          onClick={toggle}
          aria-label={t(open ? 'collapse' : 'open')}
          aria-expanded={open}
          aria-controls={chatId}
        >
          <span aria-hidden="true" className="bg-fl-bg border-fl-border grid size-8 shrink-0 place-items-center rounded-lg border font-code">L</span>
          <span className="min-w-0 flex-1">
            <span className="text-fl-fg block font-semibold">Lingu</span>
            <span className="text-fl-muted-1 block text-xs">{t(open ? 'context' : 'open')}</span>
          </span>
          <ChevronDown aria-hidden="true" className={cn('text-fl-muted-2 shrink-0', open && 'rotate-180')} />
        </Button>
        <div id={chatId} hidden={!open} className="border-fl-border border-t">
          <div
            ref={messageLog}
            role="log"
            aria-label="Lingu"
            tabIndex={0}
            className="focus-visible:outline-fl-fg max-h-80 space-y-4 overflow-y-auto overscroll-contain px-3 py-4 focus-visible:outline-2 focus-visible:-outline-offset-2 sm:px-4"
          >
            {history.map(({ question, reply }, index) => (
              <div key={index} className="space-y-3">
                {(index !== 0 || question !== initialQuestion) && (
                  <p aria-label={t('you')} className="bg-fl-bg text-fl-fg ml-auto w-fit max-w-[85%] rounded-xl rounded-br-sm px-3 py-2 text-sm wrap-break-word">
                    {question}
                  </p>
                )}
                <LinguReply reply={reply} />
              </div>
            ))}
            {pending && pending !== initialQuestion && (
              <p aria-label={t('you')} className="bg-fl-bg text-fl-fg ml-auto w-fit max-w-[85%] rounded-xl rounded-br-sm px-3 py-2 text-sm wrap-break-word">
                {pending}
              </p>
            )}
            {pending && <p role="status" className="text-fl-muted-1 text-sm">{t('waiting')}</p>}
            {failed && (
              <div className="flex flex-wrap items-center gap-2">
                <p role="alert" className="text-fl-error-fg text-sm">{t('error')}</p>
                <Button type="button" variant="outline" onClick={() => void ask(failed)}>{t('retry')}</Button>
              </div>
            )}
          </div>
          <form onSubmit={submit} className="border-fl-border space-y-2 border-t p-3 sm:px-4">
            {history.length === 1 && !pending && !failed && (
              <Button type="button" variant="outline" size="sm" onClick={() => void ask(suggestion)}>
                {suggestion}
              </Button>
            )}
            <div className="flex items-center gap-2">
              <input
                type="text"
                className="border-fl-border bg-fl-bg text-fl-fg placeholder:text-fl-muted-2 min-w-0 flex-1 rounded-lg border px-3 py-2"
                maxLength={500}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder={t('placeholder')}
                aria-label={t('placeholder')}
              />
              <Button type="submit" size="icon-lg" aria-label={t('send')} disabled={!draft.trim() || Boolean(pending)}>
                <ArrowUp aria-hidden="true" />
              </Button>
            </div>
          </form>
        </div>
      </div>
    </section>
  )
}
