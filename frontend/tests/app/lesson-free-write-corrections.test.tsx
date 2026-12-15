import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ElementType, HTMLAttributes, ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  apiFetch: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  useParams: () => ({ id: '1' }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/lesson/1',
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock('next/link', () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}))
vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => 'en',
}))
vi.mock('@/lib/api', () => ({ apiFetch: mocks.apiFetch }))
vi.mock('@/store/auth', () => ({
  useAuthStore: (selector: (state: object) => unknown) =>
    selector({ user: { username: 'learner', native_language: 'en' } }),
  isSubscribed: () => true,
  isFreemiumTrialActive: () => false,
}))
vi.mock('@/store/language', () => ({
  useLanguageStore: (selector: (state: object) => unknown) =>
    selector({ activeLanguage: { code: 'de-DE' } }),
}))
vi.mock('@/store/config', () => ({
  useConfigStore: (selector: (state: object) => unknown) =>
    selector({ stripeEnabled: false }),
}))
vi.mock('@/store/freemium', () => ({
  useFreemiumStore: (selector: (state: object) => unknown) =>
    selector({ status: null, fetchStatus: vi.fn() }),
}))
vi.mock('@/store/progress', () => ({
  useProgressStore: (selector: (state: object) => unknown) =>
    selector({ completeLesson: vi.fn() }),
}))
vi.mock('@/data/grammar', () => ({
  getGrammarTopics: () => Promise.resolve([]),
}))
vi.mock('@/components/billing/PaywallBanner', () => ({
  PaywallBanner: () => null,
}))
vi.mock('@/components/billing/FreemiumQuotaBanner', () => ({
  FreemiumQuotaBanner: () => null,
}))
vi.mock('@/components/ui/AudioPlayer', () => ({ AudioPlayer: () => <button>generated-audio</button> }))
vi.mock('@/components/ui/dialogue-audio-player', () => ({
  DialogueAudioPlayer: () => <button>dialogue-audio</button>,
}))
vi.mock('@/components/ui/VoiceRecorder', () => ({
  VoiceRecorder: () => null,
}))
vi.mock('@/components/ui/confirm-dialog', () => ({
  ConfirmDialog: () => null,
}))
vi.mock('@/components/ui/WordTooltip', () => ({
  WordTooltip: () => null,
  useWordSave: () => ({
    selectedWord: null,
    tooltipPos: null,
    saveState: 'idle',
    handleTextSelection: vi.fn(),
    handleSaveWord: vi.fn(),
    dismissTooltip: vi.fn(),
  }),
}))
vi.mock('@/components/ui/page-loading', () => ({ PageLoading: () => null }))
vi.mock('@/components/reviews/ReviewPrompt', () => ({
  ReviewPrompt: () => null,
  getReviewPromptDismissal: () => ({ count: 0, lastDismissedAt: null }),
}))
vi.mock('@/components/TargetLanguageText', () => ({
  TargetLanguageText: ({
    children,
    as: Component = 'div',
    languageCode,
    reading,
    translation,
    ...props
  }: {
    children: ReactNode
    as?: ElementType
    languageCode?: string | null
    reading?: string | null
    translation?: string | null
  } & HTMLAttributes<HTMLElement>) => {
    void languageCode
    void reading
    void translation
    return <Component {...props}>{children}</Component>
  },
}))

import LessonPage from '@/app/(app)/lesson/[id]/page'

const ANSWER = 'Ich habe viele abenteuer gehabt. Ich bin mit auto gefahren.'

const CORRECTIONS = [
  {
    original: 'abenteuer',
    corrected: 'Abenteuer',
    explanation: 'Nouns are capitalized in German.',
    severity: 'style' as const,
  },
  {
    original: 'mit auto',
    corrected: 'mit dem Auto',
    explanation: "Dative article after 'mit'.",
    severity: 'minor' as const,
  },
  {
    original: 'Deutschalnd',
    corrected: 'Deutschland',
    explanation: 'Spelling of the country name.',
    severity: 'major' as const,
  },
]

