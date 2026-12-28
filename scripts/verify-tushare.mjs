import {
  buildYearSummaryText,
  computeSolarTermMarketImpact,
  computeYearStats,
  detectSecurityKind,
  parseTushareResponse,
  rowsToBars,
  TushareError,
} from '../src/services/tushare.ts'

let failed = 0
function assert(cond, msg) {
  if (!cond) {
    failed += 1
    console.error('FAIL:', msg)
  } else {
    console.log('OK  :', msg)
  }
}
function close(a, b, eps = 0.02) {
  return Math.abs(a - b) <= eps
}

// --- parsing ---
const payload = {
  code: 0,
  msg: null,
  data: {
    fields: ['ts_code', 'trade_date', 'open', 'high', 'low', 'close', 'pre_close', 'change', 'pct_chg', 'vol', 'amount'],
    items: [
      ['000001.SH', '20240103', 2962.28, 2967.25, 2953.29, 2967.25, 2974.93, -7.68, -0.26, 300000000, 350000000],
      ['000001.SH', '20240102', 2972.78, 2976.27, 2962.28, 2974.93, 2974.93, 0, 0, 280000000, 330000000],
    ],
  },
}
const rows = parseTushareResponse(payload)
assert(rows.length === 2 && rows[0].trade_date === '20240103', 'parse maps fields to row objects')
const bars = rowsToBars(rows)
assert(bars[0].trade_date === '20240102' && bars[1].trade_date === '20240103', 'rowsToBars sorts ascending by trade_date')

let threw = null
try {
  parseTushareResponse({ code: 2002, msg: '抱歉，您没有访问该接口的权限，权限不足' })
} catch (error) {
  threw = error
}
assert(threw instanceof TushareError && threw.kind === 'permission', 'permission error classified')

threw = null
try {
  parseTushareResponse({ code: 40101, msg: 'token无效' })
} catch (error) {
  threw = error
}
assert(threw instanceof TushareError && threw.kind === 'auth', 'invalid token classified')

assert(detectSecurityKind('000001.SH') === 'index', '000001.SH is index')
assert(detectSecurityKind('000001.SZ') === 'stock', '000001.SZ is stock')
assert(detectSecurityKind('600519.SH') === 'stock', '600519.SH is stock')
assert(detectSecurityKind('399006.SZ') === 'index', '399006.SZ is index')
assert(detectSecurityKind('000300.SH') === 'index', '000300.SH is index')

// --- yearly stats ---
// Synthetic year: Jan rises 100 -> 120, Feb falls to 90, Mar recovers to 110.
function bar(date, open, high, low, close, pre) {
  return {
    ts_code: '000001.SH',
    trade_date: date,
    open, high, low, close,
    pre_close: pre,
    change: close - pre,
    pct_chg: ((close - pre) / pre) * 100,
    vol: 1,
    amount: 10,
  }
}
const yearBars = [
  bar('20240102', 100, 102, 99, 101, 100),
  bar('20240131', 101, 121, 100, 120, 101),
  bar('20240201', 120, 120, 108, 110, 120),
  bar('20240228', 110, 111, 88, 90, 110),
  bar('20240301', 90, 112, 89, 110, 90),
  bar('20240329', 110, 113, 105, 110, 110),
]
const stats = computeYearStats(2024, yearBars)
assert(stats !== null, 'year stats computed')
assert(stats.yearOpen === 100, 'yearOpen is first open')
assert(stats.yearClose === 110, 'yearClose is last close')
assert(stats.yearHigh === 121 && stats.yearHighDate === '20240131', 'year high and date')
assert(stats.yearLow === 88 && stats.yearLowDate === '20240228', 'year low and date')
assert(close(stats.ytdPct, 10), 'ytd pct vs first pre_close is +10%')
// peak close 120 -> trough close 90 = -25%
assert(close(stats.maxDrawdownPct, -25), 'max drawdown from peak close 120 to 90 is -25%')
assert(stats.tradingDays === 6, 'trading day count')
assert(stats.monthlyStats.length === 12, '12 monthly buckets')
assert(close(stats.monthlyStats[0].pctChange, 20), 'January +20% vs pre_close 100')
assert(close(stats.monthlyStats[1].pctChange, -25), 'February -25% vs January close 120')
assert(close(stats.monthlyStats[2].pctChange, 22.22), 'March +22.22% vs February close 90')
assert(stats.monthlyStats[3].pctChange === null, 'April has no data')

const summary = buildYearSummaryText({
  tsCode: '000001.SH',
  year: 2024,
  dailyRows: yearBars,
  contextRows: yearBars,
  stats,
  fetchedAt: new Date().toISOString(),
})
assert(summary.includes('年度') === false || summary.includes('区间涨跌幅'), 'summary text includes return')
assert(summary.includes('2024-01-31') && summary.includes('2024-02-28'), 'summary includes high/low dates')

// --- solar terms ---
// Build weekday-like sequence of 30 sessions in Jan 2024, with a peak at index 10 and trough at index 20.
const seq = []
let price = 100
for (let i = 0; i < 30; i += 1) {
  const day = String(i + 1).padStart(2, '0')
  let close
  if (i < 10) close = 100 + i * 2
  else if (i < 20) close = 120 - (i - 10) * 3
  else close = 90 + (i - 20)
  const high = close + 1
  const low = close - 1
  seq.push(bar('202401' + day, close, high, low, close, price))
  price = close
}
// index 10 close = 120, high 121 is window max
const impacts = computeSolarTermMarketImpact(seq, [
  { name: '峰值节气', iso: '2024-01-11' },
  { name: '谷值节气', iso: '2024-01-21' },
  { name: '休市节气', iso: '2024-01-06' },
])
assert(impacts[0].t0Date === '20240111', 'exact trading day used as T0')
assert(impacts[0].turning === '阶段高点', 'peak day flagged 阶段高点')
assert(impacts[1].turning === '阶段低点', 'trough day flagged 阶段低点')
assert(impacts[0].before5Pct !== null && impacts[0].after5Pct !== null, 'before/after 5-day returns present')
assert(impacts[0].before5Pct > 0, 'rise into the peak is positive')
assert(impacts[0].after5Pct < 0, 'decline after the peak is negative')

// weekend: remove 20240106 so nearest next trading day is used
const without = seq.filter((item) => item.trade_date !== '20240106')
const weekend = computeSolarTermMarketImpact(without, [{ name: '休市', iso: '2024-01-06' }])
assert(weekend[0].t0Date === '20240107', 'non-trading term date maps to next trading day')

if (failed) {
  console.error('\n' + failed + ' assertion(s) failed')
  process.exit(1)
}
console.log('\nAll tushare checks passed')
