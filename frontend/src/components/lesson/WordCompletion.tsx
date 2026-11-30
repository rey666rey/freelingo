'use client'

import { useRef, useState, type KeyboardEvent } from 'react'
import { useTranslations } from 'next-intl'
import { TargetLanguageText } from '@/components/TargetLanguageText'

interface Props {
  pattern: string
  savedAnswer: string | null
  language: string
  disabled: boolean
  onChange: (answer: string) => void
}

export function WordCompletion({
  pattern,
  savedAnswer,
  language,
  disabled,
  onChange,
}: Props) {
  const t = useTranslations('lesson.wordBank')
  const letters = Array.from(pattern)
  const blanks = letters.flatMap((letter, index) => (letter === '_' ? [index] : []))
  const [answers, setAnswers] = useState<string[]>([])
  const inputs = useRef<(HTMLInputElement | null)[]>([])

  function focusBlank(number: number) {
    const input = inputs.current[number]
    input?.focus()
    input?.select()
  }

  function updateAnswers(next: string[]) {
    setAnswers(next)
    const complete = blanks.every((index) => next[index])
    onChange(
      complete
        ? letters.map((letter, index) => (letter === '_' ? next[index] : letter)).join('')
        : ''
    )
  }

  function enterLetters(number: number, value: string) {
    const next = [...answers]
    if (!value) {
      next[blanks[number]] = ''
      updateAnswers(next)
      return
    }

    const typed = (value.match(/\p{L}/gu) ?? []).slice(0, blanks.length - number)
    if (!typed.length) return

    typed.forEach((letter, offset) => {
      next[blanks[number + offset]] = letter
    })
    updateAnswers(next)
    focusBlank(Math.min(number + typed.length, blanks.length - 1))
  }

  function handleKey(event: KeyboardEvent<HTMLInputElement>, number: number) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.nativeEvent.isComposing) return

    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      focusBlank(number + (event.key === 'ArrowLeft' ? -1 : 1))
    } else if (event.key === 'Backspace' && !answers[blanks[number]] && number > 0) {
      event.preventDefault()
      const next = [...answers]
      next[blanks[number - 1]] = ''
      updateAnswers(next)
      focusBlank(number - 1)
    }
  }

  if (savedAnswer !== null) {
    return (
      <TargetLanguageText as="p" languageCode={language} className="text-fl-fg text-base">
        {savedAnswer}
      </TargetLanguageText>
    )
  }

  return (
    <div
      role="group"
      aria-label={pattern}
      lang={language}
      className="text-fl-fg flex min-w-0 flex-wrap items-baseline gap-0.5 text-base font-medium"
    >
      {letters.map((letter, index) => {
        const number = blanks.indexOf(index)
        return number < 0 ? (
          <TargetLanguageText key={index} languageCode={language}>{letter}</TargetLanguageText>
        ) : (
          <input
            key={index}
            ref={(input) => { inputs.current[number] = input }}
            type="text"
            aria-label={t('blank', { number: number + 1 })}
            value={answers[index] ?? ''}
            size={1}
            placeholder="_"
            disabled={disabled}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            onFocus={(event) => event.currentTarget.select()}
            onClick={(event) => event.currentTarget.select()}
            onKeyDown={(event) => handleKey(event, number)}
            onChange={(event) => enterLetters(number, event.target.value)}
            onPaste={(event) => {
              event.preventDefault()
              enterLetters(number, event.clipboardData.getData('text'))
            }}
            className="border-fl-border bg-fl-bg text-fl-fg placeholder:text-fl-muted-2 focus-visible:outline-ring w-6 rounded border px-0 py-1 text-center focus-visible:outline-2"
          />
        )
      })}
    </div>
  )
}
