declare module 'lunar-javascript' {
  export class Solar {
    static fromYmd(year: number, month: number, day: number): Solar
    static fromYmdHms(
      year: number,
      month: number,
      day: number,
      hour: number,
      minute: number,
      second: number,
    ): Solar
    getLunar(): Lunar
    getWeek(): number
    getYear(): number
    getMonth(): number
    getDay(): number
    getHour(): number
    getMinute(): number
    getSecond(): number
    getFestivals(): string[]
    getOtherFestivals(): string[]
    next(days: number): Solar
    toYmd(): string
    toYmdHms(): string
  }

  export class Lunar {
    static fromYmd(year: number, month: number, day: number): Lunar
    getMonthInChinese(): string
    getDayInChinese(): string
    getYearInChinese(): string
    getYearInGanZhi(): string
    getYearInGanZhiByLiChun(): string
    getYearInGanZhiExact(): string
    getMonthInGanZhi(): string
    getMonthInGanZhiExact(): string
    getDayInGanZhi(): string
    getDayInGanZhiExact(): string
    getDayInGanZhiExact2(): string
    getTimeInGanZhi(): string
    getYearShengXiao(): string
    getYearShengXiaoExact(): string
    getJieQi(): string
    getFestivals(): string[]
    getOtherFestivals(): string[]
    getJieQiTable(): Record<string, Solar>
    getDayYi(): string[]
    getDayJi(): string[]
    getDayNaYin(): string
    getDayChongDesc(): string
    getPengZuGan(): string
    getPengZuZhi(): string
    getEightChar(): EightChar
    getSolar(): Solar
    toString(): string
  }

  export class EightChar {
    getYear(): string
    getMonth(): string
    getDay(): string
    getTime(): string
    getYearNaYin(): string
    setSect(sect: number): void
    getSect(): number
  }
}
