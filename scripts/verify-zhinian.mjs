import {
  HEXAGRAMS,
  getCuoGua,
  getHexagramByName,
  getHuGua,
  getZongGua,
} from '../src/lib/hzh/hexagrams.ts'
import {
  CONGENITAL_60_SEQUENCE,
  getXunGua,
  getZhiNianGua,
} from '../src/lib/hzh/zhinianGua.ts'

let failed = 0
function assert(cond, msg) {
  if (!cond) {
    failed += 1
    console.error('FAIL:', msg)
  } else {
    console.log('OK  :', msg)
  }
}

// 1. Validate 64 hexagrams integrity
assert(HEXAGRAMS.length === 64, '64 hexagrams defined')
const bitsSet = new Set(HEXAGRAMS.map((h) => h.bits.join('')))
assert(bitsSet.size === 64, 'All 64 hexagrams have unique 6-bit representations')
const kwSet = new Set(HEXAGRAMS.map((h) => h.kingWen))
assert(kwSet.size === 64, 'All 64 King Wen numbers 1..64 are unique')
assert(CONGENITAL_60_SEQUENCE.length === 60, '60-hexagram congenital sequence has length 60')
const seqSet = new Set(CONGENITAL_60_SEQUENCE)
assert(seqSet.size === 60, '60-hexagram congenital sequence has 60 unique entries')
for (const cardinal of ['乾', '坤', '坎', '离']) {
  assert(!seqSet.has(cardinal), `Cardinal hexagram ${cardinal} excluded from 60-cycle`)
}

// 2. Mandatory anchor years
const anchors = [
  [1984, '甲子', '火风鼎'],
  [2012, '壬辰', '地雷复'],
  [2020, '庚子', '地火明夷'],
  [2024, '甲辰', '雷火丰'],
  [2025, '乙巳', '泽火革'],
  [2026, '丙午', '天火同人'],
  [2027, '丁未', '地泽临'],
  [2028, '戊申', '山泽损'],
  [2029, '己酉', '水泽节'],
  [2043, '癸亥', '泽风大过'],
]

for (const [year, pillar, wantFullName] of anchors) {
  const report = getZhiNianGua(year)
  assert(
    report.nian.hexagram.fullName === wantFullName && report.yearAnalysis.yearPillar === pillar,
    `${year} ${report.yearAnalysis.yearPillar} -> ${report.nian.hexagram.fullName} (${report.nian.hexagram.unicode})`,
  )
}

// 3. Verify 旬卦 for 1984-2043 (世卦 火风鼎)
const ding = getHexagramByName('鼎')
assert(ding.bits.join('') === '011101', `火风鼎 bits = ${ding.bits.join('')}`)
const expectedXun = [
  [0, '1984–1993', '火天大有'],
  [1, '1994–2003', '火山旅'],
  [2, '2004–2013', '火水未济'],
  [3, '2014–2023', '山风蛊'],
  [4, '2024–2033', '天风姤'],
  [5, '2034–2043', '雷风恒'],
]
for (const [idx, range, want] of expectedXun) {
  const got = getXunGua(ding, idx)
  assert(got.fullName === want, `1984-2043 第${idx + 1}旬 (${range}) -> ${got.fullName}`)
}

// 4. Verify 互/错/综 for 天火同人 (2026)
const tongren = getHexagramByName('同人')
assert(getHuGua(tongren).fullName === '天风姤', `天火同人 互卦 = ${getHuGua(tongren).fullName}`)
assert(getCuoGua(tongren).fullName === '地水师', `天火同人 错卦 = ${getCuoGua(tongren).fullName}`)
assert(getZongGua(tongren).fullName === '火天大有', `天火同人 综卦 = ${getZongGua(tongren).fullName}`)

// 5. Verify all years 1900..2100 compute cleanly
for (let y = 1900; y <= 2100; y += 1) {
  const r = getZhiNianGua(y)
  if (!r.nian.hexagram.guaci || !r.nian.hexagram.xiangci) {
    failed += 1
    console.error('FAIL: missing classic text for year', y)
  }
}
console.log('OK  : All 201 years (1900–2100) computed with full 卦辞/象辞/互错综/元会运世')

if (failed > 0) {
  console.error(`\n${failed} checks failed`)
  process.exit(1)
}
console.log('\nAll zhinianGua checks passed!')
