export const steps = [
  0, 100, 1000, 5000, 12000, 18000, 24000, 32000, 40000, 48000,
]
export const levels = ['A1', 'A2', 'B1', 'B2']
export const formatXP = (value: number) => value.toLocaleString('ru-RU')
export function rank(xp: number) {
  return Math.max(1, steps.filter((x) => x <= xp).length)
}
export function growth(xp: number) {
  const n = rank(xp),
    hi = steps[n],
    lo = steps[n - 1]
  const percent = hi
    ? Math.max(0, Math.floor((100 * (xp - lo)) / (hi - lo)))
    : 100
  return {
    n,
    hi,
    percent,
    stage: Math.min(3, Math.floor(percent / 25)),
    left: hi ? hi - xp : 0,
  }
}
export type Rewards = {
  values: Record<number, number>
  exercises: number
  lesson: number
  bonus: number
  total: number
  stars: number
}
