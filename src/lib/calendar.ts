import { Solar } from 'lunar-javascript'
import {
  classifyDay,
  isoDate,
  type DayKind,
  type HolidayRecord,
  type HolidayRegion,
} from './holidays'
import { describeTianKeDiChong, type TianKeDiChong } from './ganzhiRelation'
import { getLichunBaZi, type LichunBaZi } from './lichun'
import { defaultYear } from './year'

export const WEEKDAY_LABELS_MON = ['一', '二', '三', '四', '五', '六', '日'] as const
export const WEEKDAY_LABELS_SUN = ['日', '一', '二', '三', '四', '五', '六'] as const

export const TRADITIONAL_FESTIVALS = new Set([
  '春节',
  '除夕',
  '元宵节',
  '龙头节',
  '端午节',
  '七夕节',
  '中元节',
  '中秋节',
  '重阳节',
  '腊八节',
  '寒食节',
  '上巳节',
  '下元节',
  '祭灶日',
])

export interface PillarSnapshot {
  yearGanZhi: string
  monthGanZhi: string
  dayGanZhi: string
  shengxiao: string
}

export interface JieQiMoment {
  name: string
  iso: string
  time: string
  stamp: string
}

export interface LichunHandover {
  stamp: string
  time: string
  timeHms: string
  beforeYear: string
  afterYear: string
  beforeMonth: string
  afterMonth: string
}

export interface DayInfo {
  iso: string
  year: number
  month: number
  day: number
  weekday: number
  weekdayLabel: string
  lunarMonth: string
  lunarDay: string
  lunarLabel: string
  lunarFull: string
  lunarYearLabel: string
  yearGanZhi: string
  monthGanZhi: string
  dayGanZhi: string
  shengxiao: string
  pillarsAtStart: PillarSnapshot
  pillarsAtEnd: PillarSnapshot
  pillarShift: boolean
  jieqi: string
  jieqiMoment: JieQiMoment | null
  lichunHandover: LichunHandover | null
  festivals: string[]
  traditionalFestival: string
  dayOfYear: number
  isoWeek: number
  isoWeekYear: number
  yi: string[]
  ji: string[]
  nayin: string
  chong: string
  dayTianKeDiChong: TianKeDiChong | null
  monthTianKeDiChong: TianKeDiChong | null
}

export interface SolarMonthSegment {
  monthGanZhi: string
  yearGanZhi: string
  clash: TianKeDiChong | null
}

export interface DayCell extends DayInfo {
  inMonth: boolean
  inYear: boolean
  kind: DayKind
  holiday?: HolidayRecord
  badge: string
  markLabel: string
}

export interface MonthModel {
  year: number
  month: number
  title: string
  weeks: DayCell[][]
  isoWeeks: number[]
  solarMonths: SolarMonthSegment[]
}

const JIEQI_NAMES = [
  '小寒',
  '大寒',
  '立春',
  '雨水',
  '惊蛰',
  '春分',
  '清明',
  '谷雨',
  '立夏',
  '小满',
  '芒种',
  '夏至',
  '小暑',
  '大暑',
  '立秋',
  '处暑',
  '白露',
  '秋分',
  '寒露',
  '霜降',
  '立冬',
  '小雪',
  '大雪',
  '冬至',
] as const

const jieqiYearCache = new Map<number, Map<string, JieQiMoment>>()

export function lunarMonthLabel(monthInChinese: string): string {
  if (monthInChinese.startsWith('闰')) {
    return `${monthInChinese}月`
  }
  return `${monthInChinese}月`
}

function snapshot(year: number, month: number, day: number, hour: number, minute: number, second: number): PillarSnapshot {
  const lunar = Solar.fromYmdHms(year, month, day, hour, minute, second).getLunar()
  return {
    yearGanZhi: lunar.getYearInGanZhiExact(),
    monthGanZhi: lunar.getMonthInGanZhiExact(),
    dayGanZhi: lunar.getDayInGanZhiExact(),
    shengxiao: lunar.getYearShengXiaoExact(),
  }
}

function collectJieQiForYear(year: number): Map<string, JieQiMoment> {
  const cached = jieqiYearCache.get(year)
  if (cached) return cached
  const map = new Map<string, JieQiMoment>()
  const anchors = [
    Solar.fromYmd(year - 1, 12, 15),
    Solar.fromYmd(year, 6, 15),
    Solar.fromYmd(year + 1, 1, 10),
  ]
  for (const anchor of anchors) {
    const table = anchor.getLunar().getJieQiTable()
    for (const name of JIEQI_NAMES) {
      const solar = table[name]
      if (!solar) continue
      const iso = solar.toYmd()
      if (map.has(iso)) continue
      const stamp = solar.toYmdHms()
      map.set(iso, {
        name,
        iso,
        stamp,
        time: stamp.slice(11, 16),
      })
    }
  }
  jieqiYearCache.set(year, map)
  return map
}

