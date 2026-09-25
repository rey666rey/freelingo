export type RoadmapLessonAction = 'start' | 'continue' | 'review'

interface TodayRoadmapLesson {
  id: number | null
  unit_id?: string
  is_completed?: boolean
}

interface UnitRoadmapLesson {
  completed?: boolean
  action?: RoadmapLessonAction
}

export function getRoadmapCurrentUnitId(
  todayLessons: TodayRoadmapLesson[],
): string | null {
  const nextLesson = todayLessons.find(
    (lesson) => lesson.id != null && !lesson.is_completed,
  )

  return nextLesson?.unit_id || null
}

export function getUnitRoadmapAction(
  lessons: UnitRoadmapLesson[],
  competency: number,
): Exclude<RoadmapLessonAction, 'review'> {
  const hasStarted =
    competency > 0 ||
    lessons.some((lesson) => lesson.completed || lesson.action === 'continue')

  return hasStarted ? 'continue' : 'start'
}
