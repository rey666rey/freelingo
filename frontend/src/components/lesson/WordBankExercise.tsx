'use client'

import { Fragment, useState, type DragEvent } from 'react'
import { GripVertical } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { TargetLanguageText } from '@/components/TargetLanguageText'
import { cn } from '@/lib/utils'

const tileTransferType = 'application/x-freelingo-word-tile'

function readArray(value: string): unknown[] {
  try {
    const parsed: unknown = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function readTiles(value: string, blanks: number, bankSize: number) {
  const parsed = readArray(value)
  const used = new Set<number>()
  return Array.from({ length: blanks }, (_, index) => {
    const tile = parsed[index]
    if (
      typeof tile !== 'number' ||
      !Number.isInteger(tile) ||
      tile < 0 ||
      tile >= bankSize ||
      used.has(tile)
    ) {
      return null
    }
    used.add(tile)
    return tile
  })
}

export function isWordBankAnswerComplete(
  question: string,
  options: string[] | null,
  value: string
) {
  const blanks = question.split('___').length - 1
  return blanks > 0 && readTiles(value, blanks, options?.length ?? 0).every((tile) => tile !== null)
}

interface Props {
  question: string
  options: string[]
  answer: string
  correctAnswer: string
  language: string
  disabled: boolean
  evaluated: boolean
  onChange: (value: string) => void
}

export function WordBankExercise({
  question,
  options,
  answer,
  correctAnswer,
  language,
  disabled,
  evaluated,
  onChange,
}: Props) {
  const t = useTranslations('lesson.wordBank')
  const [activeTile, setActiveTile] = useState<number | null>(null)
  const fragments = question.split('___')
  const slots = readTiles(answer, fragments.length - 1, options.length)
  const solution = evaluated ? readArray(correctAnswer) : []

  function placeTile(tile: number, slot: number) {
    if (disabled || !Number.isInteger(tile) || tile < 0 || tile >= options.length) return
    const next = [...slots]
    const previous = next.indexOf(tile)
    if (previous >= 0) next[previous] = next[slot]
    next[slot] = tile
    onChange(JSON.stringify(next))
    setActiveTile(null)
  }

  function activateSlot(slot: number) {
    if (disabled) return
    if (activeTile !== null) {
      placeTile(activeTile, slot)
    } else if (slots[slot] !== null) {
      onChange(JSON.stringify(slots.map((tile, index) => index === slot ? null : tile)))
    }
  }

  function startDrag(event: DragEvent<HTMLButtonElement>, tile: number) {
    event.dataTransfer.setData(tileTransferType, String(tile))
    event.dataTransfer.effectAllowed = 'move'
  }

  return (
    <div className="space-y-4">
      {!disabled && <p className="text-fl-muted-1 text-sm">{t('instructions')}</p>}
      <div className="flex flex-wrap gap-2" role="group" aria-label={t('words')}>
        {options.map((word, tile) => (
          <button
            key={tile}
            type="button"
            aria-pressed={activeTile === tile}
            aria-disabled={disabled || slots.includes(tile)}
            tabIndex={disabled || slots.includes(tile) ? -1 : undefined}
            onDragStart={(event) => startDrag(event, tile)}
            onClick={() => {
              if (!disabled && !slots.includes(tile)) {
                setActiveTile(activeTile === tile ? null : tile)
              }
            }}
            className={cn(
              'border-fl-border text-fl-fg inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 font-medium',
              disabled || slots.includes(tile) ? 'opacity-45' : 'hover:bg-fl-bg',
              activeTile === tile && 'border-fl-accent bg-fl-accent text-fl-accent-fg enabled:hover:bg-fl-accent'
            )}
          >
            {!disabled && !slots.includes(tile) && (
              <span draggable aria-hidden="true" className="text-fl-muted-2 cursor-grab">
                <GripVertical className="pointer-events-none size-4" />
              </span>
            )}
            <TargetLanguageText languageCode={language}>{word}</TargetLanguageText>
          </button>
        ))}
      </div>
      <div className="border-fl-border bg-fl-bg whitespace-pre-wrap rounded-lg border p-4 leading-loose">
        {fragments.map((fragment, index) => {
          const last = index === fragments.length - 1
          const tile = slots[index]
          const word = tile != null ? options[tile] : null
          const expected = solution[index]
          return (
            <Fragment key={index}>
              <TargetLanguageText languageCode={language}>{fragment}</TargetLanguageText>
              {!last && (
                <button
                  type="button"
                  aria-label={[t('blank', { number: index + 1 }), word].filter(Boolean).join(' · ')}
                  aria-disabled={disabled}
                  tabIndex={disabled ? -1 : undefined}
                  onDragStart={(event) => {
                    if (tile != null) startDrag(event, tile)
                  }}
                  onDragOver={(event) => {
                    if (!disabled && event.dataTransfer.types.includes(tileTransferType)) {
                      event.preventDefault()
                      event.dataTransfer.dropEffect = 'move'
                    }
                  }}
                  onDrop={(event) => {
                    const source = event.dataTransfer.getData(tileTransferType)
                    if (source !== '') {
                      event.preventDefault()
                      placeTile(Number(source), index)
                    }
                  }}
                  onClick={() => activateSlot(index)}
                  className={cn(
                    'border-fl-border text-fl-fg mx-0.5 inline-flex min-w-[4.5rem] items-center justify-center gap-1 rounded-md border px-2 py-0.5 text-sm leading-6',
                    !disabled && 'hover:border-fl-accent',
                    !word && 'border-dashed',
                    evaluated && word === expected && 'border-fl-success text-fl-success',
                    evaluated && word !== expected && 'border-fl-error-fg text-fl-error-fg'
                  )}
                >
                  {!disabled && tile != null && (
                    <span draggable aria-hidden="true" className="text-fl-muted-2 cursor-grab">
                      <GripVertical className="pointer-events-none size-4" />
                    </span>
                  )}
                  <TargetLanguageText languageCode={language}>{word ?? '___'}</TargetLanguageText>
                </button>
              )}
            </Fragment>
          )
        })}
      </div>
    </div>
  )
}
