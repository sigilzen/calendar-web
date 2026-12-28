import { Lunar, Solar } from 'lunar-javascript'

export type HolidayRegion = 'cn' | 'eu' | 'us'

export type DayKind = 'rest' | 'work' | 'weekend' | 'normal'

export interface HolidayRecord {
  date: string
  name: string
  nameEn?: string
  kind: 'holiday' | 'makeup'
}

export interface RegionMeta {
  id: HolidayRegion
  label: string
  shortLabel: string
  source: string
}

export const REGIONS: RegionMeta[] = [
  {
    id: 'cn',
    label: '中国节假日',
    shortLabel: '中国',
    source: '中国法定节假日',
  },
  {
    id: 'eu',
    label: '欧洲节假日',
    shortLabel: '欧洲',
    source: '主要泛欧 / 欧盟公共节假日',
  },
  {
    id: 'us',
    label: '美国节假日',
    shortLabel: '美国',
    source: '美国联邦法定节假日 · OPM 口径含补休 Observed',
  },
]

const OFFICIAL_CN_YEAR = 2027

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

export function isoDate(year: number, month: number, day: number): string {
  return `${year}-${pad(month)}-${pad(day)}`
}

function parseIso(date: string): { year: number; month: number; day: number } {
  const [year, month, day] = date.split('-').map(Number)
  return { year, month, day }
}

function addDays(year: number, month: number, day: number, delta: number): {
  year: number
  month: number
  day: number
} {
  const date = new Date(Date.UTC(year, month - 1, day + delta))
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  }
}

function eachDate(start: string, end: string): string[] {
  const out: string[] = []
  const cursor = new Date(`${start}T00:00:00Z`)
  const last = new Date(`${end}T00:00:00Z`)
  while (cursor.getTime() <= last.getTime()) {
    out.push(cursor.toISOString().slice(0, 10))
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }
  return out
}

function range(
  start: string,
  end: string,
  name: string,
  nameEn?: string,
): HolidayRecord[] {
  return eachDate(start, end).map((date) => ({
    date,
    name,
    nameEn,
    kind: 'holiday' as const,
  }))
}

function one(
  date: string,
  name: string,
  kind: HolidayRecord['kind'] = 'holiday',
  nameEn?: string,
): HolidayRecord {
  return { date, name, nameEn, kind }
}

function lunarSolarDate(lunarYear: number, month: number, day: number): string {
  return Lunar.fromYmd(lunarYear, month, day).getSolar().toYmd()
}

function qingmingDate(year: number): string {
  const table = Solar.fromYmd(year, 4, 5).getLunar().getJieQiTable()
  const solar = table['清明'] ?? table['QING_MING']
  if (!solar) return isoDate(year, 4, 5)
  return solar.toYmd()
}

/** Anonymous Gregorian / Meeus 复活节星期日。 */
export function easterSunday(year: number): { month: number; day: number } {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return { month, day }
}

function nthWeekday(year: number, month: number, weekday: number, n: number): string {
  const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay()
  const day = 1 + ((weekday - first + 7) % 7) + (n - 1) * 7
  return isoDate(year, month, day)
}

function lastWeekday(year: number, month: number, weekday: number): string {
  const last = new Date(Date.UTC(year, month, 0))
  const delta = (last.getUTCDay() - weekday + 7) % 7
  return isoDate(year, month, last.getUTCDate() - delta)
}

function officialCnHolidays(): HolidayRecord[] {
  return [
    ...range('2027-01-01', '2027-01-03', '元旦', 'New Year'),
    one('2027-01-31', '春节调休', 'makeup', 'Spring Festival makeup workday'),
    ...range('2027-02-05', '2027-02-13', '春节', 'Spring Festival'),
    one('2027-02-14', '春节调休', 'makeup', 'Spring Festival makeup workday'),
    ...range('2027-04-03', '2027-04-05', '清明节', 'Qingming'),
    ...range('2027-05-01', '2027-05-05', '劳动节', 'Labour Day'),
    one('2027-05-08', '劳动节调休', 'makeup', 'Labour Day makeup workday'),
    one('2027-06-09', '端午节', 'holiday', 'Dragon Boat Festival'),
    one('2027-09-15', '中秋节', 'holiday', 'Mid-Autumn Festival'),
    one('2027-09-26', '国庆节调休', 'makeup', 'National Day makeup workday'),
    ...range('2027-10-01', '2027-10-07', '国庆节', 'National Day'),
    one('2027-10-09', '国庆节调休', 'makeup', 'National Day makeup workday'),
  ]
}

