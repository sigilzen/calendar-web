import { Solar } from 'lunar-javascript'

function pad(n) {
  return String(n).padStart(2, '0')
}

function lichunChart(year, ziHourChangesDay = false) {
  const table = Solar.fromYmd(year, 2, 4).getLunar().getJieQiTable()
  const lichun = table['立春'] ?? table['LI_CHUN']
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
  let day = eight.getDay()
  if (exact.getHour() >= 23 && ziHourChangesDay) {
    day = lunar.getDayInGanZhiExact()
  }
  return {
    stamp: exact.toYmdHms(),
    hm: `${pad(exact.getMonth())}-${pad(exact.getDay())} ${pad(exact.getHour())}:${pad(exact.getMinute())}`,
    year: eight.getYear(),
    month: eight.getMonth(),
    day,
    hour: eight.getTime(),
    nightZi: exact.getHour() >= 23,
  }
}

const expected = {
  2002: { hm: '02-04 08:24', pillars: ['壬午', '壬寅', '癸卯', '丙辰'] },
  2006: { hm: '02-04 07:27', pillars: ['丙戌', '庚寅', '甲子', '戊辰'] },
  2007: { hm: '02-04 13:18', pillars: ['丁亥', '壬寅', '己巳', '辛未'] },
  2008: { hm: '02-04 19:00', pillars: ['戊子', '甲寅', '甲戌', '甲戌'] },
  2009: { hm: '02-04 00:49', pillars: ['己丑', '丙寅', '庚辰', '丙子'] },
  2010: { hm: '02-04 06:47', pillars: ['庚寅', '戊寅', '乙酉', '己卯'] },
  2014: { hm: '02-04 06:03', pillars: ['甲午', '丙寅', '丙午', '辛卯'] },
  2015: { hm: '02-04 11:58', pillars: ['乙未', '戊寅', '辛亥', '甲午'] },
  2016: { hm: '02-04 17:46', pillars: ['丙申', '庚寅', '丙辰', '丁酉'] },
  2017: { hm: '02-03 23:34', pillars: ['丁酉', '壬寅', '辛酉', '庚子'] },
  2018: { hm: '02-04 05:28', pillars: ['戊戌', '甲寅', '丁卯', '癸卯'] },
  2019: { hm: '02-04 11:14', pillars: ['己亥', '丙寅', '壬申', '丙午'] },
  2020: { hm: '02-04 17:03', pillars: ['庚子', '戊寅', '丁丑', '己酉'] },
  2021: { hm: '02-03 22:58', pillars: ['辛丑', '庚寅', '壬午', '辛亥'] },
  2024: { hm: '02-04 16:27', pillars: ['甲辰', '丙寅', '戊戌', '庚申'] },
  2025: { hm: '02-03 22:10', pillars: ['乙巳', '戊寅', '癸卯', '癸亥'] },
  2026: { hm: '02-04 04:02', pillars: ['丙午', '庚寅', '己酉', '丙寅'] },
  2027: { hm: '02-04 09:46', pillars: ['丁未', '壬寅', '甲寅', '己巳'] },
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

for (const [yearText, want] of Object.entries(expected)) {
  const year = Number(yearText)
  const got = lichunChart(year)
  const pillars = [got.year, got.month, got.day, got.hour]
  assert(got.hm === want.hm, `${year} 立春时刻 ${got.hm}`)
  assert(pillars.join(' ') === want.pillars.join(' '), `${year} 四柱 ${pillars.join(' ')}`)
}

const alt2017 = lichunChart(2017, true)
assert(alt2017.day === '壬戌', `2017 夜子时换日日柱 ${alt2017.day}`)

const nightZi = []
for (let year = 1900; year <= 2100; year += 1) {
  if (lichunChart(year).nightZi) nightZi.push(year)
}
assert(
  nightZi.join(',') === '1914,1947,1951,1984,2017,2050,2054,2083,2087',
  `夜子时立春年份 ${nightZi.join(',')}`,
)

function addMonths(year, month, delta) {
  const total = year * 12 + (month - 1) + delta
  return { year: Math.floor(total / 12), month: (total % 12) + 1 }
}
const m180 = addMonths(1990, 12, 179)
const m225 = addMonths(1990, 12, 224)
assert(m180.year === 2005 && m180.month === 11, '第180个月为 2005-11')
assert(m225.year === 2009 && m225.month === 8, '第225个月为 2009-08')

if (failed) {
  console.error(`\n${failed} checks failed`)
  process.exit(1)
}
console.log('\nall hzh checks passed')
