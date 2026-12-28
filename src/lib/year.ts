export const MIN_YEAR = 1900
export const MAX_YEAR = 2100
export const FEATURED_YEAR = 2027

export function clampYear(year: number): number {
  if (!Number.isFinite(year)) return FEATURED_YEAR
  return Math.min(MAX_YEAR, Math.max(MIN_YEAR, Math.round(year)))
}

/** 2026 及以前打开默认 2027；2027 年起默认当前年。 */
export function defaultYear(now = new Date()): number {
  const current = now.getFullYear()
  if (current < FEATURED_YEAR) return FEATURED_YEAR
  return clampYear(current)
}

export function isYearInRange(year: number): boolean {
  return Number.isInteger(year) && year >= MIN_YEAR && year <= MAX_YEAR
}
