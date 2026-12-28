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
    source: '国务院办公厅 2027 年放假安排 · 国办发明电〔2026〕10号',
  },
  {
    id: 'eu',
    label: '欧洲节假日',
    shortLabel: '欧洲',
    source: '2027 年主要泛欧 / 欧盟公共节假日',
  },
  {
    id: 'us',
    label: '美国节假日',
    shortLabel: '美国',
    source: '2027 年美国联邦法定节假日 · OPM 口径含补休 Observed',
  },
]

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

export function isoDate(year: number, month: number, day: number): string {
  return `${year}-${pad(month)}-${pad(day)}`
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

const CN_HOLIDAYS: HolidayRecord[] = [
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

const EU_HOLIDAYS: HolidayRecord[] = [
  one('2027-01-01', '元旦', 'holiday', "New Year's Day"),
  one('2027-03-26', '耶稣受难日', 'holiday', 'Good Friday'),
  one('2027-03-28', '复活节', 'holiday', 'Easter Sunday'),
  one('2027-03-29', '复活节星期一', 'holiday', 'Easter Monday'),
  one('2027-05-01', '国际劳动节', 'holiday', 'Labour Day'),
  one('2027-05-06', '耶稣升天节', 'holiday', 'Ascension Day'),
  one('2027-05-09', '欧洲日', 'holiday', 'Europe Day'),
  one('2027-05-17', '圣灵降临节星期一', 'holiday', 'Whit Monday'),
  one('2027-08-15', '圣母升天节', 'holiday', 'Assumption Day'),
  one('2027-11-01', '诸圣节', 'holiday', "All Saints' Day"),
  one('2027-12-25', '圣诞节', 'holiday', 'Christmas Day'),
  one('2027-12-26', '节礼日', 'holiday', "Boxing Day / St. Stephen's Day"),
]

const US_HOLIDAYS: HolidayRecord[] = [
  one('2027-01-01', '元旦', 'holiday', "New Year's Day"),
  one('2027-01-18', '马丁·路德·金纪念日', 'holiday', 'Birthday of Martin Luther King, Jr.'),
  one('2027-02-15', '总统日', 'holiday', "Washington's Birthday"),
  one('2027-05-31', '阵亡将士纪念日', 'holiday', 'Memorial Day'),
  one('2027-06-18', '六月节补休', 'holiday', 'Juneteenth Observed'),
  one('2027-06-19', '六月节', 'holiday', 'Juneteenth'),
  one('2027-07-04', '独立日', 'holiday', 'Independence Day'),
  one('2027-07-05', '独立日补休', 'holiday', 'Independence Day Observed'),
  one('2027-09-06', '劳动节', 'holiday', 'Labor Day'),
  one('2027-10-11', '哥伦布日', 'holiday', 'Columbus Day'),
  one('2027-11-11', '退伍军人节', 'holiday', 'Veterans Day'),
  one('2027-11-25', '感恩节', 'holiday', 'Thanksgiving Day'),
  one('2027-12-24', '圣诞节补休', 'holiday', 'Christmas Day Observed'),
  one('2027-12-25', '圣诞节', 'holiday', 'Christmas Day'),
  one('2027-12-31', '2028元旦补休', 'holiday', "New Year's Day 2028 Observed"),
]

const TABLES: Record<HolidayRegion, Map<string, HolidayRecord>> = {
  cn: indexByDate(CN_HOLIDAYS),
  eu: indexByDate(EU_HOLIDAYS),
  us: indexByDate(US_HOLIDAYS),
}

function indexByDate(rows: HolidayRecord[]): Map<string, HolidayRecord> {
  const map = new Map<string, HolidayRecord>()
  for (const row of rows) map.set(row.date, row)
  return map
}

export function getHoliday(
  region: HolidayRegion,
  date: string,
): HolidayRecord | undefined {
  return TABLES[region].get(date)
}

export function listHolidays(region: HolidayRegion): HolidayRecord[] {
  return [...TABLES[region].values()].sort((a, b) => a.date.localeCompare(b.date))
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
  return listHolidays(region).filter((row) => row.date.startsWith(prefix))
}

export function formatHolidayDate(date: string): string {
  const [, month, day] = date.split('-')
  return `${Number(month)}月${Number(day)}日`
}
