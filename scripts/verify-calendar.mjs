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

const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸']
const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']
const STEM_ELEMENTS = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水']
const ELEMENT_CONTROLS = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' }

function splitPillar(pillar) {
  return { stem: pillar.slice(0, 1), branch: pillar.slice(1, 2) }
}

function isStemKe(stemA, stemB) {
  const idxA = STEMS.indexOf(stemA)
  const idxB = STEMS.indexOf(stemB)
  if (idxA < 0 || idxB < 0) return false
  const delta = (idxA - idxB + 10) % 10
  return delta === 4 || delta === 6
}

function isBranchChong(branchA, branchB) {
  const idxA = BRANCHES.indexOf(branchA)
  const idxB = BRANCHES.indexOf(branchB)
  if (idxA < 0 || idxB < 0) return false
  return (idxA - idxB + 12) % 12 === 6
}

function isTianKeDiChong(pillarA, pillarB) {
  const a = splitPillar(pillarA)
  const b = splitPillar(pillarB)
  return isStemKe(a.stem, b.stem) && isBranchChong(a.branch, b.branch)
}

function stemKePhrase(stemA, stemB) {
  const elementA = STEM_ELEMENTS[STEMS.indexOf(stemA)]
  const elementB = STEM_ELEMENTS[STEMS.indexOf(stemB)]
  if (ELEMENT_CONTROLS[elementA] === elementB) return `${stemA}${elementA}克${stemB}${elementB}`
  if (ELEMENT_CONTROLS[elementB] === elementA) return `${stemB}${elementB}克${stemA}${elementA}`
  return ''
}

function describeTianKeDiChong(pillar, yearPillar, kind) {
  if (!isTianKeDiChong(pillar, yearPillar)) return null
  const a = splitPillar(pillar)
  const b = splitPillar(yearPillar)
  const stemKe = stemKePhrase(a.stem, b.stem)
  const branchChong = `${a.branch}${b.branch}相冲`
  const unit = kind === '日' ? '日' : '月'
  return {
    tooltip: `${pillar}${unit} 与 ${yearPillar}年 天克地冲（${stemKe} · ${branchChong}）`,
    detail: `${kind}柱天克地冲：${pillar}${unit} 冲克 ${yearPillar}年（${stemKe} · ${branchChong}）`,
  }
}

function noonPillars(year, month, day) {
  const lunar = Solar.fromYmdHms(year, month, day, 12, 0, 0).getLunar()
  return {
    year: lunar.getYearInGanZhiExact(),
    month: lunar.getMonthInGanZhiExact(),
    day: lunar.getDayInGanZhiExact(),
  }
}

function eachDay(year, month, startDay, endDay) {
  const days = []
  for (let day = startDay; day <= endDay; day += 1) {
    days.push({ year, month, day, ...noonPillars(year, month, day) })
  }
  return days
}

function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

function collectSolarMonthSegments(year, month) {
  const segments = []
  const total = daysInMonth(year, month)
  const push = (monthGanZhi, yearGanZhi) => {
    const last = segments[segments.length - 1]
    if (last && last.monthGanZhi === monthGanZhi && last.yearGanZhi === yearGanZhi) return
    segments.push({
      monthGanZhi,
      yearGanZhi,
      clash: describeTianKeDiChong(monthGanZhi, yearGanZhi, '月'),
    })
  }
  for (let day = 1; day <= total; day += 1) {
    for (const hour of [0, 12, 23]) {
      const lunar = Solar.fromYmdHms(year, month, day, hour, hour === 23 ? 59 : 0, hour === 23 ? 59 : 0).getLunar()
      push(lunar.getMonthInGanZhiExact(), lunar.getYearInGanZhiExact())
    }
  }
  return segments
}

const kePairs = [
  ['甲', '戊'],
  ['乙', '己'],
  ['戊', '壬'],
  ['己', '癸'],
  ['壬', '丙'],
  ['癸', '丁'],
  ['丙', '庚'],
  ['丁', '辛'],
  ['庚', '甲'],
  ['辛', '乙'],
]
for (const [a, b] of kePairs) {
  assert(isStemKe(a, b) && isStemKe(b, a), `天干相克 ${a}↔${b}`)
}
assert(!isStemKe('甲', '己'), '甲己不同性不相克于天克口径')
assert(!isStemKe('甲', '乙'), '甲乙同气不相克')

const chongPairs = [
  ['子', '午'],
  ['丑', '未'],
  ['寅', '申'],
  ['卯', '酉'],
  ['辰', '戌'],
  ['巳', '亥'],
]
for (const [a, b] of chongPairs) {
  assert(isBranchChong(a, b) && isBranchChong(b, a), `地支六冲 ${a}↔${b}`)
}
assert(!isBranchChong('丑', '午'), '丑午不相冲')