function jsonResponse(data: unknown) {
  return new Response(JSON.stringify(data), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

function lessonDetail(overrides: {
  isCompleted?: boolean
  lesson?: Record<string, unknown>
  exercise?: Record<string, unknown>
}) {
  return {
    lesson: {
      id: 1,
      study_plan_id: 1,
      title: 'Meine letzte Reise',
      lesson_type: 'writing',
      cefr_level: 'A2',
      content: {},
      is_completed: overrides.isCompleted ?? false,
      ...overrides.lesson,
    },
    exercises: [
      {
        id: 10,
        exercise_type: 'free_write',
        question: 'Describe your last trip.',
        options: ['grammar'],
        correct_answer: 'Sample answer.',
        explanation: null,
        native_explanation: null,
        user_answer: null,
        score: null,
        feedback: null,
        corrections: null,
        native_hint: null,
        ...overrides.exercise,
      },
    ],
  }
}

function mockApi(
  detail: ReturnType<typeof lessonDetail>,
  answerResult?: Record<string, unknown>,
  remediationResult?: Record<string, unknown>
) {
  mocks.apiFetch.mockImplementation((url: string) => {
    if (url === '/api/lessons/1') return Promise.resolve(jsonResponse(detail))
    if (url === '/api/lessons/exercises/10/answer') {
      return Promise.resolve(jsonResponse(answerResult ?? {}))
    }
    if (url === '/api/lessons/exercises/10/remediation') {
      return Promise.resolve(jsonResponse(remediationResult ?? {}))
    }
    return Promise.resolve(new Response(null, { status: 404 }))
  })
}

async function submitFreeWriteAnswer() {
  const textarea = await screen.findByPlaceholderText('yourAnswer')
  // The field can appear before the initial answer-restoration effect flushes.
  await act(async () => {})
  fireEvent.change(textarea, { target: { value: ANSWER } })
  const submit = screen.getByRole('button', { name: 'submitAnswer' })
  expect(textarea).toHaveValue(ANSWER)
  expect(submit).toBeEnabled()
  fireEvent.click(submit)
}

function annotatedBlock(container: HTMLElement): HTMLElement {
  const del = container.querySelector('del') as HTMLElement
  return del.closest('.whitespace-pre-wrap') as HTMLElement
}

// The score badge is the labelled icon rendered next to the answer field.
function scoreBadge(label: string): HTMLElement {
  return screen.getByRole('img', { name: label })
}

describe('LessonPage free-write corrections', () => {
  beforeEach(() => {
    mocks.apiFetch.mockReset()
  })

  it('renders inline annotations, the corrections list and the amber state after evaluation', async () => {
    mockApi(lessonDetail({}), {
      id: 10,
      score: 0.8,
      feedback: 'Great job!',
      correct_answer: 'Sample answer.',
      corrections: CORRECTIONS,
    })
    const { container } = render(<LessonPage />)

    expect(await screen.findByText('criteria')).toBeInTheDocument()
    expect(screen.getByText('grammar')).toBeInTheDocument()

    await submitFreeWriteAnswer()

    await waitFor(() =>
      expect(screen.queryByPlaceholderText('yourAnswer')).toBeNull()
    )
    expect(mocks.apiFetch).toHaveBeenCalledWith(
      '/api/lessons/exercises/10/answer',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ answer: ANSWER }),
      })
    )

    const block = annotatedBlock(container)
    expect(block.textContent).toBe(
      'Ich habe viele abenteuer Abenteuer gehabt. Ich bin mit auto mit dem Auto gefahren.'
    )
    expect(block.className).toContain('border-fl-warning/50')
    const inlineDeletions = Array.from(block.querySelectorAll('del')).map(
      (el) => el.textContent
    )
    const inlineInsertions = Array.from(block.querySelectorAll('ins')).map(
      (el) => el.textContent
    )
    expect(inlineDeletions).toEqual(['abenteuer', 'mit auto'])
    expect(inlineInsertions).toEqual(['Abenteuer', 'mit dem Auto'])

    expect(scoreBadge('corrections')).toHaveClass('text-fl-warning')

    // Corrections list shows every correction, including the one whose
    // fragment does not occur in the answer.
    const list = screen.getByText('corrections').closest('div') as HTMLElement
    const items = list.querySelectorAll('li')
    expect(items).toHaveLength(3)
    expect(items[2].querySelector('del')?.textContent).toBe('Deutschalnd')
    expect(items[2].querySelector('ins')?.textContent).toBe('Deutschland')
    expect(items[2].textContent).toContain('Spelling of the country name.')
    expect(screen.getByText('severityStyle')).toBeInTheDocument()
    expect(screen.getByText('severityMinor')).toBeInTheDocument()
    expect(screen.getByText('severityMajor')).toBeInTheDocument()
    for (const item of items) {
      expect(item.querySelector('del')).toHaveClass('text-fl-error-fg')
      expect(item.querySelector('ins')).toHaveClass('text-fl-success')
      expect(item.querySelector('p')).toHaveClass('text-fl-label')
      expect(item.querySelector('p')).not.toHaveClass('text-sm')
      expect(item.querySelector('p:last-child')).toHaveClass('text-sm')
    }
    expect(screen.getByText('Great job!')).toBeInTheDocument()
  })

  it('renders persisted corrections when reviewing a completed lesson', async () => {
    mockApi(
      lessonDetail({
        isCompleted: true,
        exercise: {
          user_answer: ANSWER,
          score: 0.8,
          feedback: 'Great job!',
          corrections: CORRECTIONS,
        },
      })
    )
    const { container } = render(<LessonPage />)

    await screen.findByText('corrections')

    expect(screen.queryByPlaceholderText('yourAnswer')).toBeNull()
    const block = annotatedBlock(container)
    expect(block.className).toContain('border-fl-warning/50')
    expect(
      Array.from(block.querySelectorAll('ins')).map((el) => el.textContent)
    ).toEqual(['Abenteuer', 'mit dem Auto'])
    expect(scoreBadge('corrections')).toHaveClass('text-fl-warning')
    expect(
      screen.getByText('corrections').closest('div')?.querySelectorAll('li')
    ).toHaveLength(3)
  })

  it('keeps the red state and no corrections list for the unevaluated fallback', async () => {
    mockApi(lessonDetail({}), {
      id: 10,
      score: 0.5,
      feedback: 'Could not evaluate the answer.',
      correct_answer: 'Sample answer.',
      corrections: null,
    })
    const { container } = render(<LessonPage />)

    await submitFreeWriteAnswer()

    await screen.findByText('Could not evaluate the answer.')
    const textarea = screen.getByPlaceholderText('yourAnswer')
    expect(textarea).toBeDisabled()
    expect(textarea.className).toContain('border-fl-error-fg/50')
    expect(scoreBadge('incorrect')).toHaveClass('text-fl-error-fg')
    expect(screen.queryByRole('img', { name: 'corrections' })).toBeNull()
    expect(screen.queryByText('corrections')).toBeNull()
    expect(container.querySelector('del')).toBeNull()
  })

  it('shows a partial score without corrections as red', async () => {
    mockApi(lessonDetail({}), {
      id: 10,
      score: 0.8,
      feedback: 'Good.',
      correct_answer: 'Sample answer.',
      corrections: [],
    })
    render(<LessonPage />)

    await submitFreeWriteAnswer()

    await screen.findByText('Good.')
    expect(scoreBadge('incorrect')).toHaveClass('text-fl-error-fg')
    expect(screen.queryByText('corrections')).toBeNull()
  })

  it('lets the learner practise a correction and updates the score without another answer submission', async () => {
    mockApi(
      lessonDetail({
        exercise: {
          user_answer: ANSWER,
          score: 0.8,
          feedback: 'Good.',
          corrections: CORRECTIONS,
        },
      }),
      undefined,
      {
        is_correct: true,
        feedback: 'Correct use of the dative article.',
        suggested_answer: null,
        correction_index: 1,
        previous_score: 0.8,
        new_score: 0.83,
        score_recovery: 0.03,
        xp_earned: 0,
      }
    )
    render(<LessonPage />)

    const actions = await screen.findAllByRole('button', {
      name: 'remediationAction',
    })
    expect(actions).toHaveLength(2)
    fireEvent.click(actions[0])
    fireEvent.change(screen.getByPlaceholderText('remediationPlaceholder'), {
      target: { value: 'Ich fahre mit dem Bus.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'remediationSubmit' }))

    await screen.findByText('remediationCompleted')
    expect(
      screen.getByText('Correct use of the dative article.')
    ).toBeInTheDocument()
    expect(screen.getByText('83%')).toBeInTheDocument()
    expect(mocks.apiFetch).toHaveBeenCalledWith(
      '/api/lessons/exercises/10/remediation',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          correction_index: 1,
          answer: 'Ich fahre mit dem Bus.',
        }),
      })
    )
  })

  it('splits a dense native-language explanation into readable paragraphs', async () => {
    mockApi(
      lessonDetail({
        lesson: {
          content: {
            explanation: { text: 'Short target-language explanation.' },
            native_explanation: {
              text: 'Первое короткое предложение. Второе короткое предложение. Третье короткое предложение. Четвёртое короткое предложение. Пятое короткое предложение.',
            },
          },
        },
      })
    )
    render(<LessonPage />)

    expect(
      await screen.findByText(
        'Первое короткое предложение. Второе короткое предложение.'
      )
    ).toBeInTheDocument()
    expect(
      screen.queryByText(
        'Первое короткое предложение. Второе короткое предложение. Третье короткое предложение. Четвёртое короткое предложение. Пятое короткое предложение.'
      )
    ).toBeNull()
  })

  it('keeps listening lesson transcripts hidden while retaining audio playback', async () => {
    mockApi(
      lessonDetail({
        lesson: {
          lesson_type: 'listening',
          content: {
            explanation: {
              text: 'Listen to the dialogue.',
              dialogue: [
                { speaker: 'Mia', voice: 'female', text: 'Do you work?' },
                { speaker: 'Ben', voice: 'male', text: 'Yes, I do.' },
              ],
              key_points: ['The dialogue uses present simple.'],
              examples: [
                { sentence: 'Do you work?', note: 'A question form.' },
              ],
            },
            native_explanation: {
              text: 'Мия спрашивает Бена о работе.',
            },
          },
        },
      })
    )
    render(<LessonPage />)

    expect(await screen.findByText('tapToListen')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'dialogue-audio' })
    ).toBeInTheDocument()
    expect(screen.queryByText('Do you work?')).toBeNull()
    expect(screen.queryByText('Yes, I do.')).toBeNull()
    expect(screen.queryByText('The dialogue uses present simple.')).toBeNull()
    expect(screen.queryByText('Мия спрашивает Бена о работе.')).toBeNull()
  })
})


