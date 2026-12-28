/**
 * Vercel Serverless Function: same-origin proxy for Tushare Pro.
 *
 * GET  /api/tushare  → public server-config status (never includes TUSHARE_TOKEN)
 * POST /api/tushare  → { api_name, token?, params, fields, targetUrl?, useServerEnv? }
 *   forwarded to Tushare. A non-empty request token is a local browser override;
 *   an empty/omitted token (or useServerEnv: true) falls back to Vercel env vars.
 */

interface ProxyBody {
  api_name?: unknown
  token?: unknown
  params?: unknown
  fields?: unknown
  targetUrl?: unknown
  useServerEnv?: unknown
}

const DEFAULT_TARGET = 'https://api.tushare.pro'
const DEFAULT_INDEX = '000001.SH'
const MISSING_TOKEN_ERROR = '未配置 Tushare Token（请在设置中填写或在 Vercel 环境变量中配置 TUSHARE_TOKEN）'

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  })
}

function envValue(name: 'TUSHARE_TOKEN' | 'TUSHARE_API_URL' | 'TUSHARE_DEFAULT_INDEX'): string {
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

function handleGet(): Response {
  return json({
    serverConfigured: Boolean(serverToken()),
    defaultApiUrl: defaultApiUrl(),
    defaultIndex: defaultIndex(),
  })
}

async function handlePost(request: Request): Promise<Response> {
  let body: ProxyBody
  try {
    body = (await request.json()) as ProxyBody
  } catch {
    return json({ error: '请求体不是有效 JSON' }, 400)
  }
  if (typeof body.api_name !== 'string' || !/^[a-zA-Z0-9_]{1,64}$/.test(body.api_name)) {
    return json({ error: '缺少或非法的 api_name' }, 400)
  }

  const useServerEnv = shouldUseServerEnv(body)
  const token = useServerEnv ? serverToken() : requestToken(body.token)
  if (!token) return json({ error: MISSING_TOKEN_ERROR }, 400)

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
    const detail = error instanceof Error ? error.message : String(error)
    const safeDetail = token && detail.includes(token) ? '上游请求失败' : detail
    return json({ error: aborted ? 'Tushare 上游请求超时' : `无法连接 Tushare 上游：${safeDetail}` }, 502)
  } finally {
    clearTimeout(timer)
  }
}

async function handle(request: Request): Promise<Response> {
  if (request.method === 'GET') return handleGet()
  if (request.method === 'POST') return handlePost(request)
  return json({ error: '仅支持 GET 与 POST' }, 405)
}

export default { fetch: handle }