function statutoryCnHolidays(year: number): HolidayRecord[] {
  const springFestival = lunarSolarDate(year, 1, 1)
  const eve = (() => {
    const parsed = parseIso(springFestival)
    const prev = addDays(parsed.year, parsed.month, parsed.day, -1)
    return isoDate(prev.year, prev.month, prev.day)
  })()
  const springEnd = (() => {
    const parsed = parseIso(springFestival)
    const last = addDays(parsed.year, parsed.month, parsed.day, 2)
    return isoDate(last.year, last.month, last.day)
  })()

  return [
    one(isoDate(year, 1, 1), '元旦', 'holiday', 'New Year'),
    one(eve, '除夕', 'holiday', "Chinese New Year's Eve"),
    ...range(springFestival, springEnd, '春节', 'Spring Festival'),
    one(qingmingDate(year), '清明节', 'holiday', 'Qingming'),
    one(isoDate(year, 5, 1), '劳动节', 'holiday', 'Labour Day'),
    one(lunarSolarDate(year, 5, 5), '端午节', 'holiday', 'Dragon Boat Festival'),
    one(lunarSolarDate(year, 8, 15), '中秋节', 'holiday', 'Mid-Autumn Festival'),
    ...range(isoDate(year, 10, 1), isoDate(year, 10, 3), '国庆节', 'National Day'),
  ]
}

function euHolidays(year: number): HolidayRecord[] {
  const easter = easterSunday(year)
  const easterIso = isoDate(year, easter.month, easter.day)
  const shift = (delta: number) => {
    const next = addDays(year, easter.month, easter.day, delta)
    return isoDate(next.year, next.month, next.day)
  }

  return [
    one(isoDate(year, 1, 1), '元旦', 'holiday', "New Year's Day"),
    one(shift(-2), '耶稣受难日', 'holiday', 'Good Friday'),
    one(easterIso, '复活节', 'holiday', 'Easter Sunday'),
    one(shift(1), '复活节星期一', 'holiday', 'Easter Monday'),
    one(isoDate(year, 5, 1), '国际劳动节', 'holiday', 'Labour Day'),
    one(shift(39), '耶稣升天节', 'holiday', 'Ascension Day'),
    one(isoDate(year, 5, 9), '欧洲日', 'holiday', 'Europe Day'),
    one(shift(50), '圣灵降临节星期一', 'holiday', 'Whit Monday'),
    one(isoDate(year, 8, 15), '圣母升天节', 'holiday', 'Assumption Day'),
    one(isoDate(year, 11, 1), '诸圣节', 'holiday', "All Saints' Day"),
    one(isoDate(year, 12, 25), '圣诞节', 'holiday', 'Christmas Day'),
    one(isoDate(year, 12, 26), '节礼日', 'holiday', "Boxing Day / St. Stephen's Day"),
  ]
}

function observedShift(year: number, month: number, day: number): string | null {
  const weekday = weekdayOf(year, month, day)
  if (weekday === 6) {
    const prev = addDays(year, month, day, -1)
    return isoDate(prev.year, prev.month, prev.day)
  }
  if (weekday === 0) {
    const next = addDays(year, month, day, 1)
    return isoDate(next.year, next.month, next.day)
  }
  return null
}

function pushUsHoliday(
  rows: HolidayRecord[],
  year: number,
  month: number,
  day: number,
  name: string,
  nameEn: string,
  observedName: string,
  observedNameEn: string,
): void {
  const date = isoDate(year, month, day)
  rows.push(one(date, name, 'holiday', nameEn))
  const observed = observedShift(year, month, day)
  if (observed && parseIso(observed).year === year) {
    rows.push(one(observed, observedName, 'holiday', observedNameEn))
  }
}

function usHolidays(year: number): HolidayRecord[] {
  const rows: HolidayRecord[] = []

  pushUsHoliday(rows, year, 1, 1, '元旦', "New Year's Day", '元旦补休', "New Year's Day Observed")
  rows.push(one(nthWeekday(year, 1, 1, 3), '马丁·路德·金纪念日', 'holiday', 'Birthday of Martin Luther King, Jr.'))
  rows.push(one(nthWeekday(year, 2, 1, 3), '总统日', 'holiday', "Washington's Birthday"))
  rows.push(one(lastWeekday(year, 5, 1), '阵亡将士纪念日', 'holiday', 'Memorial Day'))
  pushUsHoliday(rows, year, 6, 19, '六月节', 'Juneteenth', '六月节补休', 'Juneteenth Observed')
  pushUsHoliday(rows, year, 7, 4, '独立日', 'Independence Day', '独立日补休', 'Independence Day Observed')
  rows.push(one(nthWeekday(year, 9, 1, 1), '劳动节', 'holiday', 'Labor Day'))
  rows.push(one(nthWeekday(year, 10, 1, 2), '哥伦布日', 'holiday', 'Columbus Day'))
  pushUsHoliday(rows, year, 11, 11, '退伍军人节', 'Veterans Day', '退伍军人节补休', 'Veterans Day Observed')
  rows.push(one(nthWeekday(year, 11, 4, 4), '感恩节', 'holiday', 'Thanksgiving Day'))
  pushUsHoliday(rows, year, 12, 25, '圣诞节', 'Christmas Day', '圣诞节补休', 'Christmas Day Observed')

  const nextNewYearWeekday = weekdayOf(year + 1, 1, 1)
  if (nextNewYearWeekday === 6) {
    rows.push(
      one(
        isoDate(year, 12, 31),
        `${year + 1}元旦补休`,
        'holiday',
        `New Year's Day ${year + 1} Observed`,
      ),
    )
  }

  return rows
}

