import { AudioPlayer } from '@/components/ui/AudioPlayer'

interface Props {
  option: string
  clips?: unknown
}

export function LessonOptionAudio({ option, clips }: Props) {
  const clip =
    clips && typeof clips === 'object' && Object.hasOwn(clips, option)
      ? (clips as Record<string, unknown>)[option]
      : undefined
  const audioUrl =
    typeof clip === 'string' && /^\/(?:[\w-]+\/)*[\w-]+\.mp3$/.test(clip)
      ? clip
      : undefined

  if (!option.trim() || (clip !== true && !audioUrl)) return null

  return (
    <AudioPlayer
      text={option}
      audioUrl={audioUrl}
      className="w-10 shrink-0 self-stretch"
      labelText={option}
    />
  )
}
