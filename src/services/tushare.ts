/**
 * Tushare Pro JSON-RPC client, local config, caching and market statistics.
 * Pure logic (no React) so it can be unit-tested from Node.
 */

export interface TushareConfig {
  apiUrl: string
  token: string
  useProxy: boolean
  defaultIndex: string
}

export interface TushareServerStatus {
  checked: boolean
  /** True only when this device is unlocked and may use the server-side Tushare token. */
  serverConfigured: boolean
  serverTokenConfigured?: boolean
  accessKeyConfigured?: boolean
  accessKeyRequired?: boolean
  unlocked?: boolean
  defaultApiUrl?: string
  defaultIndex?: string
}

export type TushareSource = 'local' | 'server' | 'none'

export const EMPTY_TUSHARE_SERVER_STATUS: TushareServerStatus = {
  checked: false,
  serverConfigured: false,
}

export const TUSHARE_CONFIG_KEY = 'calendar_web_tushare_config_v1'
export const DEFAULT_TUSHARE_API_URL = 'https://api.tushare.pro'
export const TUSHARE_PROXY_PATH = '/api/tushare'
/** Tushare 上证指数日线约自 1990-12-19 起。 */
export const TUSHARE_FIRST_YEAR = 1990

export const INDEX_PRESETS: Array<{ code: string; name: string }> = [
  { code: '000001.SH', name: '上证指数' },
  { code: '399001.SZ', name: '深证成指' },
  { code: '399006.SZ', name: '创业板指' },
  { code: '000300.SH', name: '沪深300' },
]

export const QUERY_PRESETS: Array<{ code: string; name: string; kind: SecurityKind }> = [
  { code: '000001.SH', name: '上证指数', kind: 'index' },
  { code: '399001.SZ', name: '深证成指', kind: 'index' },
  { code: '399006.SZ', name: '创业板指', kind: 'index' },
  { code: '000300.SH', name: '沪深300', kind: 'index' },
  { code: '000016.SH', name: '上证50', kind: 'index' },
  { code: '000905.SH', name: '中证500', kind: 'index' },
  { code: '600519.SH', name: '贵州茅台', kind: 'stock' },
  { code: '000001.SZ', name: '平安银行', kind: 'stock' },
]

export type SecurityKind = 'index' | 'stock'

const KNOWN_INDEX_CODES = new Set([
  '000001.SH', '000002.SH', '000003.SH', '000008.SH', '000009.SH', '000010.SH', '000015.SH',
  '000016.SH', '000300.SH', '000688.SH', '000852.SH', '000903.SH', '000905.SH', '000906.SH',
  '399001.SZ', '399005.SZ', '399006.SZ', '399016.SZ', '399300.SZ', '399905.SZ',
])

export const DEFAULT_TUSHARE_CONFIG: TushareConfig = {
  apiUrl: DEFAULT_TUSHARE_API_URL,
  token: '',
  useProxy: false,
  defaultIndex: '000001.SH',
}

export function normalizeTsCode(raw: string): string {
  const code = raw.trim().toUpperCase()
  if (/^\d{6}$/.test(code)) {
    // Bare 6-digit code: infer exchange. 6xxxxx / 5xxxxx -> SH, 0/3 -> SZ, 4/8/9 -> BJ.
    if (/^[569]/.test(code)) return `${code}.SH`
    if (/^[0123]/.test(code)) return `${code}.SZ`
    return `${code}.BJ`
  }
  return code
}

export function detectSecurityKind(tsCode: string): SecurityKind {
  const code = normalizeTsCode(tsCode)
  if (KNOWN_INDEX_CODES.has(code)) return 'index'
  if (/^399\d{3}\.SZ$/.test(code)) return 'index'
  return 'stock'
}

export function indexName(tsCode: string): string {
  const found = [...INDEX_PRESETS, ...QUERY_PRESETS].find((item) => item.code === tsCode)
  return found ? found.name : tsCode
}

export function isConfigured(config: TushareConfig): boolean {
  return config.token.trim().length > 0
}

