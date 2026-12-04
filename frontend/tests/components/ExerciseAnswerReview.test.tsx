import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ExerciseAnswerReview } from '@/components/lesson/ExerciseAnswerReview'

const { apiFetch } = vi.hoisted(() => ({ apiFetch: vi.fn() }))
vi.mock('@/lib/api', () => ({ apiFetch }))
vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))

describe('ExerciseAnswerReview', () => {
  it('starts on demand and includes the previous turn with a follow-up', async () => {
    apiFetch
      .mockResolvedValueOnce(Response.json({ reply: 'Use the **full form**.\n\n> Yes, they are.' }))
      .mockResolvedValueOnce(Response.json({ reply: 'A negative can be shortened.' }))
    render(
      <ExerciseAnswerReview
        exerciseId={12}
        language="en-GB"
        answer="they’re"
        expected="they are"
      />
    )

    expect(apiFetch).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'open' }))
    expect(await screen.findByText('full form', { selector: 'strong' })).toBeVisible()
    expect(screen.getByText('Yes, they are.', { selector: 'blockquote' })).toBeVisible()
    expect(screen.queryByText('initialQuestion')).not.toBeInTheDocument()
    fireEvent.change(screen.getByRole('textbox', { name: 'placeholder' }), {
      target: { value: 'What about a negative?' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'send' }))
    await screen.findByText('A negative can be shortened.')

    expect(apiFetch).toHaveBeenCalledTimes(2)
    const [url, options] = apiFetch.mock.calls[1]
    expect(url).toBe('/api/lessons/exercises/12/discussion')
    expect(JSON.parse(options.body)).toEqual({
      question: 'What about a negative?',
      history: [{ question: 'initialQuestion', reply: 'Use the **full form**.\n\n> Yes, they are.' }],
    })
  })
})
