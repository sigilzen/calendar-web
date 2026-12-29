import {
  buildYearSummaryText,
  callTushare,
  computeSolarTermMarketImpact,
  computeYearStats,
  DEFAULT_TUSHARE_CONFIG,
  detectSecurityKind,
  fetchSecurityQuery,
  fetchTushareServerStatus,
  fetchYearIndexDaily,
  getActiveSource,
  isConfigured,
  isEffectivelyConfigured,
  parseTushareResponse,
  parseTushareServerStatus,
  rowsToBars,
  testTushareConnection,
  TushareError,
  unlockTushareServerAccess,
} from '../src/services/tushare.ts'
import tushareApi from '../api/tushare.ts'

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

// --- server-env mode ---
const emptyConfig = { ...DEFAULT_TUSHARE_CONFIG, token: '' }
const localConfig = { ...DEFAULT_TUSHARE_CONFIG, token: 'local-token' }
const serverOn = { checked: true, serverConfigured: true, defaultApiUrl: 'https://api.tushare.pro', defaultIndex: '000001.SH' }
const serverOff = { checked: true, serverConfigured: false }

assert(isConfigured(emptyConfig) === false, 'local isConfigured is false without token')
assert(isEffectivelyConfigured(emptyConfig, serverOn) === true, 'effective isConfigured is true with server env')
assert(isEffectivelyConfigured(emptyConfig, serverOff) === false, 'effective isConfigured is false without token or server env')
assert(isEffectivelyConfigured(localConfig, serverOff) === true, 'effective isConfigured is true with local token')
assert(getActiveSource(localConfig, serverOn) === 'local', 'local token wins over server env')
assert(getActiveSource(emptyConfig, serverOn) === 'server', 'empty local token uses server source')
assert(getActiveSource(emptyConfig, serverOff) === 'none', 'no token and no server env is none')

const parsedStatus = parseTushareServerStatus({
  serverConfigured: true,
  defaultApiUrl: 'https://api.tushare.pro',
  defaultIndex: '000300.SH',
  token: 'should-not-be-copied',
  TUSHARE_TOKEN: 'should-not-be-copied',
  accessKey: 'should-not-be-copied-key',
  TUSHARE_ACCESS_KEY: 'should-not-be-copied-key',
})
assert(parsedStatus.serverConfigured === true && parsedStatus.defaultIndex === '000300.SH', 'parse server status fields')
assert(!('token' in parsedStatus) && !JSON.stringify(parsedStatus).includes('should-not-be-copied'), 'parsed server status never keeps a token')
assert(!JSON.stringify(parsedStatus).includes('should-not-be-copied-key'), 'parsed server status never keeps an access key')

const offlineStatus = await fetchTushareServerStatus(async () => {
  throw new Error('offline')
})
assert(offlineStatus.checked === true && offlineStatus.serverConfigured === false, 'offline GET /api/tushare falls back to serverConfigured false')

const missingApiStatus = await fetchTushareServerStatus(async () => new Response('not found', { status: 404 }))
assert(missingApiStatus.serverConfigured === false, 'static preview 404 is treated as serverConfigured false')

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

const tradeCalOk = {
  code: 0,
  msg: null,
  data: { fields: ['cal_date', 'is_open'], items: [['20240102', 1]] },
}
const indexDailyOk = {
  code: 0,
  msg: null,
  data: {
    fields: ['ts_code', 'trade_date', 'open', 'high', 'low', 'close', 'pre_close', 'change', 'pct_chg', 'vol', 'amount'],
    items: [['000001.SH', '20240102', 2972.78, 2976.27, 2962.28, 2974.93, 2974.93, 0, 0, 280000000, 330000000]],
  },
}

let captured = null
const serverFetch = async (url, init) => {
  captured = { url, body: JSON.parse(String(init?.body ?? '{}')) }
  if (captured.body.api_name === 'trade_cal') return jsonResponse(tradeCalOk)
  return jsonResponse(indexDailyOk)
}