export function getActiveSource(config: TushareConfig, serverStatus: TushareServerStatus): TushareSource {
  if (config.token.trim()) return 'local'
  if (serverStatus.serverConfigured) return 'server'
  return 'none'
}

/** Effective configured state: local token override, or unlocked Vercel server env. */
export function isEffectivelyConfigured(config: TushareConfig, serverStatus: TushareServerStatus): boolean {
  return Boolean(config.token.trim()) || serverStatus.serverConfigured
}

export function parseTushareServerStatus(payload: unknown): TushareServerStatus {
  if (!payload || typeof payload !== 'object') {
    return { checked: true, serverConfigured: false }
  }
  const body = payload as Record<string, unknown>
  return {
    checked: true,
    serverConfigured: body.serverConfigured === true,
    serverTokenConfigured: body.serverTokenConfigured === true,
    accessKeyConfigured: body.accessKeyConfigured === true,
    accessKeyRequired: body.accessKeyRequired === true,
    unlocked: body.unlocked === true,
    defaultApiUrl: typeof body.defaultApiUrl === 'string' && body.defaultApiUrl.trim() ? body.defaultApiUrl.trim() : undefined,
    defaultIndex: typeof body.defaultIndex === 'string' && body.defaultIndex.trim() ? body.defaultIndex.trim() : undefined,
  }
}

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>

export async function fetchTushareServerStatus(fetchImpl?: FetchLike): Promise<TushareServerStatus> {
  const fallback: TushareServerStatus = { checked: true, serverConfigured: false }
  try {
    const fetchFn = fetchImpl ?? ((input: string, init?: RequestInit) => fetch(input, init))
    const response = await fetchFn(TUSHARE_PROXY_PATH, { method: 'GET', cache: 'no-store', credentials: 'same-origin' })
    if (!response.ok) return fallback
    const text = await response.text()
    let payload: unknown
    try {
      payload = JSON.parse(text)
    } catch {
      return fallback
    }
    return parseTushareServerStatus(payload)
  } catch {
    return fallback
  }
}

async function postAccessAction(action: 'unlock' | 'lock', accessKey?: string, fetchImpl?: FetchLike): Promise<{ ok: boolean; error?: string }> {
  const fetchFn = fetchImpl ?? ((input: string, init?: RequestInit) => fetch(input, init))
  try {
    const response = await fetchFn(TUSHARE_PROXY_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(action === 'unlock' ? { action, accessKey: accessKey ?? '' } : { action }),
    })
    const text = await response.text()
    let payload: { error?: string; unlocked?: boolean } = {}
    try {
      payload = JSON.parse(text) as { error?: string; unlocked?: boolean }
    } catch {
      return { ok: false, error: '访问密钥接口返回非 JSON 内容' }
    }
    if (!response.ok) return { ok: false, error: payload.error || `HTTP ${response.status}` }
    return { ok: true }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) }
  }
}

export async function unlockTushareServerAccess(accessKey: string, fetchImpl?: FetchLike): Promise<{ ok: boolean; error?: string }> {
  const clean = accessKey.trim()
  if (!clean) return { ok: false, error: '请填写访问密钥' }
  return postAccessAction('unlock', clean, fetchImpl)
}

export async function lockTushareServerAccess(fetchImpl?: FetchLike): Promise<{ ok: boolean; error?: string }> {
  return postAccessAction('lock', undefined, fetchImpl)
}

export function sanitizeConfig(input: Partial<TushareConfig> | null | undefined): TushareConfig {
  const apiUrl = typeof input?.apiUrl === 'string' && input.apiUrl.trim() ? input.apiUrl.trim() : DEFAULT_TUSHARE_API_URL
  const defaultIndex = typeof input?.defaultIndex === 'string' && input.defaultIndex.trim()
    ? normalizeTsCode(input.defaultIndex)
    : DEFAULT_TUSHARE_CONFIG.defaultIndex
  return {
    apiUrl,
    token: typeof input?.token === 'string' ? input.token.trim() : '',
    useProxy: input?.useProxy === true,
    defaultIndex,
  }
}

