import { describe, expect, it } from 'vitest'
import {
  getRoadmapCurrentUnitId,
  getUnitRoadmapAction,
} from '@/lib/plan-roadmap'

describe('plan roadmap helpers', () => {
  it('uses the unit containing the next real lesson instead of stale persisted state', () => {
    expect(
      getRoadmapCurrentUnitId(
        [
          {
            id: 42,
            unit_id: 'a1-my-world',
            is_completed: false,
          },
        ],
      )
    ).toBe('a1-my-world')
  })

  it('does not mark a stale unit as current when no actionable lesson exists', () => {
    expect(
      getRoadmapCurrentUnitId([
        { id: 41, unit_id: 'a1-identity-greetings', is_completed: true },
      ])
    ).toBeNull()
  })

  it('starts an untouched unit and continues a unit with progress', () => {
    expect(getUnitRoadmapAction([], 0)).toBe('start')
    expect(getUnitRoadmapAction([{ completed: true }], 0.2)).toBe('continue')
    expect(
      getUnitRoadmapAction([{ action: 'continue', completed: false }], 0),
    ).toBe('continue')
  })
})