await callTushare(emptyConfig, { api_name: 'index_daily', params: { ts_code: '000001.SH' } }, { fetchImpl: serverFetch, useServerEnv: true })
assert(captured.url === '/api/tushare', 'server-env callTushare posts to /api/tushare')
assert(captured.body.token === '', 'server-env callTushare sends empty token')
assert(captured.body.useServerEnv === true, 'server-env callTushare sets useServerEnv')
assert(!('targetUrl' in captured.body), 'server-env callTushare does not send a client targetUrl')

captured = null
await fetchYearIndexDaily(emptyConfig, '000001.SH', 2024, { fetchImpl: serverFetch, useServerEnv: true, force: true })
assert(captured.url === '/api/tushare' && captured.body.token === '' && captured.body.useServerEnv === true, 'fetchYearIndexDaily routes through server env')

captured = null
await fetchSecurityQuery(emptyConfig, '000001.SH', '20240101', '20240131', 'index', { fetchImpl: serverFetch, useServerEnv: true, force: true })
assert(captured.url === '/api/tushare' && captured.body.token === '' && captured.body.useServerEnv === true, 'fetchSecurityQuery routes through server env')

captured = null
const testResult = await testTushareConnection(emptyConfig, { fetchImpl: serverFetch, useServerEnv: true })
assert(testResult.ok === true, 'testTushareConnection works in server-env mode with blank local token')
assert(captured.url === '/api/tushare' && captured.body.token === '', 'testTushareConnection posts empty token in server-env mode')

let localBlocked = null
try {
  await callTushare(emptyConfig, { api_name: 'trade_cal' }, { fetchImpl: serverFetch })
} catch (error) {
  localBlocked = error
}
assert(localBlocked instanceof TushareError && localBlocked.kind === 'config', 'callTushare still requires a token when server env is not used')

const SECRET = 'super-secret-tushare-token-do-not-leak'
const ACCESS_KEY = 'owner-access-key-do-not-leak'
const previousToken = process.env.TUSHARE_TOKEN
const previousUrl = process.env.TUSHARE_API_URL
const previousIndex = process.env.TUSHARE_DEFAULT_INDEX
const previousAccess = process.env.TUSHARE_ACCESS_KEY
process.env.TUSHARE_TOKEN = SECRET
process.env.TUSHARE_API_URL = 'https://api.tushare.pro'
process.env.TUSHARE_DEFAULT_INDEX = '000300.SH'
delete process.env.TUSHARE_ACCESS_KEY

function leaksSecret(text) {
  return text.includes(SECRET) || text.includes(ACCESS_KEY)
}

