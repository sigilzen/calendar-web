import type { HolidayRegion } from './holidays'

export interface DisplayPrefs {
  region: HolidayRegion
  showGregorian: boolean
  showLunar: boolean
  showGanzhi: boolean
  weekStartsOn: 0 | 1
  showIsoWeek: boolean
  showFold: boolean
}

export const DEFAULT_PREFS: DisplayPrefs = {
  region: 'cn',
  showGregorian: true,
  showLunar: true,
  showGanzhi: true,
  weekStartsOn: 1,
  showIsoWeek: false,
  showFold: true,
}

const KEY = 'calendar-2027-prefs'

export function loadPrefs(): DisplayPrefs {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return DEFAULT_PREFS
    const parsed = JSON.parse(raw) as Partial<DisplayPrefs>
    return {
      ...DEFAULT_PREFS,
      ...parsed,
      region: parsed.region === 'eu' || parsed.region === 'us' ? parsed.region : 'cn',
      weekStartsOn: parsed.weekStartsOn === 0 ? 0 : 1,
    }
  } catch {
    return DEFAULT_PREFS
  }
}

export function savePrefs(prefs: DisplayPrefs): void {
  localStorage.setItem(KEY, JSON.stringify(prefs))
}
