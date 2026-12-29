/**
 * Vercel Serverless Function: same-origin proxy for Tushare Pro.
 *
 * GET  /api/tushare  → public server-config status (never includes secrets)
 * POST /api/tushare  → proxy, or { action: "unlock" | "lock" }
 *
 * A non-empty request token is a personal browser token and does not need
 * TUSHARE_ACCESS_KEY. Using the server-side TUSHARE_TOKEN requires a matching
 * TUSHARE_ACCESS_KEY (header or HttpOnly cookie). If TUSHARE_TOKEN is set but
 * TUSHARE_ACCESS_KEY is missing, server-token usage fails closed.
 */

import { createHmac, timingSafeEqual } from 'node:crypto'

interface ProxyBody {
  action?: unknown
  accessKey?: unknown
  api_name?: unknown
  token?: unknown
  params?: unknown
  fields?: unknown
  targetUrl?: unknown
  useServerEnv?: unknown
}

const DEFAULT_TARGET = 'https://api.tushare.pro'
const DEFAULT_INDEX = '000001.SH'
const ACCESS_COOKIE = 'calendar_web_tushare_access'
const ACCESS_HEADER = 'x-tushare-access-key'
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365
const MISSING_TOKEN_ERROR = '未配置 Tushare Token（请在设置中填写或在 Vercel 环境变量中配置 TUSHARE_TOKEN）'
const MISSING_ACCESS_KEY_ERROR = '服务端已配置 TUSHARE_TOKEN，但尚未配置 TUSHARE_ACCESS_KEY，已拒绝使用服务端 Token。请先在 Vercel 环境变量中设置 TUSHARE_ACCESS_KEY。'
const ACCESS_KEY_REQUIRED_ERROR = '使用服务端 Tushare Token 需要先在设置中填写访问密钥'

function json(body: unknown, status = 200, extraHeaders?: HeadersInit): Response {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  if (extraHeaders) {
    const extra = new Headers(extraHeaders)
    extra.forEach((value, key) => headers.append(key, value))
  }
  return new Response(JSON.stringify(body), { status, headers })
}

function envValue(name: 'TUSHARE_TOKEN' | 'TUSHARE_API_URL' | 'TUSHARE_DEFAULT_INDEX' | 'TUSHARE_ACCESS_KEY'): string {
  const value = process.env[name]
  return typeof value === 'string' ? value.trim() : ''
}

function defaultApiUrl(): string {
  return envValue('TUSHARE_API_URL') || DEFAULT_TARGET
}

function defaultIndex(): string {
  return envValue('TUSHARE_DEFAULT_INDEX') || DEFAULT_INDEX
}

function serverToken(): string {
  return envValue('TUSHARE_TOKEN')
}

function serverAccessKey(): string {
  return envValue('TUSHARE_ACCESS_KEY')
}

function safeEqual(left: string, right: string): boolean {
  const key = 'calendar-web-tushare-access'
  const leftHash = createHmac('sha256', key).update(left).digest()
  const rightHash = createHmac('sha256', key).update(right).digest()
  return timingSafeEqual(leftHash, rightHash)
}

function readCookie(header: string | null, name: string): string {
  if (!header) return ''
  for (const part of header.split(';')) {
    const trimmed = part.trim()
    const eq = trimmed.indexOf('=')
    if (eq <= 0) continue
    if (trimmed.slice(0, eq) !== name) continue
    try {
      return decodeURIComponent(trimmed.slice(eq + 1))
    } catch {
      return trimmed.slice(eq + 1)
    }
  }
  return ''
}

function presentedAccessKey(request: Request): string {
  const header = request.headers.get(ACCESS_HEADER)
  if (typeof header === 'string' && header.trim()) return header.trim()
  return readCookie(request.headers.get('cookie'), ACCESS_COOKIE).trim()
}

function accessKeyMatches(presented: string): boolean {
  const expected = serverAccessKey()
  if (!expected || !presented) return false
  return safeEqual(presented, expected)
}

function requestIsUnlocked(request: Request): boolean {
  return Boolean(serverToken() && serverAccessKey() && accessKeyMatches(presentedAccessKey(request)))
}

function cookieHeader(request: Request, value: string, maxAge: number): string {
  const parts = [
    `${ACCESS_COOKIE}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`,
  ]
  try {
    if (new URL(request.url).protocol === 'https:') parts.push('Secure')
  } catch {
    parts.push('Secure')
  }
  return parts.join('; ')
}

function redactSecrets(text: string): string {
  let safe = text
  for (const secret of [serverToken(), serverAccessKey()]) {
    if (secret && safe.includes(secret)) safe = safe.split(secret).join('[redacted]')
  }
  return safe
}

function isBlockedHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) return true
  if (host === '::1' || host === '0.0.0.0') return true
  const m = host.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/)
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])]
    if (a === 10 || a === 127 || a === 0) return true
    if (a === 192 && b === 168) return true
    if (a === 172 && b >= 16 && b <= 31) return true
    if (a === 169 && b === 254) return true
  }
  if (host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80')) return host.includes(':')
  return false
}

function resolveTarget(raw: unknown): URL | null {
  const value = typeof raw === 'string' && raw.trim() ? raw.trim() : DEFAULT_TARGET
  let url: URL
  try {
    url = new URL(value)
  } catch {
    return null
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
  if (isBlockedHost(url.hostname)) return null
  return url
}

function requestToken(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim() : ''
}

function shouldUseServerEnv(body: ProxyBody): boolean {
  if (body.useServerEnv === true) return true
  return !requestToken(body.token)
}

function handleGet(request: Request): Response {
  const tokenConfigured = Boolean(serverToken())
  const accessKeyConfigured = Boolean(serverAccessKey())
  const unlocked = requestIsUnlocked(request)
  return json({
    serverConfigured: unlocked,
    serverTokenConfigured: tokenConfigured,
    accessKeyConfigured,
    accessKeyRequired: tokenConfigured,
    unlocked,
    defaultApiUrl: defaultApiUrl(),
    defaultIndex: defaultIndex(),
  })
}

function handleUnlock(request: Request, body: ProxyBody): Response {
  if (!serverToken()) return json({ error: MISSING_TOKEN_ERROR }, 400)
  if (!serverAccessKey()) return json({ error: MISSING_ACCESS_KEY_ERROR }, 403)
  const accessKey = typeof body.accessKey === 'string' ? body.accessKey.trim() : ''
  if (!accessKey || !accessKeyMatches(accessKey)) {
    return json({ error: '访问密钥不正确' }, 401)
  }
  return json(
    { unlocked: true },
    200,
    { 'Set-Cookie': cookieHeader(request, accessKey, COOKIE_MAX_AGE) },
  )
}

function handleLock(request: Request): Response {
  return json(
    { unlocked: false },
    200,
    { 'Set-Cookie': cookieHeader(request, '', 0) },
  )
}

async function handlePost(request: Request): Promise<Response> {
  let body: ProxyBody
  try {
    body = (await request.json()) as ProxyBody
  } catch {
    return json({ error: '请求体不是有效 JSON' }, 400)
  }

  if (body.action === 'unlock') return handleUnlock(request, body)
  if (body.action === 'lock') return handleLock(request)

  if (typeof body.api_name !== 'string' || !/^[a-zA-Z0-9_]{1,64}$/.test(body.api_name)) {
    return json({ error: '缺少或非法的 api_name' }, 400)
  }

  const useServerEnv = shouldUseServerEnv(body)
  let token = ''
  if (useServerEnv) {
    if (!serverToken()) return json({ error: MISSING_TOKEN_ERROR }, 400)
    if (!serverAccessKey()) return json({ error: MISSING_ACCESS_KEY_ERROR }, 403)
    if (!requestIsUnlocked(request)) return json({ error: ACCESS_KEY_REQUIRED_ERROR }, 401)
    token = serverToken()
  } else {
    token = requestToken(body.token)
    if (!token) return json({ error: MISSING_TOKEN_ERROR }, 400)
  }

  const targetRaw = useServerEnv
    ? defaultApiUrl()
    : (typeof body.targetUrl === 'string' && body.targetUrl.trim() ? body.targetUrl.trim() : defaultApiUrl())
  const target = resolveTarget(targetRaw)
  if (!target) return json({ error: 'targetUrl 不是允许的 http(s) 地址' }, 400)

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 20000)
  try {
    const upstream = await fetch(target.toString(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_name: body.api_name,
        token,
        params: body.params && typeof body.params === 'object' ? body.params : {},
        fields: typeof body.fields === 'string' ? body.fields : '',
      }),
      signal: controller.signal,
    })
    const text = await upstream.text()
    try {
      JSON.parse(text)
    } catch {
      return json({ error: `Tushare 上游返回非 JSON 内容（HTTP ${upstream.status}）` }, 502)
    }
    return new Response(text, {
      status: 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    })
  } catch (error) {
    const aborted = error instanceof Error && error.name === 'AbortError'
    const detail = redactSecrets(error instanceof Error ? error.message : String(error))
    return json({ error: aborted ? 'Tushare 上游请求超时' : `无法连接 Tushare 上游：${detail}` }, 502)
  } finally {
    clearTimeout(timer)
  }
}

async function handle(request: Request): Promise<Response> {
  if (request.method === 'GET') return handleGet(request)
  if (request.method === 'POST') return handlePost(request)
  return json({ error: '仅支持 GET 与 POST' }, 405)
}

export default { fetch: handle }