function jieqiMomentFor(year: number, month: number, day: number): JieQiMoment | null {
  const iso = isoDate(year, month, day)
  return (
    collectJieQiForYear(year).get(iso) ??
    collectJieQiForYear(year - 1).get(iso) ??
    collectJieQiForYear(year + 1).get(iso) ??
    null
  )
}

export function isoWeekInfo(year: number, month: number, day: number): { week: number; year: number } {
  const date = new Date(Date.UTC(year, month - 1, day))
  const dayNum = date.getUTCDay() || 7
  date.setUTCDate(date.getUTCDate() + 4 - dayNum)
  const isoYear = date.getUTCFullYear()
  const yearStart = new Date(Date.UTC(isoYear, 0, 1))
  const week = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
  return { week, year: isoYear }
}

export function dayOfYear(year: number, month: number, day: number): number {
  const start = Date.UTC(year, 0, 1)
  const current = Date.UTC(year, month - 1, day)
  return Math.round((current - start) / 86400000) + 1
}

export function weekdayLabel(weekday: number): string {
  return ['日', '一', '二', '三', '四', '五', '六'][weekday] ?? ''
}

function lichunHandoverFor(year: number, iso: string): LichunHandover | null {
  const lichun = getLichunBaZi(year)
  if (lichun.iso !== iso) return null
  return {
    stamp: lichun.stamp,
    time: lichun.timeHm,
    timeHms: lichun.timeHms,
    beforeYear: lichun.beforeYearPillar,
    afterYear: lichun.yearPillar,
    beforeMonth: lichun.beforeMonthPillar,
    afterMonth: lichun.monthPillar,
  }
}

export function getDayInfo(year: number, month: number, day: number): DayInfo {
  const solar = Solar.fromYmd(year, month, day)
  const lunar = solar.getLunar()
  const noonLunar = Solar.fromYmdHms(year, month, day, 12, 0, 0).getLunar()
  const noon = snapshot(year, month, day, 12, 0, 0)
  const start = snapshot(year, month, day, 0, 0, 0)
  const end = snapshot(year, month, day, 23, 59, 59)
  const lunarMonth = lunarMonthLabel(lunar.getMonthInChinese())
  const lunarDay = lunar.getDayInChinese()
  const festivals = [
    ...lunar.getFestivals(),
    ...lunar.getOtherFestivals().filter((name) => TRADITIONAL_FESTIVALS.has(name)),
  ]
  const uniqueFestivals = [...new Set(festivals)]
  const traditionalFestival =
    uniqueFestivals.find((name) => TRADITIONAL_FESTIVALS.has(name)) ?? uniqueFestivals[0] ?? ''
  const iso = isoDate(year, month, day)
  const jieqiMoment = jieqiMomentFor(year, month, day)
  const jieqi = lunar.getJieQi() || jieqiMoment?.name || ''
  const isoWeek = isoWeekInfo(year, month, day)
  const lunarLabel = lunarDay === '初一' ? `${lunarMonth}${lunarDay}` : lunarDay
  const lichunHandover = jieqi === '立春' || jieqiMoment?.name === '立春' ? lichunHandoverFor(year, iso) : null

  return {
    iso,
    year,
    month,
    day,
    weekday: solar.getWeek(),
    weekdayLabel: weekdayLabel(solar.getWeek()),
    lunarMonth,
    lunarDay,
    lunarLabel,
    lunarFull: `${lunar.getYearInChinese()}年${lunarMonth}${lunarDay}`,
    lunarYearLabel: `${noonLunar.getYearInGanZhiExact()}年`,
    yearGanZhi: noon.yearGanZhi,
    monthGanZhi: noon.monthGanZhi,
    dayGanZhi: lunar.getDayInGanZhiExact(),
    shengxiao: noon.shengxiao,
    pillarsAtStart: start,
    pillarsAtEnd: end,
    pillarShift:
      start.yearGanZhi !== end.yearGanZhi || start.monthGanZhi !== end.monthGanZhi,
    jieqi,
    jieqiMoment,
    lichunHandover,
    festivals: uniqueFestivals,
    traditionalFestival,
    dayOfYear: dayOfYear(year, month, day),
    isoWeek: isoWeek.week,
    isoWeekYear: isoWeek.year,
    yi: lunar.getDayYi().slice(0, 8),
    ji: lunar.getDayJi().slice(0, 8),
    nayin: lunar.getDayNaYin(),
    chong: lunar.getDayChongDesc(),
    dayTianKeDiChong: describeTianKeDiChong(lunar.getDayInGanZhiExact(), noon.yearGanZhi, '日'),
    monthTianKeDiChong: describeTianKeDiChong(noon.monthGanZhi, noon.yearGanZhi, '月'),
  }
}

