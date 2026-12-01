import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import LessonPage from '@/app/(app)/lesson/[id]/page'

vi.mock('@/lib/features', () => ({ FLASHCARDS_ENABLED: true }))

const { mockApiFetch } = vi.hoisted(() => ({
  mockApiFetch: vi.fn(),
}))

vi.mock('@/lib/api', () => ({
  apiFetch: mockApiFetch,
}))

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => 'en',
}))

vi.mock('next/navigation', () => ({
  useParams: () => ({ id: '1' }),
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => '/lesson/1',
  useSearchParams: () => new URLSearchParams(),
}))

function selectWord(question: HTMLElement, word: string) {
  const text = question.firstChild!
  const offset = text.textContent!.indexOf(word)
  const range = document.createRange()
  range.setStart(text, offset)
  range.setEnd(text, offset + word.length)
  Object.assign(range, {
    getBoundingClientRect: () => new DOMRect(10, 20, 30, 10),
  })

  const selection = window.getSelection()!
  selection.removeAllRanges()
  selection.addRange(range)
}

const lesson = {
  id: 1,
  study_plan_id: 42,
  title: 'Lesson one',
  lesson_type: 'writing',
  cefr_level: 'B1',
  content: {},
  is_completed: false,
}

const exercises = [
  {
    id: 10,
    exercise_type: 'free_write',
    question: 'Primera pregunta',
    options: null,
    correct_answer: 'respuesta',
    explanation: null,
    native_explanation: null,
    user_answer: null,
    score: null,
    feedback: null,
    native_hint: null,
  },
  {
    id: 11,
    exercise_type: 'free_write',
    question: 'Segunda pregunta',
    options: null,
    correct_answer: 'respuesta dos',
    explanation: null,
    native_explanation: null,
    user_answer: null,
    score: null,
    feedback: null,
    native_hint: null,
  },
]

function mockApiFetchImplementation(url: string) {
  if (url === '/api/lessons/1/selection-translation') {
    return Promise.resolve(
      new Response(JSON.stringify({ translation: 'вопрос' }), { status: 200 })
    )
  }
  if (url === '/api/lessons/1') {
    return Promise.resolve(
      new Response(JSON.stringify({ lesson, exercises }), { status: 200 })
    )
  }
  if (url === '/api/study-plan/today') {
    return Promise.resolve(
      new Response(
        JSON.stringify({ progress_day: 1, total_days: 30, lessons: [] }),
        { status: 200 }
      )
    )
  }
  if (url.startsWith('/api/grammar')) {
    return Promise.resolve(
      new Response(JSON.stringify({ topics: [] }), { status: 200 })
    )
  }
  if (url === '/api/lessons/exercises/10/answer') {
    return Promise.resolve(
      new Response(JSON.stringify({ score: 1, feedback: 'Great job' }), {
        status: 200,
      })
    )
  }
  return Promise.resolve(new Response(JSON.stringify({}), { status: 200 }))
}

async function selectWordInQuestion(word: string, questionText: string) {
  const question = await screen.findByText(questionText)
  // Flush the initial question-change effect before creating a selection.
  await act(async () => {})
  fireEvent.pointerDown(question)
  selectWord(question, word)
  fireEvent.pointerUp(question)
  fireEvent(document, new Event('selectionchange'))
  await screen.findByText('вопрос')
}

async function submitCurrentAnswer(answer: string) {
  const textarea = screen.getByPlaceholderText('yourAnswer')
  fireEvent.change(textarea, { target: { value: answer } })
  const submit = screen.getByRole('button', { name: 'submitAnswer' })
  expect(textarea).toHaveValue(answer)
  expect(submit).toBeEnabled()
  fireEvent.click(submit)
  await waitFor(() => {
    expect(
      mockApiFetch.mock.calls.some(
        ([calledUrl]) => calledUrl === '/api/lessons/exercises/10/answer'
      )
    ).toBe(true)
  })
  await screen.findByText('Great job')
}

describe('Lesson page word tooltip', () => {
  beforeAll(() => {
    Element.prototype.scrollIntoView = vi.fn()
  })

  beforeEach(() => {
    mockApiFetch.mockReset()
    mockApiFetch.mockImplementation(mockApiFetchImplementation)
  })

  it('keeps the word tooltip open when the exercises array is replaced without navigation', async () => {
    render(<LessonPage />)

    await selectWordInQuestion('pregunta', 'Primera pregunta')
    expect(screen.getByRole('button', { name: /saveWord/ })).toBeInTheDocument()

    // Submitting the answer replaces the current exercise item in `exercises`
    // without changing `currentExercise` — this must not close the tooltip.
    await submitCurrentAnswer('respuesta')

    expect(screen.getByText('вопрос')).toBeInTheDocument()
  })

  it('dismisses the word tooltip when navigating to the next exercise', async () => {
    render(<LessonPage />)

    await selectWordInQuestion('pregunta', 'Primera pregunta')
    expect(screen.getByText('вопрос')).toBeInTheDocument()

    await submitCurrentAnswer('respuesta')

    fireEvent.click(screen.getByRole('button', { name: /next/i }))
    await screen.findByText('Segunda pregunta')

    expect(screen.queryByText('вопрос')).not.toBeInTheDocument()
  })

  it('dismisses a selection made while question regeneration is pending', async () => {
    let resolveRegeneration!: (response: Response) => void
    mockApiFetch.mockImplementation((url: string) =>
      url === '/api/lessons/exercises/10/regenerate'
        ? new Promise<Response>((resolve) => { resolveRegeneration = resolve })
        : mockApiFetchImplementation(url)
    )
    render(<LessonPage />)
    await screen.findByText('Primera pregunta')
    fireEvent.click(screen.getByRole('button', { name: 'regenerateExercise' }))
    await selectWordInQuestion('pregunta', 'Primera pregunta')
    expect(screen.getByText('вопрос')).toBeInTheDocument()
    await act(async () => {
      resolveRegeneration(new Response(JSON.stringify({
        ...exercises[0], question: 'Una pregunta nueva',
      }), { status: 200 }))
    })
    await screen.findByText('Una pregunta nueva')
    expect(screen.queryByText('вопрос')).not.toBeInTheDocument()
  })
})