function mergeRecords(rows: HolidayRecord[]): HolidayRecord[] {
  const map = new Map<string, HolidayRecord>()
  for (const row of rows) {
    const existing = map.get(row.date)
    if (!existing) {
      map.set(row.date, { ...row })
      continue
    }
    if (existing.kind === 'makeup' && row.kind === 'holiday') {
      map.set(row.date, { ...row })
      continue
    }
    if (existing.kind === 'holiday' && row.kind === 'makeup') {
      continue
    }
    if (existing.name === row.name) continue
    map.set(row.date, {
      date: row.date,
      name: `${existing.name} / ${row.name}`,
      nameEn: [existing.nameEn, row.nameEn].filter(Boolean).join(' / ') || undefined,
      kind: existing.kind,
    })
  }
  return [...map.values()].sort((a, b) => a.date.localeCompare(b.date))
}

const yearCache = new Map<string, HolidayRecord[]>()
const tableCache = new Map<string, Map<string, HolidayRecord>>()

function cacheKey(region: HolidayRegion, year: number): string {
  return `${region}:${year}`
}

export function hasOfficialCnSchedule(year: number): boolean {
  return year === OFFICIAL_CN_YEAR
}

export function regionSource(region: HolidayRegion, year: number): string {
  if (region === 'cn') {
    if (hasOfficialCnSchedule(year)) {
      return '国务院办公厅 2027 年放假安排 · 国办发明电〔2026〕10号'
    }
    return `${year} 年法定节假日按农历与节气推算；调休/补班仅展示已公布国务院安排的年份（如 2027）`
  }
  if (region === 'eu') {
    return `${year} 年主要泛欧 / 欧盟公共节假日 · 复活节按公历推算`
  }
  return `${year} 年美国联邦法定节假日 · OPM 口径含补休 Observed`
}

export function listHolidays(region: HolidayRegion, year: number): HolidayRecord[] {
  const key = cacheKey(region, year)
  const cached = yearCache.get(key)
  if (cached) return cached

  let rows: HolidayRecord[]
  if (region === 'cn') {
    rows = hasOfficialCnSchedule(year) ? officialCnHolidays() : statutoryCnHolidays(year)
  } else if (region === 'eu') {
    rows = euHolidays(year)
  } else {
    rows = usHolidays(year)
  }

  const merged = mergeRecords(rows)
  yearCache.set(key, merged)
  return merged
}

function tableFor(region: HolidayRegion, year: number): Map<string, HolidayRecord> {
  const key = cacheKey(region, year)
  const cached = tableCache.get(key)
  if (cached) return cached
  const map = new Map<string, HolidayRecord>()
  for (const row of listHolidays(region, year)) map.set(row.date, row)
  tableCache.set(key, map)
  return map
}

export function getHoliday(
  region: HolidayRegion,
  date: string,
): HolidayRecord | undefined {
  const { year } = parseIso(date)
  return tableFor(region, year).get(date)
}

export function weekdayOf(year: number, month: number, day: number): number {
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay()
}

export function classifyDay(
  region: HolidayRegion,
  year: number,
  month: number,
  day: number,
): { kind: DayKind; holiday?: HolidayRecord } {
  const date = isoDate(year, month, day)
  const holiday = getHoliday(region, date)
  const weekday = weekdayOf(year, month, day)
  const weekend = weekday === 0 || weekday === 6

  if (holiday?.kind === 'makeup') {
    return { kind: 'work', holiday }
  }
  if (holiday?.kind === 'holiday') {
    return { kind: 'rest', holiday }
  }
  if (weekend) {
    return { kind: 'weekend' }
  }
  return { kind: 'normal' }
}

export function monthHolidaySummary(
  region: HolidayRegion,
  year: number,
  month: number,
): HolidayRecord[] {
  const prefix = `${year}-${pad(month)}-`
  return listHolidays(region, year).filter((row) => row.date.startsWith(prefix))
}

export function formatHolidayDate(date: string): string {
  const [, month, day] = date.split('-')
  return `${Number(month)}月${Number(day)}日`
}