export function loadTushareConfig(): TushareConfig {
  try {
    const raw = localStorage.getItem(TUSHARE_CONFIG_KEY)
    if (!raw) return { ...DEFAULT_TUSHARE_CONFIG }
    return sanitizeConfig(JSON.parse(raw) as Partial<TushareConfig>)
  } catch {
    return { ...DEFAULT_TUSHARE_CONFIG }
  }
}

export function saveTushareConfig(config: TushareConfig): void {
  try {
    localStorage.setItem(TUSHARE_CONFIG_KEY, JSON.stringify(sanitizeConfig(config)))
  } catch {
    /* storage unavailable */
  }
}

export function clearTushareConfig(): void {
  try {
    localStorage.removeItem(TUSHARE_CONFIG_KEY)
  } catch {
    /* ignore */
  }
  clearTushareCache()
}

// ---------------------------------------------------------------------------
// Errors & transport
// ---------------------------------------------------------------------------

export type TushareErrorKind = 'config' | 'auth' | 'permission' | 'rate' | 'network' | 'cors' | 'proxy' | 'api' | 'empty'

export class TushareError extends Error {
  kind: TushareErrorKind
  code?: number
  constructor(kind: TushareErrorKind, message: string, code?: number) {
    super(message)
    this.name = 'TushareError'
    this.kind = kind
    this.code = code
  }
}

export function classifyTushareMessage(code: number, msg: string): TushareErrorKind {
  const text = msg || ''
  if (/token|TOKEN|认证|无效的?用户/.test(text) || code === 40101) return 'auth'
  if (/权限|积分|permission/i.test(text)) return 'permission'
  if (/每分钟|频率|次数|限制|rate|limit/i.test(text)) return 'rate'
  return 'api'
}

export interface TushareResponse {
  code: number
  msg: string | null
  data?: { fields?: string[]; items?: unknown[][] } | null
}

/** Parse a Tushare JSON response into row objects keyed by field name. */
export function parseTushareResponse(payload: unknown): Array<Record<string, unknown>> {
  if (!payload || typeof payload !== 'object') {
    throw new TushareError('api', 'Tushare 返回内容不是有效 JSON 对象')
  }
  const body = payload as Partial<TushareResponse> & { error?: string }
  if (typeof body.code !== 'number') {
    throw new TushareError('api', body.error ? String(body.error) : 'Tushare 返回缺少 code 字段')
  }
  if (body.code !== 0) {
    const msg = body.msg ? String(body.msg) : `错误码 ${body.code}`
    const kind = classifyTushareMessage(body.code, msg)
    const hint =
      kind === 'auth' ? '（Token 无效，请检查后重新保存）'
        : kind === 'permission' ? '（积分或接口权限不足）'
          : kind === 'rate' ? '（触发频率限制，请稍后再试）'
            : ''
    throw new TushareError(kind, `Tushare 返回错误 ${body.code}：${msg}${hint}`, body.code)
  }
  const fields = body.data?.fields ?? []
  const items = body.data?.items ?? []
  return items.map((row) => {
    const obj: Record<string, unknown> = {}
    fields.forEach((field, index) => {
      obj[field] = row[index]
    })
    return obj
  })
}

export interface TushareRequest {
  api_name: string
  params?: Record<string, unknown>
  fields?: string
}

export interface CallOptions {
  fetchImpl?: FetchLike
  /** Skip the automatic same-origin proxy retry after a direct network/CORS failure. */
  noProxyFallback?: boolean
  signal?: AbortSignal
  /** POST /api/tushare with an empty token so the server injects Vercel env vars. */
  useServerEnv?: boolean
}

async function postJson(url: string, body: unknown, options: CallOptions): Promise<unknown> {
  const fetchImpl = options.fetchImpl ?? ((input, init) => fetch(input, init))
  let response: Response
  try {
    response = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(body),
      signal: options.signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new TushareError('network', `网络请求失败：${error instanceof Error ? error.message : String(error)}`)
  }
  const text = await response.text()
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    throw new TushareError(
      response.status === 404 ? 'proxy' : 'api',
      `接口返回非 JSON 内容（HTTP ${response.status}）${response.status === 404 ? '，同源代理 /api/tushare 不可用' : ''}`,
    )
  }
  if (!response.ok && !(json && typeof json === 'object' && 'code' in (json as object))) {
    const err = json as { error?: string }
    throw new TushareError(response.status === 404 ? 'proxy' : 'network', `HTTP ${response.status}${err?.error ? '：' + err.error : ''}`)
  }
  return json
}

