import Image from 'next/image'
import type { LessonIllustration as Illustration } from './lesson-activities'
import { useCourseMedia } from './useCourseMedia'

export function LessonIllustration({
  illustration,
  language,
}: {
  illustration: Illustration
  language: string
}) {
  const { caption, src, ...imageProps } = illustration
  const { url, error } = useCourseMedia(src)
  if (error) return <p lang={language}>{imageProps.alt}</p>
  if (!url) return null
  const image = (
    <Image
      {...imageProps}
      alt={imageProps.alt}
      src={url}
      lang={language}
      unoptimized
      className="border-fl-border block h-auto w-full max-w-lg rounded-lg border"
    />
  )

  if (!caption) return image

  return (
    <figure className="space-y-2">
      {image}
      <figcaption lang={language} className="text-fl-muted-1 text-sm">
        {caption}
      </figcaption>
    </figure>
  )
}
