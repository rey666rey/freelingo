import { useId, type Ref } from 'react'
import { RotateCw } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { TargetLanguageText } from '@/components/TargetLanguageText'
import { AudioPlayer } from '@/components/ui/AudioPlayer'
import styles from './vocabulary-flashcard.module.css'

interface Props {
  buttonRef: Ref<HTMLButtonElement>
  headword: string
  meaning: string
  language: string
  meaningLanguage: string
  audioUrl?: string | null
  meaningFirst: boolean
  flipped: boolean
  dropping: boolean
  onFlip: () => void
  onDropComplete: () => void
}

export function VocabularyFlashcard({
  buttonRef,
  headword,
  meaning,
  language,
  meaningLanguage,
  audioUrl,
  meaningFirst,
  flipped,
  dropping,
  onFlip,
  onDropComplete,
}: Props) {
  const t = useTranslations('vocabulary.practice')
  const promptId = useId()
  const showingMeaning = meaningFirst !== flipped
  const visibleLanguage = showingMeaning ? meaningLanguage : language
  const faces = meaningFirst
    ? [{ text: meaning, lang: meaningLanguage }, { text: headword, lang: language }]
    : [{ text: headword, lang: language }, { text: meaning, lang: meaningLanguage }]

  return (
    <div
      className={`${styles.card} relative min-w-0`}
      data-dropping={dropping}
      onAnimationEnd={(event) => {
        if (dropping && event.target === event.currentTarget) onDropComplete()
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        onClick={onFlip}
        disabled={dropping}
        aria-label={t('flip')}
        aria-describedby={promptId}
        aria-pressed={flipped}
        className={`${styles.frame} block w-full rounded-2xl text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background`}
      >
        <span className={styles.faces} data-flipped={flipped}>
          {faces.map(({ text, lang }, index) => (
            <span
              key={index}
              aria-hidden="true"
              className={`${styles.face} border-fl-border bg-fl-surface text-fl-fg flex items-center justify-center rounded-2xl border px-3 py-16 text-center shadow-sm sm:px-12`}
            >
              <TargetLanguageText
                languageCode={lang}
                className="text-[clamp(1.6rem,4vw,3.6rem)] leading-tight font-semibold break-words"
              >
                {text}
              </TargetLanguageText>
            </span>
          ))}
        </span>
        <span
          aria-hidden="true"
          className="text-fl-muted-2 absolute inset-x-1 bottom-5 flex items-center justify-center gap-1.5 text-center text-xs sm:gap-2 sm:text-sm"
        >
          <RotateCw className="size-3.5 shrink-0" />
          {t('flip')}
        </span>
      </button>
      <TargetLanguageText
        id={promptId}
        languageCode={visibleLanguage}
        aria-live="polite"
        className="sr-only"
      >
        {faces[flipped ? 1 : 0].text}
      </TargetLanguageText>
      {audioUrl && !showingMeaning && !dropping && (
        <div className="absolute top-3 left-3 sm:top-5 sm:left-5">
          <AudioPlayer
            text={headword}
            labelText={headword}
            audioUrl={audioUrl}
            fallbackToTts
            className="min-h-10 min-w-10"
          />
        </div>
      )}
    </div>
  )
}
