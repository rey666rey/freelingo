import { render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  apiFetch: vi.fn(),
  getCurriculumUnits: vi.fn(),
  router: { push: vi.fn() },
}))

vi.mock('next/navigation', () => ({
  useRouter: () => mocks.router,
}))
vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}))
vi.mock('@/lib/api', () => ({ apiFetch: mocks.apiFetch }))
vi.mock('@/store/language', () => ({
  useLanguageStore: (selector: (state: object) => unknown) =>
    selector({ activeLanguage: { code: 'en-GB', name: 'English' } }),
}))
vi.mock('@/data/curriculum', () => ({
  getCurriculumUnits: mocks.getCurriculumUnits,
}))
vi.mock('@/components/ui/page-loading', () => ({
  PageLoading: () => <div>page-loading</div>,
}))
vi.mock('@/components/plan/UnitCard', () => ({
  default: ({
    title,
    status,
    onStartLesson,
  }: {
    title: string
    status: { active: boolean }
    onStartLesson?: () => void
  }) => (
    <section data-active={String(status.active)}>
      <span>{title}</span>
      {onStartLesson && <button onClick={onStartLesson}>start-ready</button>}
    </section>
  ),
}))
vi.mock('@/components/plan/UnitDrawer', () => ({
  default: () => null,
}))
vi.mock('@/components/plan/LevelTestBanner', () => ({
  default: () => null,
}))
vi.mock('@/components/plan/NoPlanBanner', () => ({
  default: () => <div>no-plan</div>,
}))

import PlanPage from '@/app/(app)/plan/page'

function jsonResponse(data: unknown): Response {
  return new Response(JSON.stringify(data), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

const PLAN = {
  id: 1,
  cefr_level: 'A1',
  duration_weeks: 1,
  days_per_week: 2,
  current_unit: 'unit_1',
  progress_day: 1,
  completion_test_taken: false,
  completion_test_score: null,
  completion_test_recommendation: null,
  generated_plan: {
    weekly_plan: [
      {
        week: 1,
        days: [
          {
            day: 1,
            title: 'Lesson one',
            lesson_type: 'grammar',
            unit_id: 'unit_1',
          },
          {
            day: 2,
            title: 'Lesson two',
            lesson_type: 'listening',
            unit_id: 'unit_1',
          },
        ],
      },
    ],
  },
}

describe('PlanPage progressive loading', () => {
  beforeEach(() => {
    mocks.apiFetch.mockReset()
    mocks.getCurriculumUnits.mockReset()
  })

  it('renders the usable roadmap without waiting for slow today generation', async () => {
    let resolveToday: ((response: Response) => void) | undefined
    const todayResponse = new Promise<Response>((resolve) => {
      resolveToday = resolve
    })

    mocks.getCurriculumUnits.mockResolvedValue([
      {
        id: 'unit_1',
        level: 'A1',
        unit_number: 1,
        title: 'Daily life',
        default_weeks: 1,
        grammar_points: [],
        vocabulary_set_ids: [],
        lesson_types: ['grammar', 'listening'],
        competency_checklist: [],
      },
    ])
    mocks.apiFetch.mockImplementation((url: string) => {
      if (url === '/api/study-plan/current') {
        return Promise.resolve(jsonResponse(PLAN))
      }
      if (url === '/api/progress/competencies') {
        return Promise.resolve(jsonResponse([]))
      }
      if (url === '/api/study-plan/pending-lessons') {
        return Promise.resolve(jsonResponse([]))
      }
      if (url === '/api/study-plan/lessons') {
        return Promise.resolve(
          jsonResponse([
            {
              id: 11,
              title: 'Lesson one',
              lesson_type: 'grammar',
              week_number: 1,
              day_number: 1,
              unit_id: 'unit_1',
              is_completed: true,
            },
            {
              id: 22,
              title: 'Lesson two',
              lesson_type: 'listening',
              week_number: 1,
              day_number: 2,
              unit_id: 'unit_1',
              is_completed: false,
            },
          ])
        )
      }
      if (url === '/api/study-plan/today') return todayResponse
      return Promise.resolve(new Response(null, { status: 404 }))
    })

    render(<PlanPage />)

    expect(await screen.findByText('Daily life')).toBeInTheDocument()
    expect(screen.queryByText('page-loading')).toBeNull()
    expect(
      screen.getByRole('button', { name: 'start-ready' })
    ).toBeInTheDocument()

    resolveToday?.(
      jsonResponse({
        lessons: [
          {
            id: 22,
            title: 'Lesson two',
            lesson_type: 'listening',
            week: 1,
            day: 2,
            unit_id: 'unit_1',
            is_completed: false,
          },
        ],
      })
    )
    await waitFor(() =>
      expect(mocks.apiFetch).toHaveBeenCalledWith('/api/study-plan/today')
    )
  })
})