assert(isTianKeDiChong('癸丑', '丁未'), '癸丑 与 丁未 天克地冲')
assert(isTianKeDiChong('辛丑', '丁未'), '辛丑 与 丁未 天克地冲')
assert(isTianKeDiChong('壬子', '丙午'), '壬子 与 丙午 天克地冲')
assert(isTianKeDiChong('庚子', '丙午'), '庚子 与 丙午 天克地冲')
assert(isTianKeDiChong('甲寅', '戊申'), '甲寅 与 戊申 天克地冲')
assert(!isTianKeDiChong('辛丑', '丙午'), '辛丑 与 丙午 不是天克地冲')
assert(
  describeTianKeDiChong('癸丑', '丁未', '日')?.tooltip === '癸丑日 与 丁未年 天克地冲（癸水克丁火 · 丑未相冲）',
  '癸丑日说明文案',
)
assert(
  describeTianKeDiChong('甲寅', '戊申', '月')?.tooltip === '甲寅月 与 戊申年 天克地冲（甲木克戊土 · 寅申相冲）',
  '甲寅月说明文案',
)

const postLichun2027 = []
for (let month = 1; month <= 12; month += 1) {
  postLichun2027.push(...eachDay(2027, month, 1, daysInMonth(2027, month)))
}
const dingweiDays = postLichun2027.filter((item) => item.year === '丁未')
const dingweiClashPillars = [...new Set(dingweiDays.filter((item) => isTianKeDiChong(item.day, item.year)).map((item) => item.day))]
assert(
  dingweiClashPillars.length === 2 && dingweiClashPillars.includes('癸丑') && dingweiClashPillars.includes('辛丑'),
  `2027 丁未年日柱天克地冲仅癸丑/辛丑，实际 ${dingweiClashPillars.join(',')}`,
)
assert(dingweiDays.some((item) => item.day === '癸丑' && isTianKeDiChong(item.day, item.year)), '2027 存在癸丑日冲克丁未年')
assert(dingweiDays.some((item) => item.day === '辛丑' && isTianKeDiChong(item.day, item.year)), '2027 存在辛丑日冲克丁未年')

const jan2027 = eachDay(2027, 1, 1, 31)
assert(jan2027.every((item) => item.year === '丙午'), '2027年1月全年柱仍为丙午')
const jan2027ClashPillars = [...new Set(jan2027.filter((item) => isTianKeDiChong(item.day, item.year)).map((item) => item.day))]
assert(
  jan2027ClashPillars.every((pillar) => pillar === '壬子' || pillar === '庚子') && jan2027ClashPillars.includes('庚子'),
  `2027年1月丙午年日柱天克地冲只可能是壬子/庚子，实际 ${jan2027ClashPillars.join(',')}`,
)

const bingwuDays = []
for (let month = 2; month <= 12; month += 1) {
  bingwuDays.push(...eachDay(2026, month, month === 2 ? 5 : 1, daysInMonth(2026, month)))
}
bingwuDays.push(...eachDay(2027, 1, 1, 31), ...eachDay(2027, 2, 1, 3))
const bingwuClashPillars = [...new Set(bingwuDays.filter((item) => item.year === '丙午' && isTianKeDiChong(item.day, item.year)).map((item) => item.day))]
assert(
  bingwuClashPillars.length === 2 && bingwuClashPillars.includes('壬子') && bingwuClashPillars.includes('庚子'),
  `立春前丙午年日柱天克地冲仅壬子/庚子，实际 ${bingwuClashPillars.join(',')}`,
)

const jan2028 = collectSolarMonthSegments(2028, 1)
const jan2028Clash = jan2028.filter((segment) => segment.clash)
assert(
  jan2028Clash.some((segment) => segment.monthGanZhi === '癸丑' && segment.yearGanZhi === '丁未'),
  `2028年1月小寒后癸丑月对丁未年天克地冲，实际 ${JSON.stringify(jan2028)}`,
)

const feb2028 = collectSolarMonthSegments(2028, 2)
const feb2028Clash = feb2028.filter((segment) => segment.clash)
assert(
  feb2028Clash.some((segment) => segment.monthGanZhi === '甲寅' && segment.yearGanZhi === '戊申'),
  `2028年2月立春后甲寅月对戊申年天克地冲，实际 ${JSON.stringify(feb2028)}`,
)

const jan2027Months = collectSolarMonthSegments(2027, 1)
assert(
  jan2027Months.some((segment) => segment.monthGanZhi === '辛丑' && segment.yearGanZhi === '丙午' && !segment.clash),
  `2027年1月小寒后辛丑月对丙午年不是天克地冲，实际 ${JSON.stringify(jan2027Months)}`,
)
assert(
  jan2027Months.some((segment) => segment.monthGanZhi === '庚子' && segment.yearGanZhi === '丙午' && segment.clash),
  `2027年1月小寒前庚子月对丙午年天克地冲，实际 ${JSON.stringify(jan2027Months)}`,
)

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