try {
  const apiSource = await (await import('node:fs/promises')).readFile(new URL('../api/tushare.ts', import.meta.url), 'utf8')
  assert(apiSource.includes('timingSafeEqual'), 'access key comparison uses crypto.timingSafeEqual')

  const failClosedGet = await tushareApi.fetch(new Request('https://calendar.example/api/tushare', { method: 'GET' }))
  const failClosedGetText = await failClosedGet.text()
  const failClosedGetBody = JSON.parse(failClosedGetText)
  assert(failClosedGetBody.serverConfigured === false, 'GET stays locked when TUSHARE_ACCESS_KEY is missing')
  assert(failClosedGetBody.serverTokenConfigured === true, 'GET reports that a server token exists')
  assert(failClosedGetBody.accessKeyConfigured === false, 'GET reports missing access key')
  assert(!leaksSecret(failClosedGetText), 'fail-closed GET never leaks secrets')

  const failClosedPost = await tushareApi.fetch(new Request('https://calendar.example/api/tushare', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ api_name: 'trade_cal', token: '', useServerEnv: true, params: {}, fields: '' }),
  }))
  const failClosedPostBody = await failClosedPost.json()
  assert(failClosedPost.status === 403, 'POST refuses server token when TUSHARE_ACCESS_KEY is missing')
  assert(String(failClosedPostBody.error).includes('TUSHARE_ACCESS_KEY'), 'fail-closed error tells owner to configure TUSHARE_ACCESS_KEY')
  assert(!leaksSecret(JSON.stringify(failClosedPostBody)), 'fail-closed POST never leaks secrets')

  process.env.TUSHARE_ACCESS_KEY = ACCESS_KEY

  const getRes = await tushareApi.fetch(new Request('https://calendar.example/api/tushare', { method: 'GET' }))
  const getText = await getRes.text()
  const getBody = JSON.parse(getText)
  assert(getRes.status === 200, 'GET /api/tushare returns 200')
  assert(getRes.headers.get('Cache-Control') === 'no-store', 'GET /api/tushare sets Cache-Control no-store')
  assert(getBody.serverConfigured === false, 'GET reports serverConfigured false until this device is unlocked')
  assert(getBody.accessKeyRequired === true && getBody.unlocked === false, 'GET reports that an access key is required')
  assert(getBody.defaultApiUrl === 'https://api.tushare.pro', 'GET returns defaultApiUrl')
  assert(getBody.defaultIndex === '000300.SH', 'GET returns defaultIndex from env')
  assert(!leaksSecret(getText) && !('token' in getBody) && !('TUSHARE_TOKEN' in getBody) && !('accessKey' in getBody) && !('TUSHARE_ACCESS_KEY' in getBody), 'GET never leaks TUSHARE_TOKEN or TUSHARE_ACCESS_KEY')

  const unlockedGet = await tushareApi.fetch(new Request('https://calendar.example/api/tushare', {
    method: 'GET',
    headers: { 'X-Tushare-Access-Key': ACCESS_KEY },
  }))
  const unlockedGetBody = await unlockedGet.json()
  assert(unlockedGetBody.serverConfigured === true && unlockedGetBody.unlocked === true, 'GET with a valid access key reports unlocked server config')

  const putRes = await tushareApi.fetch(new Request('https://calendar.example/api/tushare', { method: 'PUT' }))
  const putBody = await putRes.json()
  assert(putRes.status === 405 && typeof putBody.error === 'string', 'non GET/POST methods return 405 JSON')
  assert(!leaksSecret(JSON.stringify(putBody)), '405 response never leaks secrets')

  const originalFetch = globalThis.fetch
  let upstreamBody = null
  globalThis.fetch = async (url, init) => {
    upstreamBody = { url: String(url), body: JSON.parse(String(init?.body ?? '{}')) }
    return jsonResponse(tradeCalOk)
  }
  try {
    const publicPost = await tushareApi.fetch(new Request('https://calendar.example/api/tushare', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_name: 'trade_cal', token: '', useServerEnv: true, params: {}, fields: '' }),
    }))
    const publicPostBody = await publicPost.json()
    assert(publicPost.status === 401, 'public POST cannot use server token without access key')
    assert(!leaksSecret(JSON.stringify(publicPostBody)), 'unauthorized server-token POST never leaks secrets')

    const wrongKeyPost = await tushareApi.fetch(new Request('https://calendar.example/api/tushare', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Tushare-Access-Key': 'wrong-key' },
      body: JSON.stringify({ api_name: 'trade_cal', token: '', useServerEnv: true, params: {}, fields: '' }),
    }))
    assert(wrongKeyPost.status === 401, 'wrong access key cannot use server token')

    const serverPost = await tushareApi.fetch(new Request('https://calendar.example/api/tushare', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Tushare-Access-Key': ACCESS_KEY },
      body: JSON.stringify({ api_name: 'trade_cal', token: '', useServerEnv: true, params: {}, fields: '' }),
    }))
    const serverPostText = await serverPost.text()
    assert(serverPost.status === 200, 'POST with empty token uses server env after access key unlock')
    assert(upstreamBody.body.token === SECRET, 'server injects TUSHARE_TOKEN upstream')
    assert(!leaksSecret(serverPostText), 'POST success response never leaks secrets')

    const localPost = await tushareApi.fetch(new Request('https://calendar.example/api/tushare', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_name: 'trade_cal', token: 'browser-override', targetUrl: 'https://api.tushare.pro', params: {}, fields: '' }),
    }))
    assert(localPost.status === 200, 'POST with personal token succeeds without access key')
    assert(upstreamBody.body.token === 'browser-override', 'personal token is forwarded instead of server token')

    const blocked = await tushareApi.fetch(new Request('https://calendar.example/api/tushare', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_name: 'trade_cal', token: 'browser-override', targetUrl: 'http://127.0.0.1/secret', params: {}, fields: '' }),
    }))
    const blockedBody = await blocked.json()
    assert(blocked.status === 400, 'SSRF protection still blocks localhost targetUrl')
    assert(!leaksSecret(JSON.stringify(blockedBody)), 'SSRF error never leaks secrets')

    const badUnlock = await tushareApi.fetch(new Request('https://calendar.example/api/tushare', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'unlock', accessKey: 'wrong-key' }),
    }))
    const badUnlockText = await badUnlock.text()
    assert(badUnlock.status === 401, 'unlock rejects a wrong access key')
    assert(!leaksSecret(badUnlockText), 'unlock error never leaks secrets')

    const unlock = await tushareApi.fetch(new Request('https://calendar.example/api/tushare', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'unlock', accessKey: ACCESS_KEY }),
    }))
    const unlockText = await unlock.text()
    const setCookie = unlock.headers.get('Set-Cookie') || ''
    assert(unlock.status === 200, 'unlock accepts the owner access key')
    assert(setCookie.includes('HttpOnly') && setCookie.includes('calendar_web_tushare_access='), 'unlock sets an HttpOnly access cookie')
    assert(!leaksSecret(unlockText), 'unlock response body never leaks secrets')

    const cookiePost = await tushareApi.fetch(new Request('https://calendar.example/api/tushare', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: 'calendar_web_tushare_access=' + encodeURIComponent(ACCESS_KEY) },
      body: JSON.stringify({ api_name: 'trade_cal', token: '', useServerEnv: true, params: {}, fields: '' }),
    }))
    assert(cookiePost.status === 200, 'HttpOnly access cookie can authorize server-token POST')

    const lock = await tushareApi.fetch(new Request('https://calendar.example/api/tushare', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'lock' }),
    }))
    const lockCookie = lock.headers.get('Set-Cookie') || ''
    assert(lock.status === 200 && lockCookie.includes('Max-Age=0'), 'lock clears the access cookie')
  } finally {
    globalThis.fetch = originalFetch
  }

  const unlockHelper = await unlockTushareServerAccess(ACCESS_KEY, async (_url, init) => {
    const body = JSON.parse(String(init?.body ?? '{}'))
    assert(body.action === 'unlock' && body.accessKey === ACCESS_KEY, 'unlock helper posts the access key')
    return jsonResponse({ unlocked: true })
  })
  assert(unlockHelper.ok === true, 'unlock helper succeeds on 200')

  delete process.env.TUSHARE_TOKEN
  const missing = await tushareApi.fetch(new Request('https://calendar.example/api/tushare', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ api_name: 'trade_cal', token: '', params: {}, fields: '' }),
  }))
  const missingBody = await missing.json()
  assert(missing.status === 400, 'POST without token or server env returns 400')
  assert(missingBody.error === '未配置 Tushare Token（请在设置中填写或在 Vercel 环境变量中配置 TUSHARE_TOKEN）', 'missing token error message matches spec')
  assert(!leaksSecret(JSON.stringify(missingBody)), 'missing-token error never leaks secrets')

  const getOff = await tushareApi.fetch(new Request('https://calendar.example/api/tushare', { method: 'GET' }))
  const getOffBody = await getOff.json()
  assert(getOffBody.serverConfigured === false, 'GET reports serverConfigured false when TUSHARE_TOKEN is unset')
} finally {
  if (previousToken === undefined) delete process.env.TUSHARE_TOKEN
  else process.env.TUSHARE_TOKEN = previousToken
  if (previousUrl === undefined) delete process.env.TUSHARE_API_URL
  else process.env.TUSHARE_API_URL = previousUrl
  if (previousIndex === undefined) delete process.env.TUSHARE_DEFAULT_INDEX
  else process.env.TUSHARE_DEFAULT_INDEX = previousIndex
  if (previousAccess === undefined) delete process.env.TUSHARE_ACCESS_KEY
  else process.env.TUSHARE_ACCESS_KEY = previousAccess
}

if (failed) {
  console.error('\n' + failed + ' assertion(s) failed')
  process.exit(1)
}
console.log('\nAll tushare checks passed')