export async function callTushare(
  config: TushareConfig,
  request: TushareRequest,
  options: CallOptions = {},
): Promise<Array<Record<string, unknown>>> {
  const useServerEnv = options.useServerEnv === true
  if (!useServerEnv && !isConfigured(config)) {
    throw new TushareError('config', '尚未配置 Tushare Token')
  }
  const payload = {
    api_name: request.api_name,
    token: useServerEnv ? '' : config.token.trim(),
    params: request.params ?? {},
    fields: request.fields ?? '',
  }
  if (useServerEnv) {
    const json = await postJson(TUSHARE_PROXY_PATH, { ...payload, useServerEnv: true }, options)
    return parseTushareResponse(json)
  }
  if (config.useProxy) {
    const json = await postJson(TUSHARE_PROXY_PATH, { ...payload, targetUrl: config.apiUrl }, options)
    return parseTushareResponse(json)
  }
  try {
    const json = await postJson(config.apiUrl, payload, options)
    return parseTushareResponse(json)
  } catch (error) {
    if (error instanceof TushareError && error.kind === 'network' && !options.noProxyFallback) {
      // Direct browser call blocked (often CORS). Try the same-origin Vercel proxy once.
      try {
        const json = await postJson(TUSHARE_PROXY_PATH, { ...payload, targetUrl: config.apiUrl }, options)
        return parseTushareResponse(json)
      } catch (proxyError) {
        if (proxyError instanceof TushareError && proxyError.kind !== 'network' && proxyError.kind !== 'proxy') {
          throw proxyError
        }
        throw new TushareError(
          'cors',
          '直连 Tushare 失败（可能是浏览器跨域 CORS 或网络问题），同源代理 /api/tushare 也不可用。请在设置中开启「同源代理」，或填写允许跨域的自定义代理地址。',
        )
      }
    }
    throw error
  }
}

// ---------------------------------------------------------------------------
// Bars
// ---------------------------------------------------------------------------

export interface DailyBar {
  ts_code: string
  trade_date: string
  open: number
  high: number
  low: number
  close: number
  pre_close: number
  change: number
  pct_chg: number
  vol: number
  amount: number
}

const BAR_FIELDS = 'ts_code,trade_date,open,high,low,close,pre_close,change,pct_chg,vol,amount'

function num(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? n : NaN
}

export function rowsToBars(rows: Array<Record<string, unknown>>): DailyBar[] {
  return rows
    .map((row) => ({
      ts_code: String(row.ts_code ?? ''),
      trade_date: String(row.trade_date ?? ''),
      open: num(row.open),
      high: num(row.high),
      low: num(row.low),
      close: num(row.close),
      pre_close: num(row.pre_close),
      change: num(row.change),
      pct_chg: num(row.pct_chg),
      vol: num(row.vol),
      amount: num(row.amount),
    }))
    .filter((bar) => /^\d{8}$/.test(bar.trade_date) && Number.isFinite(bar.close))
    .sort((a, b) => a.trade_date.localeCompare(b.trade_date))
}

// ---------------------------------------------------------------------------
// Cache (memory + sessionStorage)
// ---------------------------------------------------------------------------

const CACHE_PREFIX = 'calendar_web_tushare_cache_v1:'
const memoryCache = new Map<string, DailyBar[]>()

function tokenFingerprint(token: string): string {
  let hash = 5381
  for (let i = 0; i < token.length; i += 1) hash = ((hash << 5) + hash + token.charCodeAt(i)) >>> 0
  return hash.toString(36)
}

export function cacheKey(config: TushareConfig, apiName: string, tsCode: string, start: string, end: string, useServerEnv = false): string {
  const fingerprint = useServerEnv ? 'server-env' : tokenFingerprint(config.token)
  return `${CACHE_PREFIX}${apiName}:${tsCode}:${start}-${end}:${fingerprint}`
}

