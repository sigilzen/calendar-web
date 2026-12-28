import { Solar } from 'lunar-javascript'
import { getLichunSolar } from '../lichun'
import { HEAVENLY_STEMS } from '../ganzhiRelation'
import { HIDDEN_STEMS, nayinOf } from './wuxing'

export interface PillarDetail {
  label: '年' | '月' | '日' | '时'
  pillar: string
  stem: string
  branch: string
  nayin: string
  hidden: string[]
}

export interface LichunChart {
  year: number
  stamp: string
  iso: string
  hour: number
  minute: number
  second: number
  nightZi: boolean
  ziHourChangesDay: boolean
  yearPillar: string
  monthPillar: string
  dayPillar: string
  hourPillar: string
  pillars: PillarDetail[]
  shengxiao: string
}

const HOUR_STEM_START: Record<string, number> = {
  甲: 0, 己: 0, 乙: 2, 庚: 2, 丙: 4, 辛: 4, 丁: 6, 壬: 6, 戊: 8, 癸: 8,
}

function hourPillarFromDayStem(dayStem: string, hourBranch: string): string {
  const start = HOUR_STEM_START[dayStem] ?? 0
  const zhiIndex = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'].indexOf(hourBranch)
  const stem = HEAVENLY_STEMS[(start + Math.max(0, zhiIndex)) % 10]
  return `${stem}${hourBranch}`
}

function detail(label: PillarDetail['label'], pillar: string): PillarDetail {
  const stem = pillar.slice(0, 1)
  const branch = pillar.slice(1, 2)
  return {
    label,
    pillar,
    stem,
    branch,
    nayin: nayinOf(pillar),
    hidden: HIDDEN_STEMS[branch] ?? [],
  }
}

/**
 * 立春四柱。默认与现有日历一致：lunar-javascript EightChar 默认派（sect 2，日柱按 Exact2）。
 * ziHourChangesDay=true 时，夜子时改用 Exact 日柱，并按该日干重排时柱，便于对照作者 2017 年写法。
 */
export function getLichunChart(year: number, ziHourChangesDay = false): LichunChart {
  const lichun = getLichunSolar(year)
  const exact = Solar.fromYmdHms(
    lichun.getYear(),
    lichun.getMonth(),
    lichun.getDay(),
    lichun.getHour(),
    lichun.getMinute(),
    lichun.getSecond(),
  )
  const lunar = exact.getLunar()
  const eight = lunar.getEightChar()
  eight.setSect(2)
  const nightZi = exact.getHour() >= 23
  const yearPillar = eight.getYear()
  const monthPillar = eight.getMonth()
  let dayPillar = eight.getDay()
  let hourPillar = eight.getTime()
  if (nightZi && ziHourChangesDay) {
    dayPillar = lunar.getDayInGanZhiExact()
    hourPillar = hourPillarFromDayStem(dayPillar.slice(0, 1), hourPillar.slice(1, 2) || '子')
  }
  return {
    year,
    stamp: exact.toYmdHms(),
    iso: exact.toYmd(),
    hour: exact.getHour(),
    minute: exact.getMinute(),
    second: exact.getSecond(),
    nightZi,
    ziHourChangesDay,
    yearPillar,
    monthPillar,
    dayPillar,
    hourPillar,
    pillars: [
      detail('年', yearPillar),
      detail('月', monthPillar),
      detail('日', dayPillar),
      detail('时', hourPillar),
    ],
    shengxiao: lunar.getYearShengXiaoExact(),
  }
}

export function nightZiLichunYears(from = 1900, to = 2100): number[] {
  const years: number[] = []
  for (let year = from; year <= to; year += 1) {
    if (getLichunChart(year).nightZi) years.push(year)
  }
  return years
}