function pushSolarMonthSegment(
  segments: SolarMonthSegment[],
  monthGanZhi: string,
  yearGanZhi: string,
): void {
  const last = segments[segments.length - 1]
  if (last && last.monthGanZhi === monthGanZhi && last.yearGanZhi === yearGanZhi) return
  segments.push({
    monthGanZhi,
    yearGanZhi,
    clash: describeTianKeDiChong(monthGanZhi, yearGanZhi, '月'),
  })
}

/** 公历月内按立春年柱、十二节令月柱切出的干支月段，按时间先后排列。 */
export function collectSolarMonthSegments(year: number, month: number): SolarMonthSegment[] {
  const segments: SolarMonthSegment[] = []
  const total = daysInMonth(year, month)
  for (let day = 1; day <= total; day += 1) {
    const start = snapshot(year, month, day, 0, 0, 0)
    const noon = snapshot(year, month, day, 12, 0, 0)
    const end = snapshot(year, month, day, 23, 59, 59)
    pushSolarMonthSegment(segments, start.monthGanZhi, start.yearGanZhi)
    pushSolarMonthSegment(segments, noon.monthGanZhi, noon.yearGanZhi)
    pushSolarMonthSegment(segments, end.monthGanZhi, end.yearGanZhi)
  }
  return segments
}

export function solarMonthLabel(segments: SolarMonthSegment[]): string {
  return segments.map((segment) => `${segment.monthGanZhi}月`).join(' / ')
}

export function monthHasTianKeDiChong(segments: SolarMonthSegment[]): boolean {
  return segments.some((segment) => segment.clash)
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

export function addDays(year: number, month: number, day: number, delta: number): {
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

export function buildMonthModel(
  year: number,
  month: number,
  region: HolidayRegion,
  weekStartsOn: 0 | 1,
): MonthModel {
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay()
  const lead = weekStartsOn === 1 ? (firstWeekday + 6) % 7 : firstWeekday
  const total = daysInMonth(year, month)
  const cells: DayCell[] = []

  for (let i = 0; i < lead; i += 1) {
    const prev = addDays(year, month, 1, i - lead)
    cells.push(toCell(prev.year, prev.month, prev.day, region, false, year))
  }
  for (let day = 1; day <= total; day += 1) {
    cells.push(toCell(year, month, day, region, true, year))
  }
  while (cells.length % 7 !== 0) {
    const last = cells[cells.length - 1]
    const next = addDays(last.year, last.month, last.day, 1)
    cells.push(toCell(next.year, next.month, next.day, region, false, year))
  }

  const weeks: DayCell[][] = []
  const isoWeeks: number[] = []
  for (let i = 0; i < cells.length; i += 7) {
    const week = cells.slice(i, i + 7)
    weeks.push(week)
    const anchor = weekStartsOn === 1 ? week[0] : week[1] ?? week[0]
    isoWeeks.push(anchor.isoWeek)
  }

  return {
    year,
    month,
    title: `${year}年${month}月`,
    weeks,
    isoWeeks,
    solarMonths: collectSolarMonthSegments(year, month),
  }
}

function toCell(
  year: number,
  month: number,
  day: number,
  region: HolidayRegion,
  inMonth: boolean,
  modelYear: number,
): DayCell {
  const info = getDayInfo(year, month, day)
  const classified = classifyDay(region, year, month, day)
  const badge =
    classified.kind === 'rest' ? '休' : classified.kind === 'work' ? '班' : ''
  const markLabel =
    classified.holiday?.name ??
    (info.jieqi || info.traditionalFestival || '')

  return {
    ...info,
    inMonth,
    inYear: year === modelYear,
    kind: classified.kind,
    holiday: classified.holiday,
    badge,
    markLabel,
  }
}

export function defaultMonth(year: number, now = new Date()): number {
  if (now.getFullYear() === year) return now.getMonth() + 1
  return 1
}

export function defaultSelectedIso(year: number, now = new Date()): string {
  if (now.getFullYear() === year) {
    return isoDate(year, now.getMonth() + 1, now.getDate())
  }
  return isoDate(year, 1, 1)
}

export function homeMonthLabel(year: number, now = new Date()): string {
  return now.getFullYear() === year ? '回到本月' : `${year}年1月`
}

export function parseIso(iso: string): { year: number; month: number; day: number } {
  const [year, month, day] = iso.split('-').map(Number)
  return { year, month, day }
}

export function cellCaption(cell: DayCell): string {
  if (cell.lichunHandover) {
    return `立春 ${cell.lichunHandover.time}`
  }
  if (cell.holiday?.kind === 'makeup') return cell.holiday.name
  if (cell.holiday?.name) return cell.holiday.name
  if (cell.jieqi) return cell.jieqi
  if (cell.traditionalFestival) return cell.traditionalFestival
  return ''
}

export function initialYear(now = new Date()): number {
  return defaultYear(now)
}

export type { LichunBaZi, TianKeDiChong }