function session(): Storage | null {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage
  } catch {
    return null
  }
}

export function readCache(key: string): DailyBar[] | null {
  const hit = memoryCache.get(key)
  if (hit) return hit
  const store = session()
  if (!store) return null
  try {
    const raw = store.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as DailyBar[]
    if (!Array.isArray(parsed)) return null
    memoryCache.set(key, parsed)
    return parsed
  } catch {
    return null
  }
}

export function writeCache(key: string, bars: DailyBar[]): void {
  memoryCache.set(key, bars)
  const store = session()
  if (!store) return
  try {
    store.setItem(key, JSON.stringify(bars))
  } catch {
    /* quota exceeded: memory cache still works */
  }
}

export function clearTushareCache(): void {
  memoryCache.clear()
  const store = session()
  if (!store) return
  try {
    const keys: string[] = []
    for (let i = 0; i < store.length; i += 1) {
      const key = store.key(i)
      if (key && key.startsWith(CACHE_PREFIX)) keys.push(key)
    }
    keys.forEach((key) => store.removeItem(key))
  } catch {
    /* ignore */
  }
}

export async function fetchDailyBars(
  config: TushareConfig,
  apiName: 'index_daily' | 'daily',
  tsCode: string,
  startDate: string,
  endDate: string,
  options: CallOptions & { force?: boolean } = {},
): Promise<DailyBar[]> {
  const key = cacheKey(config, apiName, tsCode, startDate, endDate, options.useServerEnv === true)
  if (!options.force) {
    const cached = readCache(key)
    if (cached) return cached
  }
  const rows = await callTushare(
    config,
    { api_name: apiName, params: { ts_code: tsCode, start_date: startDate, end_date: endDate }, fields: BAR_FIELDS },
    options,
  )
  const bars = rowsToBars(rows)
  writeCache(key, bars)
  return bars
}

// ---------------------------------------------------------------------------
// Statistics
// ---------------------------------------------------------------------------

export interface MonthlyStat {
  month: number
  open: number | null
  close: number | null
  high: number | null
  low: number | null
  pctChange: number | null
  tradingDays: number
}

export interface RangeStats {
  startDate: string
  endDate: string
  open: number
  close: number
  baseClose: number
  high: number
  highDate: string
  low: number
  lowDate: string
  pctChange: number
  maxDrawdownPct: number
  tradingDays: number
  amountTotal: number
}

export interface YearMarketStats extends RangeStats {
  year: number
  yearOpen: number
  yearClose: number
  yearHigh: number
  yearHighDate: string
  yearLow: number
  yearLowDate: string
  ytdPct: number
  monthlyStats: MonthlyStat[]
}

function round(value: number, digits = 2): number {
  const f = 10 ** digits
  return Math.round(value * f) / f
}

export function maxDrawdownPct(bars: DailyBar[]): number {
  let peak = -Infinity
  let worst = 0
  for (const bar of bars) {
    if (bar.close > peak) peak = bar.close
    if (peak > 0) {
      const dd = ((bar.close - peak) / peak) * 100
      if (dd < worst) worst = dd
    }
  }
  return round(worst)
}

export function computeRangeStats(bars: DailyBar[]): RangeStats | null {
  if (!bars.length) return null
  const sorted = [...bars].sort((a, b) => a.trade_date.localeCompare(b.trade_date))
  const first = sorted[0]
  const last = sorted[sorted.length - 1]
  let highBar = first
  let lowBar = first
  let amountTotal = 0
  for (const bar of sorted) {
    if (bar.high > highBar.high) highBar = bar
    if (bar.low < lowBar.low) lowBar = bar
    if (Number.isFinite(bar.amount)) amountTotal += bar.amount
  }
  const base = Number.isFinite(first.pre_close) && first.pre_close > 0 ? first.pre_close : first.open
  return {
    startDate: first.trade_date,
    endDate: last.trade_date,
    open: first.open,
    close: last.close,
    baseClose: base,
    high: highBar.high,
    highDate: highBar.trade_date,
    low: lowBar.low,
    lowDate: lowBar.trade_date,
    pctChange: base > 0 ? round(((last.close - base) / base) * 100) : 0,
    maxDrawdownPct: maxDrawdownPct(sorted),
    tradingDays: sorted.length,
    amountTotal: round(amountTotal, 3),
  }
}

