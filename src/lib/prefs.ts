import type { HolidayRegion } from './holidays'
import { clampYear, defaultYear, isYearInRange } from './year'

export interface DisplayPrefs {
  year: number
  region: HolidayRegion
  showGregorian: boolean
  showLunar: boolean
  showGanzhi: boolean
  weekStartsOn: 0 | 1
  showIsoWeek: boolean
  showFold: boolean
}

export const DEFAULT_PREFS: DisplayPrefs = {
  year: defaultYear(),
  region: 'cn',
  showGregorian: true,
  showLunar: true,
  showGanzhi: true,
  weekStartsOn: 1,
  showIsoWeek: false,
  showFold: true,
}

const KEY = 'calendar-web-prefs'
const LEGACY_KEY = 'calendar-2027-prefs'

export function loadPrefs(): DisplayPrefs {
  try {
    const raw = localStorage.getItem(KEY) ?? localStorage.getItem(LEGACY_KEY)
    if (!raw) return { ...DEFAULT_PREFS, year: defaultYear() }
    const parsed = JSON.parse(raw) as Partial<DisplayPrefs>
    return {
      ...DEFAULT_PREFS,
      ...parsed,
      year: isYearInRange(Number(parsed.year)) ? clampYear(Number(parsed.year)) : defaultYear(),
      region: parsed.region === 'eu' || parsed.region === 'us' ? parsed.region : 'cn',
      weekStartsOn: parsed.weekStartsOn === 0 ? 0 : 1,
    }
  } catch {
    return { ...DEFAULT_PREFS, year: defaultYear() }
  }
}

export function savePrefs(prefs: DisplayPrefs): void {
  localStorage.setItem(KEY, JSON.stringify(prefs))
}
