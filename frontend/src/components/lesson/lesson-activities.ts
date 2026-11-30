interface ActivitySource {
  label: string
  exercise_ids: number[]
  illustration?: LessonIllustration
}

export interface LessonIllustration {
  src: string
  alt: string
  width: number
  height: number
  caption?: string
}

export interface LessonReading extends ActivitySource {
  kind: 'reading'
  paragraphs: string[]
}

export interface LessonRecording extends ActivitySource {
  kind: 'audio' | 'video'
  src: string
  captions?: { src: string; language: string; label: string }
}

export interface LessonImageActivity extends ActivitySource {
  kind: 'image'
  illustration: LessonIllustration
}

export type LessonActivity = LessonReading | LessonRecording | LessonImageActivity

export function getLessonIllustration(value: unknown): LessonIllustration | undefined {
  if (!value || typeof value !== 'object') return
  const { src, alt, width, height, caption } = value as Record<string, unknown>
  if (
    typeof src === 'string' &&
    /^\/(?:[\w-]+\/)*[\w.-]+\.(?:jpe?g|png|webp)$/.test(src) &&
    typeof alt === 'string' &&
    alt.trim() &&
    typeof width === 'number' &&
    Number.isSafeInteger(width) &&
    width > 0 &&
    typeof height === 'number' &&
    Number.isSafeInteger(height) &&
    height > 0
  ) {
    return {
      src, alt, width, height,
      ...(typeof caption === 'string' && caption.trim() && { caption: caption.trim() }),
    }
  }
}

function isLocalMediaPath(path: unknown): path is string {
  return (
    typeof path === 'string' &&
    /^\/(?:[\w-]+\/)*[\w.-]+\.(?:mp3|mp4|vtt|ogg|wav|webm)$/.test(path)
  )
}

export function getLessonActivities(content: Record<string, unknown>) {
  const source = content.activities ?? content.recordings
  const activities = new Map<number, LessonActivity>()
  if (!Array.isArray(source)) return activities
  for (const item of source) {
    if (
      !item ||
      typeof item.label !== 'string' ||
      !item.label.trim() ||
      !Array.isArray(item.exercise_ids) ||
      !item.exercise_ids.length ||
      !item.exercise_ids.every((id: unknown) => Number.isInteger(id))
    ) {
      continue
    }
    const { kind, label, exercise_ids: exerciseIds } = item
    const illustration = getLessonIllustration(item.illustration)
    const material = { label, exercise_ids: exerciseIds, illustration }
    let activity: LessonActivity
    if (kind === 'reading') {
      if (
        !Array.isArray(item.paragraphs) ||
        !item.paragraphs.length ||
        !item.paragraphs.every(
          (paragraph: unknown) =>
            typeof paragraph === 'string' && paragraph.trim()
        )
      ) {
        continue
      }
      activity = {
        kind,
        ...material,
        paragraphs: item.paragraphs,
      }
    } else if (kind === 'image') {
      if (!illustration) continue
      activity = { kind, ...material, illustration }
    } else {
      if ((kind !== 'audio' && kind !== 'video') || !isLocalMediaPath(item.src)) {
        continue
      }
      const captions = item.captions
      activity = {
        kind,
        src: item.src,
        ...material,
        ...(isLocalMediaPath(captions?.src) &&
          typeof captions.language === 'string' &&
          typeof captions.label === 'string' && { captions }),
      }
    }
    for (const id of activity.exercise_ids) {
      activities.set(id, activity)
    }
  }
  return activities
}
