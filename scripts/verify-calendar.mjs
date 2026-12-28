import { Lunar, Solar } from 'lunar-javascript'

function pad(n) {
  return String(n).padStart(2, '0')
}

function isoDate(year, month, day) {
  return `${year}-${pad(month)}-${pad(day)}`
}

function lichunBaZi(year) {
  const lichun = Solar.fromYmd(year, 2, 4).getLunar().getJieQiTable()['立春']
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
  const beforeSecond = Math.max(0, lichun.getSecond() - 1)
  const before = Solar.fromYmdHms(
    lichun.getYear(),
    lichun.getMonth(),
    lichun.getDay(),
    lichun.getHour(),
    lichun.getMinute(),
    beforeSecond,
  ).getLunar()
  return {
    stamp: exact.toYmdHms(),
    year: eight.getYear(),
    month: eight.getMonth(),
    day: eight.getDay(),
    hour: eight.getTime(),
    beforeYear: before.getYearInGanZhiExact(),
    noonJan1: Solar.fromYmdHms(year, 1, 1, 12, 0, 0).getLunar().getYearInGanZhiExact(),
    lunarNewYearLabel: Solar.fromYmd(year, 1, 1).getLunar().getYearInGanZhi(),
  }
}

function easterSunday(year) {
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
  return isoDate(year, month, day)
}

const expected = {
  2026: { stamp: '2026-02-04 04:02:08', year: '丙午', month: '庚寅', day: '己酉', hour: '丙寅', beforeYear: '乙巳' },
  2027: { stamp: '2027-02-04 09:46:18', year: '丁未', month: '壬寅', day: '甲寅', hour: '己巳', beforeYear: '丙午' },
  2028: { stamp: '2028-02-04 15:31:13', year: '戊申', month: '甲寅', day: '己未', hour: '壬申', beforeYear: '丁未' },
}

let failed = 0
function assert(cond, message) {
  if (!cond) {
    failed += 1
    console.error('FAIL', message)
  } else {
    console.log('OK  ', message)
  }
}

for (const year of [2026, 2027, 2028]) {
  const got = lichunBaZi(year)
  const want = expected[year]
  console.log(year, got)
  assert(got.stamp === want.stamp, `${year} 立春时刻 ${got.stamp}`)
  assert(got.year === want.year, `${year} 年柱 ${got.year}`)
  assert(got.month === want.month, `${year} 月柱 ${got.month}`)
  assert(got.day === want.day, `${year} 日柱 ${got.day}`)
  assert(got.hour === want.hour, `${year} 时柱 ${got.hour}`)
  assert(got.beforeYear === want.beforeYear, `${year} 立春前年柱 ${got.beforeYear}`)
  assert(got.noonJan1 === want.beforeYear, `${year}-01-01 正午仍为 ${got.noonJan1}`)
}

assert(easterSunday(2027) === '2027-03-28', `2027 复活节 ${easterSunday(2027)}`)
assert(Lunar.fromYmd(2027, 1, 1).getSolar().toYmd() === '2027-02-06', '2027 春节')
assert(Lunar.fromYmd(2026, 1, 1).getSolar().toYmd() === '2026-02-17', '2026 春节')
assert(
  Solar.fromYmd(2026, 4, 5).getLunar().getJieQiTable()['清明'].toYmd() === '2026-04-05',
  '2026 清明',
)

if (failed) {
  console.error(`\n${failed} checks failed`)
  process.exit(1)
}
console.log('\nAll checks passed')
