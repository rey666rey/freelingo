import { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/api'
export async function get(path: string, method = 'GET', body?: unknown) {
  const init: RequestInit =
    body === undefined
      ? { method }
      : {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
  const r = await apiFetch('/api' + path, init)
  if (!r.ok) throw Error('Не удалось загрузить данные курса. Попробуй ещё раз.')
  return r.json()
}
export type Lesson = {
  day: number
  id: number
  title: string
  lesson_type: string
  week_number: number
  day_number: number
  is_completed: boolean
  unit_id: string
  short_title: string
  block_id: string
  stars?: number
  estimated_minutes: number
}
type Unit = {
  id: string
  number: number
  title: string
  blocks: { id: string; label?: string; title?: string }[]
}
type Stats = {
  course_xp?: Record<string, number>
  unit_xp?: Record<string, number>
  total_xp: number
  current_streak: number
  total_exercises: number
  exercises_correct: number
  vocabulary_total: number
  vocabulary_mastered: number
}
async function load() {
  const today = await get('/study-plan/today')
  const [plan, lessons, stats] = await Promise.all([
    get('/study-plan/current'),
    get('/study-plan/lessons'),
    get('/progress/summary'),
  ])
  const units: Unit[] = plan.generated_plan.roadmap_units
  const rows: Lesson[] = plan.generated_plan.weekly_plan
    .flatMap((w: { week: number; days: Lesson[] }) =>
      w.days.map((d) => {
        const row = lessons.find(
          (l: Lesson) =>
            l.week_number === w.week &&
            l.day_number === d.day &&
            l.title === d.title
        )
        return row
          ? { ...d, ...row, stars: stats.lesson_stars?.[row.id] }
          : null
      })
    )
    .filter(Boolean)
  if (!rows.length) throw Error('Не нашли занятия')
  const day = rows.filter((l) =>
    (today.lessons ?? []).some((d: Lesson) => l.id === d.id)
  )
  const current =
    day.find((l) => !l.is_completed) ||
    rows.find((l) => !l.is_completed) ||
    rows[0]
  return { units, rows, day, current, stats: stats as Stats }
}
export type Course = Awaited<ReturnType<typeof load>>
export function useCourse() {
  const [course, set] = useState<Course>(),
    [error, fail] = useState('')
  useEffect(() => {
    let active = true
    load()
      .then((c) => {
        if (active) set(c)
      })
      .catch(() => fail('Не удалось открыть план. Обнови страницу.'))
    return () => {
      active = false
    }
  }, [])
  return { course, message: error || 'Загружаем занятия…' }
}
