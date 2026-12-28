import { Solar } from 'lunar-javascript'

export interface LichunBaZi {
  gregorianYear: number
  solarYear: number
  solarMonth: number
  solarDay: number
  hour: number
  minute: number
  second: number
  iso: string
  stamp: string
  timeHm: string
  timeHms: string
  yearPillar: string
  monthPillar: string
  dayPillar: string
  hourPillar: string
  shengxiao: string
  beforeYearPillar: string
  beforeMonthPillar: string
  timestampLabel: string
  headerLabel: string
}

const cache = new Map<number, LichunBaZi>()

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

function isoDate(year: number, month: number, day: number): string {
  return `${year}-${pad(month)}-${pad(day)}`
}

/** 读取指定公历年的立春交节 Solar（含时分秒，北京时间口径由 lunar-javascript 给出）。 */
export function getLichunSolar(year: number): Solar {
  const table = Solar.fromYmd(year, 2, 4).getLunar().getJieQiTable()
  const lichun = table['立春'] ?? table['LI_CHUN']
  if (!lichun) {
    throw new Error(`无法计算 ${year} 年立春`)
  }
  if (lichun.getYear() !== year) {
    const fallback = Solar.fromYmd(year, 1, 15).getLunar().getJieQiTable()['立春']
    if (fallback && fallback.getYear() === year) return fallback
  }
  return lichun
}

function solarBefore(solar: Solar): Solar {
  if (solar.getSecond() > 0) {
    return Solar.fromYmdHms(
      solar.getYear(),
      solar.getMonth(),
      solar.getDay(),
      solar.getHour(),
      solar.getMinute(),
      solar.getSecond() - 1,
    )
  }
  if (solar.getMinute() > 0) {
    return Solar.fromYmdHms(
      solar.getYear(),
      solar.getMonth(),
      solar.getDay(),
      solar.getHour(),
      solar.getMinute() - 1,
      59,
    )
  }
  if (solar.getHour() > 0) {
    return Solar.fromYmdHms(
      solar.getYear(),
      solar.getMonth(),
      solar.getDay(),
      solar.getHour() - 1,
      59,
      59,
    )
  }
  const prev = Solar.fromYmd(solar.getYear(), solar.getMonth(), solar.getDay()).next(-1)
  return Solar.fromYmdHms(prev.getYear(), prev.getMonth(), prev.getDay(), 23, 59, 59)
}

/**
 * 以立春精确交节时刻排出四柱。
 * 使用交节 Solar 自身的时分秒，保证年柱为新年干支、月柱为寅月。
 */
export function getLichunBaZi(year: number): LichunBaZi {
  const cached = cache.get(year)
  if (cached) return cached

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
  const before = solarBefore(exact).getLunar()

  const timeHm = `${pad(exact.getHour())}:${pad(exact.getMinute())}`
  const timeHms = `${timeHm}:${pad(exact.getSecond())}`
  const result: LichunBaZi = {
    gregorianYear: year,
    solarYear: exact.getYear(),
    solarMonth: exact.getMonth(),
    solarDay: exact.getDay(),
    hour: exact.getHour(),
    minute: exact.getMinute(),
    second: exact.getSecond(),
    iso: isoDate(exact.getYear(), exact.getMonth(), exact.getDay()),
    stamp: exact.toYmdHms(),
    timeHm,
    timeHms,
    yearPillar: eight.getYear(),
    monthPillar: eight.getMonth(),
    dayPillar: eight.getDay(),
    hourPillar: eight.getTime(),
    shengxiao: lunar.getYearShengXiaoExact(),
    beforeYearPillar: before.getYearInGanZhiExact(),
    beforeMonthPillar: before.getMonthInGanZhiExact(),
    timestampLabel: `立春：${exact.getYear()}年${exact.getMonth()}月${exact.getDay()}日 ${timeHms}（北京时间）`,
    headerLabel: `${year} · ${eight.getYear()}年（自${exact.getMonth()}月${exact.getDay()}日 ${timeHm} 立春起）`,
  }
  cache.set(year, result)
  return result
}

export function lichunHandoverNote(year: number): string {
  const info = getLichunBaZi(year)
  return `立春前：${info.beforeYearPillar}年 / 立春后：${info.yearPillar}年`
}