export function computeMonthlyStats(bars: DailyBar[]): MonthlyStat[] {
  const sorted = [...bars].sort((a, b) => a.trade_date.localeCompare(b.trade_date))
  const result: MonthlyStat[] = []
  let prevClose: number | null = null
  if (sorted.length) {
    const first = sorted[0]
    prevClose = Number.isFinite(first.pre_close) && first.pre_close > 0 ? first.pre_close : null
  }
  for (let month = 1; month <= 12; month += 1) {
    const mm = String(month).padStart(2, '0')
    const rows = sorted.filter((bar) => bar.trade_date.slice(4, 6) === mm)
    if (!rows.length) {
      result.push({ month, open: null, close: null, high: null, low: null, pctChange: null, tradingDays: 0 })
      continue
    }
    const open = rows[0].open
    const close = rows[rows.length - 1].close
    const base = prevClose ?? (Number.isFinite(rows[0].pre_close) && rows[0].pre_close > 0 ? rows[0].pre_close : open)
    result.push({
      month,
      open,
      close,
      high: Math.max(...rows.map((bar) => bar.high)),
      low: Math.min(...rows.map((bar) => bar.low)),
      pctChange: base > 0 ? round(((close - base) / base) * 100) : null,
      tradingDays: rows.length,
    })
    prevClose = close
  }
  return result
}

export function computeYearStats(year: number, bars: DailyBar[]): YearMarketStats | null {
  const inYear = bars.filter((bar) => bar.trade_date.startsWith(String(year)))
  const stats = computeRangeStats(inYear)
  if (!stats) return null
  return {
    ...stats,
    year,
    yearOpen: stats.open,
    yearClose: stats.close,
    yearHigh: stats.high,
    yearHighDate: stats.highDate,
    yearLow: stats.low,
    yearLowDate: stats.lowDate,
    ytdPct: stats.pctChange,
    monthlyStats: computeMonthlyStats(inYear),
  }
}

export interface YearMarketData {
  tsCode: string
  year: number
  /** Bars inside the calendar year. */
  dailyRows: DailyBar[]
  /** Bars including padding from previous December and next January (for solar-term windows). */
  contextRows: DailyBar[]
  stats: YearMarketStats
  fetchedAt: string
}

export function yearDataAvailable(year: number, now = new Date()): { ok: boolean; reason: string } {
  if (year < TUSHARE_FIRST_YEAR) {
    return { ok: false, reason: `${year} 年早于 Tushare A 股指数数据起点（约 1990 年 12 月），保留静态历史参考内容。` }
  }
  if (year > now.getFullYear()) {
    return { ok: false, reason: `${year} 年为未来年份，暂无实盘行情。` }
  }
  return { ok: true, reason: '' }
}

export async function fetchYearIndexDaily(
  config: TushareConfig,
  tsCode: string,
  year: number,
  options: CallOptions & { force?: boolean } = {},
): Promise<YearMarketData> {
  const code = normalizeTsCode(tsCode)
  const apiName = detectSecurityKind(code) === 'index' ? 'index_daily' : 'daily'
  const contextRows = await fetchDailyBars(config, apiName, code, `${year - 1}1201`, `${year + 1}0131`, options)
  const dailyRows = contextRows.filter((bar) => bar.trade_date.startsWith(String(year)))
  const stats = computeYearStats(year, dailyRows)
  if (!stats) {
    throw new TushareError('empty', `Tushare 未返回 ${code} 在 ${year} 年的日线数据（可能尚未上市、无权限或当年无交易）。`)
  }
  return { tsCode: code, year, dailyRows, contextRows, stats, fetchedAt: new Date().toISOString() }
}

export interface SecurityQueryResult {
  tsCode: string
  kind: SecurityKind
  apiName: 'index_daily' | 'daily'
  bars: DailyBar[]
  stats: RangeStats | null
  monthlyStats: MonthlyStat[]
}