vi.mock('@/components/lesson/useCourseMedia', () => ({
  useCourseMedia: (url?: string) => ({ url }),
}))

describe('Empower lesson results and recordings', () => {
  const hint = 'Listen to the recording again.'
  const content = { authored: true, explanation: { text: 'Review greetings.' } }
  const question = {
    exercise_type: 'multiple_choice',
    question: 'Are you students? Yes, ___.',
    options: ['we are', 'we is'],
    correct_answer: 'we are',
    explanation: hint,
    score: 1,
    user_answer: 'we are',
    feedback: 'Правильно!',
  }

  it.each(['review', 'listening'])('skips intro audio and hints for correct unbound questions in %s', async lesson_type => {
    mockApi(lessonDetail({ isCompleted: true, lesson: { lesson_type, content }, exercise: question }))
    render(<LessonPage />)
    expect(await screen.findByText('Правильно!')).toBeInTheDocument()
    expect(screen.queryByText(hint)).toBeNull()
    expect(screen.queryByText('generated-audio')).toBeNull()
  })

  it('retries one saved question without submitting its neighbours', async () => {
    const detail = lessonDetail({ isCompleted: true, lesson: { content }, exercise: question })
    detail.exercises.push({ ...detail.exercises[0], id: 11 })
    mockApi(detail, { score: 0, feedback: 'Try again' })
    render(<LessonPage />)
    const buttons = await screen.findAllByText('Решить заново')
    fireEvent.click(buttons[0])
    fireEvent.click(screen.getAllByRole('button', { name: 'we is' })[0])
    fireEvent.click(screen.getByText('submitAnswer'))
    expect(await screen.findByText(hint)).toBeInTheDocument()
    expect(screen.getAllByText('Правильно!')).toHaveLength(1)
    const calls = mocks.apiFetch.mock.calls.filter(([url]) => url.endsWith('/answer'))
    expect(calls).toHaveLength(1)
    expect(calls[0][0]).toBe('/api/lessons/exercises/10/answer')
    expect(JSON.parse(calls[0][1].body)).toEqual({ answer: 'we is', retry: true })
  })

  it('can cancel a retry after a failed check without losing the saved result', async () => {
    mockApi(lessonDetail({
      isCompleted: true, lesson: { content },
      exercise: { score: 1, feedback: 'Excellent!', user_answer: ANSWER },
    }))
    render(<LessonPage />)
    fireEvent.click(await screen.findByText('Решить заново'))
    mocks.apiFetch.mockResolvedValueOnce(new Response(null, { status: 503 }))
    const field = screen.getByPlaceholderText('yourAnswer')
    fireEvent.change(field, { target: { value: 'New draft' } })
    fireEvent.click(screen.getByText('submitAnswer'))
    expect(await screen.findByText(/Сейчас не удалось/)).toBeInTheDocument()
    expect(field).toHaveValue('New draft')
    fireEvent.click(screen.getByText('Отменить повтор'))
    expect(screen.getByText('Excellent!')).toBeInTheDocument()
  })

  it('returns to an earlier activity and preserves the saved answers', async () => {
    const detail = lessonDetail({ lesson: { content }, exercise: question })
    detail.exercises.push({ ...lessonDetail({}).exercises[0], id: 11 })
    mockApi(detail)
    render(<LessonPage />)
    fireEvent.click(await screen.findByText('← Назад'))
    expect(screen.getByText('Правильно!')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Задание 2' }))
    expect(screen.getByPlaceholderText('yourAnswer')).toBeInTheDocument()
  })

  it('opens grammar topics beside the questions without asking Lingu', async () => {
    const rules = ['Places', 'Possessives'].map(name => ({ name, text: name, example: 'It is.' }))
    mockApi(lessonDetail({
      lesson: { content: { authored: true, explanation: { authored_grammar: { title: 'Unit', rules } } } },
      exercise: { ...question, score: 0, user_answer: 'we is', feedback: null },
    }))
    const { container } = render(<LessonPage />)
    expect(await screen.findByText('Посмотреть правило')).toBeInTheDocument()
    const topics = container.querySelectorAll('.ruleRail details')
    expect(topics[0]).toHaveAttribute('open')
    fireEvent.click(topics[1].querySelector('summary')!)
    expect(topics[1]).toHaveAttribute('open')
    expect(topics[0]).not.toHaveAttribute('open')
    expect(mocks.apiFetch.mock.calls.some(([url]) => url.endsWith('/discussion'))).toBe(false)
  })

  it('keeps linked audio and shares a hint only among incorrect answers', async () => {
    const src = '/api/empower/media/01/wb-01-07.mp3'
    const activities = [{ kind: 'audio', label: 'WB 01.07', src, exercise_ids: [10, 11, 12] }]
    const detail = lessonDetail({
      isCompleted: true,
      lesson: { lesson_type: 'review', content: { ...content, activities } },
      exercise: { ...question, score: 0, user_answer: 'we is', feedback: null },
    })
    detail.exercises.push({ ...detail.exercises[0], id: 11 },
      { ...lessonDetail({ exercise: question }).exercises[0], id: 12 })
    mockApi(detail)
    render(<LessonPage />)
    expect(await screen.findByLabelText('WB 01.07')).toHaveAttribute('src', src)
    expect(screen.getAllByText(hint)).toHaveLength(1)
    expect(screen.getByText('Подсказка к вопросам 1, 2')).toBeInTheDocument()
  })

  it('omits the listening prompt and hint for a completed writing task', async () => {
    mockApi(lessonDetail({
      isCompleted: true,
      lesson: { lesson_type: 'listening', content },
      exercise: { score: 1, user_answer: ANSWER, explanation: hint, feedback: 'Excellent!' },
    }))
    render(<LessonPage />)
    expect(await screen.findByText('Excellent!')).toBeInTheDocument()
    expect(screen.queryByText('tapToListen')).toBeNull()
    expect(screen.queryByText('generated-audio')).toBeNull()
    expect(screen.queryByText(hint)).toBeNull()
  })
})
