'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { apiFetch } from '@/lib/api'

interface CourseStatus {
  available: boolean
  active: boolean
  previous_plan: boolean
}

export default function EmpowerPlanActions() {
  const t = useTranslations('plan')
  const [course, setCourse] = useState<CourseStatus>()
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    void apiFetch('/api/empower/status', { signal: controller.signal })
      .then(async (response) => {
        if (response.ok && !controller.signal.aborted) {
          setCourse((await response.json()) as CourseStatus)
        }
      })
      .catch(() => {})
    return () => controller.abort()
  }, [])

  if (!course?.available || (course.active && !course.previous_plan)) return null

  async function switchPlan() {
    if (!course || pending) return
    setPending(true)
    setFailed(false)
    try {
      const action = course.active ? 'restore-plan' : 'enroll'
      const response = await apiFetch(`/api/empower/${action}`, { method: 'POST' })
      if (!response.ok) throw new Error('Could not switch course')
      window.location.reload()
    } catch {
      setFailed(true)
      setPending(false)
    }
  }

  return (
    <section className="border-fl-border bg-fl-surface space-y-3 rounded-xl border p-5">
      <h2 className="text-fl-fg text-base font-medium">Empower A1 Starter</h2>
      <p className="text-fl-muted-1 text-sm">{t('empowerDescription')}</p>
      <Button type="button" disabled={pending} onClick={() => void switchPlan()}>
        {course.active ? t('empowerRestorePlan') : t('empowerOpen')}
      </Button>
      {failed && <p role="alert" className="text-fl-error text-sm">{t('empowerError')}</p>}
    </section>
  )
}
