import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { LessonVideoPlayer } from '@/components/lesson/LessonVideoPlayer'

const { apiFetch } = vi.hoisted(() => ({ apiFetch: vi.fn() }))
vi.mock('@/lib/api', () => ({ apiFetch }))
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }))

it('waits for Play and hands the video URL to the browser without downloading a blob', async () => {
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
  apiFetch.mockResolvedValueOnce(new Response(null, { status: 204 }))
  const { container } = render(
    <LessonVideoPlayer
      recording={{
        kind: 'video',
        label: 'Vox Pop',
        exercise_ids: [1],
        src: '/api/empower/media/01/vox.mp4',
      }}
    />
  )

  const video = container.querySelector('video')
  expect(video).not.toHaveAttribute('src')
  expect(apiFetch).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'playVideo' }))

  await waitFor(() => expect(video).toHaveAttribute('src', '/api/empower/playback/01/vox.mp4'))
  expect(apiFetch).toHaveBeenCalledExactlyOnceWith(
    '/api/empower/playback/01/vox.mp4',
    expect.objectContaining({ method: 'POST' })
  )
  expect(play).toHaveBeenCalledOnce()
})