export async function fetchSecurityQuery(
  config: TushareConfig,
  tsCode: string,
  startDate: string,
  endDate: string,
  kind?: SecurityKind | 'auto',
  options: CallOptions & { force?: boolean } = {},
): Promise<SecurityQueryResult> {
  const code = normalizeTsCode(tsCode)
  if (!/^\d{6}\.(SH|SZ|BJ)$/.test(code)) {
    throw new TushareError('config', `代码格式不正确：${tsCode}（示例：000001.SH、600519.SH）`)
  }
  const resolved: SecurityKind = !kind || kind === 'auto' ? detectSecurityKind(code) : kind
  const apiName = resolved === 'index' ? 'index_daily' : 'daily'
  const bars = await fetchDailyBars(config, apiName, code, startDate, endDate, options)
  const singleYear = startDate.slice(0, 4) === endDate.slice(0, 4)
  return {
    tsCode: code,
    kind: resolved,
    apiName,
    bars,
    stats: computeRangeStats(bars),
    monthlyStats: singleYear ? computeMonthlyStats(bars) : [],
  }
}

export interface ConnectionTestResult {
  ok: boolean
  message: string
  latencyMs: number
  sampleDate?: string
}

function ymd(date: Date): string {
  return `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`
}

export async function testTushareConnection(config: TushareConfig, options: CallOptions = {}): Promise<ConnectionTestResult> {
  const started = Date.now()
  if (!options.useServerEnv && !isConfigured(config)) return { ok: false, message: '请先填写 Token', latencyMs: 0 }
  const end = new Date()
  const start = new Date(end.getTime() - 15 * 86400000)
  try {
    const rows = await callTushare(
      config,
      { api_name: 'trade_cal', params: { exchange: 'SSE', start_date: ymd(start), end_date: ymd(end), is_open: '1' }, fields: 'cal_date,is_open' },
      options,
    )
    const dates = rows.map((row) => String(row.cal_date ?? '')).filter(Boolean).sort()
    const latencyMs = Date.now() - started
    if (dates.length) {
      return { ok: true, message: `连接成功，最近交易日 ${formatTradeDate(dates[dates.length - 1])}`, latencyMs, sampleDate: dates[dates.length - 1] }
    }
  } catch (error) {
    if (error instanceof TushareError && (error.kind === 'auth' || error.kind === 'network' || error.kind === 'cors' || error.kind === 'config')) {
      return { ok: false, message: error.message, latencyMs: Date.now() - started }
    }
    // trade_cal may be unavailable for this token; fall through to index_daily.
  }
  try {
    const rows = await callTushare(
      config,
      { api_name: 'index_daily', params: { ts_code: '000001.SH', start_date: ymd(start), end_date: ymd(end) }, fields: 'ts_code,trade_date,close' },
      options,
    )
    const dates = rows.map((row) => String(row.trade_date ?? '')).filter(Boolean).sort()
    const latencyMs = Date.now() - started
    const last = dates[dates.length - 1]
    return {
      ok: true,
      message: last ? `连接成功，上证指数最新交易日 ${formatTradeDate(last)}` : '连接成功，但最近 15 天没有返回行情',
      latencyMs,
      sampleDate: last,
    }
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : String(error), latencyMs: Date.now() - started }
  }
}

// ---------------------------------------------------------------------------
// Solar-term market impact
// ---------------------------------------------------------------------------

export interface SolarTermMarketImpact {
  name: string
  iso: string
  t0Date: string | null
  t0Close: number | null
  before5Pct: number | null
  after5Pct: number | null
  turning: '阶段高点' | '阶段低点' | null
}

export interface SolarTermInput {
  name: string
  iso: string
}

function pct(from: number, to: number): number | null {
  if (!Number.isFinite(from) || !Number.isFinite(to) || from <= 0) return null
  return round(((to - from) / from) * 100)
}

/**
 * For each solar term, T0 = the trading day on the term date, otherwise the next trading day
 * (or the previous one if none follows). Returns compare T-5 → T0 and T0 → T+5 closes
 * (5 trading days). Turning flag: T0's high/low is the extreme of the ±5 trading-day window.
 */
