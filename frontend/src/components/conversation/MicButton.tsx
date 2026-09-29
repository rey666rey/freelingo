import { useTranslations } from 'next-intl'
import type { ConvStatus } from './StatusIndicator'

interface Props {
  status: ConvStatus
  sessionActive?: boolean
  onStart: () => void
  onStop: () => void
}

export default function MicButton({ status, onStart, onStop }: Props) {
  const t = useTranslations('conversation')

  if (status === 'loading') {
    return (
      <button
        disabled
        className="border-fl-border bg-fl-surface flex h-16 w-16 items-center justify-center rounded-full border-2 opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        aria-label={t('statusLoading')}
      >
        <span className="text-fl-muted-2 animate-pulse font-sans text-xl">
          ◌
        </span>
      </button>
    )
  }

  if (status === 'warming') {
    return (
      <button
        disabled
        className="border-fl-border bg-fl-surface flex h-16 w-16 items-center justify-center rounded-full border-2 opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        aria-label={t('statusWarming')}
      >
        <span className="text-fl-muted-2 animate-pulse font-sans text-xl">
          ○
        </span>
      </button>
    )
  }

  if (status === 'connecting') {
    return (
      <button
        disabled
        className="border-fl-border bg-fl-surface flex h-16 w-16 items-center justify-center rounded-full border-2 opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        aria-label={t('statusConnecting')}
      >
        <span className="text-fl-muted-2 animate-pulse font-sans text-xl">
          ○
        </span>
      </button>
    )
  }

  if (status === 'ready') {
    return (
      <button
        onClick={onStart}
        className="px-8 py-3 font-sans text-sm font-bold transition-colors bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-hover-foreground active:bg-primary-hover active:text-primary-hover-foreground rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        {t('start')}
      </button>
    )
  }

  if (status === 'live') {
    return (
      <button
        onClick={onStop}
        className="border-fl-error/60 bg-fl-surface hover:bg-fl-error/10 group flex h-16 w-16 items-center justify-center rounded-full border-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        aria-label={t('stop')}
        title={t('stop')}
      >
        <span className="text-fl-error font-sans text-lg transition-transform group-hover:scale-110">
          ■
        </span>
      </button>
    )
  }

  // ended or error → offer restart
  return (
    <button
      onClick={onStart}
      className="border-fl-border text-fl-muted-2 hover:text-fl-fg hover:border-fl-border-2 border px-8 py-3 font-sans text-sm transition-colors rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      {t('startNew')}
    </button>
  )
}
