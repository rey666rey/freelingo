import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { mockApiFetch } = vi.hoisted(() => ({
  mockApiFetch: vi.fn(),
}))

vi.mock('@/lib/api', () => ({ apiFetch: mockApiFetch }))

import Plan from '@/app/(app)/plan/page'

function jsonResponse(data: unknown): Response {
  return new Response(JSON.stringify(data), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

const PLAN = {
  id: 1,
  cefr_level: 'A1',
  generated_plan: {
    roadmap_units: [
      {
        id: 'unit_1',
        number: 1,
        title: 'Daily life',
        blocks: [
          { id: '1a', label: '1A', title: 'Hello!' },
          { id: '1b', label: '1B', title: 'From Spain' },
        ],
      },
      {
        id: 'unit_2',
        number: 2,
        title: 'All about me',
        blocks: [{ id: '2a', label: '2A', title: 'Family' }],
      },
    ],
    weekly_plan: [
      {
        week: 1,
        days: [
          {
            day: 1,
            title: 'Empower Unit 1A · Hello!',
            short_title: 'Hello!',
            lesson_type: 'grammar',
            unit_id: 'unit_1',
            block_id: '1a',
            estimated_minutes: 12,
          },
          {
            day: 2,
            title: 'Empower Unit 1B · From Spain',
            short_title: 'From Spain',
            lesson_type: 'listening',
            unit_id: 'unit_1',
            block_id: '1b',
            estimated_minutes: 15,
          },
        ],
      },
      {
        week: 2,
        days: [
          {
            day: 1,
            title: 'Empower Unit 2A · Family',
            short_title: 'Family',
            lesson_type: 'vocabulary',
            unit_id: 'unit_2',
            block_id: '2a',
            estimated_minutes: 10,
          },
        ],
      },
    ],
  },
}

const LESSONS = [
  {
    id: 11,
    title: 'Empower Unit 1A · Hello!',
    lesson_type: 'grammar',
    week_number: 1,
    day_number: 1,
    unit_id: 'unit_1',
    is_completed: true,
  },
  {
    id: 22,
    title: 'Empower Unit 1B · From Spain',
    lesson_type: 'listening',
    week_number: 1,
    day_number: 2,
    unit_id: 'unit_1',
    is_completed: false,
  },
  {
    id: 33,
    title: 'Empower Unit 2A · Family',
    lesson_type: 'vocabulary',
    week_number: 2,
    day_number: 1,
    unit_id: 'unit_2',
    is_completed: false,
  },
]

describe('Plan roadmap', () => {
  beforeEach(() => {
    mockApiFetch.mockReset()
  })

  it('loads course units, switches units, and filters in list mode', async () => {
    mockApiFetch.mockImplementation((url: string) => {
      if (url === '/api/study-plan/today') {
        return Promise.resolve(jsonResponse({ lessons: [LESSONS[1]] }))
      }
      if (url === '/api/study-plan/current') {
        return Promise.resolve(jsonResponse(PLAN))
      }
      if (url === '/api/study-plan/lessons') {
        return Promise.resolve(jsonResponse(LESSONS))
      }
      if (url === '/api/progress/summary') {
        return Promise.resolve(
          jsonResponse({
            total_xp: 120,
            current_streak: 2,
            total_exercises: 10,
            exercises_correct: 9,
            vocabulary_total: 100,
            vocabulary_mastered: 12,
          })
        )
      }
      return Promise.resolve(new Response(null, { status: 404 }))
    })

    render(<Plan />)

    expect(screen.getByText('Загружаем занятия…')).toBeInTheDocument()
    expect(await screen.findByText('Empower A1 Starter')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Daily life' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Начать 1B/ })).toHaveAttribute(
      'href',
      '/lesson/22'
    )

    fireEvent.click(screen.getByRole('button', { name: /Список/ }))
    const search = screen.getByPlaceholderText('Найти юнит или урок')
    fireEvent.change(search, { target: { value: 'Family' } })

    expect(screen.getByRole('button', { name: /2\. All about me/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /1\. Daily life/ })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /2\. All about me/ }))
    expect(screen.getByRole('heading', { name: 'All about me' })).toBeInTheDocument()
  })
})