export function computeSolarTermMarketImpact(dailyRows: DailyBar[], solarTerms: SolarTermInput[]): SolarTermMarketImpact[] {
  const bars = [...dailyRows].sort((a, b) => a.trade_date.localeCompare(b.trade_date))
  return solarTerms.map((term) => {
    const empty: SolarTermMarketImpact = {
      name: term.name,
      iso: term.iso,
      t0Date: null,
      t0Close: null,
      before5Pct: null,
      after5Pct: null,
      turning: null,
    }
    if (!term.iso || !bars.length) return empty
    const target = term.iso.replace(/-/g, '')
    let idx = bars.findIndex((bar) => bar.trade_date >= target)
    if (idx === -1) {
      // Term after the last bar: only accept if within 10 calendar days.
      const lastIdx = bars.length - 1
      idx = daysBetween(bars[lastIdx].trade_date, target) <= 10 ? lastIdx : -1
    } else if (bars[idx].trade_date !== target && daysBetween(target, bars[idx].trade_date) > 10) {
      idx = -1
    }
    if (idx < 0) return empty
    const t0 = bars[idx]
    const before = idx - 5 >= 0 ? bars[idx - 5] : null
    const after = idx + 5 < bars.length ? bars[idx + 5] : null
    let turning: SolarTermMarketImpact['turning'] = null
    if (before && after) {
      const window = bars.slice(idx - 5, idx + 6)
      const maxHigh = Math.max(...window.map((bar) => bar.high))
      const minLow = Math.min(...window.map((bar) => bar.low))
      if (t0.high >= maxHigh) turning = '阶段高点'
      else if (t0.low <= minLow) turning = '阶段低点'
    }
    return {
      name: term.name,
      iso: term.iso,
      t0Date: t0.trade_date,
      t0Close: t0.close,
      before5Pct: before ? pct(before.close, t0.close) : null,
      after5Pct: after ? pct(t0.close, after.close) : null,
      turning,
    }
  })
}

function daysBetween(a: string, b: string): number {
  const toMs = (s: string) => Date.UTC(Number(s.slice(0, 4)), Number(s.slice(4, 6)) - 1, Number(s.slice(6, 8)))
  return Math.round(Math.abs(toMs(b) - toMs(a)) / 86400000)
}

// ---------------------------------------------------------------------------
// Formatting helpers
// ---------------------------------------------------------------------------

export function formatTradeDate(value: string): string {
  if (!/^\d{8}$/.test(value)) return value || '—'
  return `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}`
}

export function formatPct(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—'
  return `${value > 0 ? '+' : ''}${value.toFixed(2)}%`
}

export function formatPoint(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—'
  return value.toFixed(2)
}

/** Concise factual summary used by the “一键填入” button. */
export function buildYearSummaryText(data: YearMarketData): string {
  const s = data.stats
  const partial = !s.endDate.endsWith('1231') && s.endDate.slice(4, 6) !== '12' ? '（年内截至最新交易日）' : ''
  const months = s.monthlyStats
    .filter((m) => m.pctChange !== null)
    .map((m) => `${m.month}月 ${formatPct(m.pctChange)}`)
    .join('，')
  return [
    `【Tushare 实盘摘要 · ${indexName(data.tsCode)} ${data.tsCode} · ${data.year} 年】`,
    `年初开盘 ${formatPoint(s.yearOpen)}，期末收盘 ${formatPoint(s.yearClose)}（${formatTradeDate(s.endDate)}）${partial}，区间涨跌幅 ${formatPct(s.ytdPct)}。`,
    `年内最高 ${formatPoint(s.yearHigh)}（${formatTradeDate(s.yearHighDate)}），年内最低 ${formatPoint(s.yearLow)}（${formatTradeDate(s.yearLowDate)}），最大回撤 ${formatPct(s.maxDrawdownPct)}，交易日 ${s.tradingDays} 天。`,
    months ? `月度涨跌：${months}。` : '',
  ].filter(Boolean).join('\n')
}

export function pctClass(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value) || value === 0) return ''
  return value > 0 ? 'ts-up' : 'ts-down'
}
