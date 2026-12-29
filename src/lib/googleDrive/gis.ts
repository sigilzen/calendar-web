import { DRIVE_FILE_SCOPE, getGoogleClientId } from './config'

const GIS_SRC = 'https://accounts.google.com/gsi/client'

let gisLoadPromise: Promise<void> | null = null
let cachedToken: { token: string; expiresAt: number } | null = null

export function loadGis(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve()
  if (gisLoadPromise) return gisLoadPromise

  gisLoadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GIS_SRC}"]`)
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener('error', () => reject(new Error('无法加载 Google 登录组件')), { once: true })
      return
    }
    const script = document.createElement('script')
    script.src = GIS_SRC
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => {
      gisLoadPromise = null
      reject(new Error('无法加载 Google 登录组件'))
    }
    document.head.appendChild(script)
  })

  return gisLoadPromise
}

export function getCachedAccessToken(): string | null {
  if (!cachedToken) return null
  if (cachedToken.expiresAt <= Date.now() + 30_000) {
    cachedToken = null
    return null
  }
  return cachedToken.token
}

export function clearCachedAccessToken(): void {
  cachedToken = null
}

export async function requestDriveAccessToken(interactive: boolean): Promise<string> {
  const cached = getCachedAccessToken()
  if (cached) return cached

  const clientId = getGoogleClientId()
  if (!clientId) {
    throw new Error('尚未配置 Google OAuth Client ID')
  }

  await loadGis()
  const oauth2 = window.google?.accounts.oauth2
  if (!oauth2) {
    throw new Error('Google 登录组件不可用')
  }

  return new Promise((resolve, reject) => {
    let settled = false
    const finish = (error?: Error, token?: string) => {
      if (settled) return
      settled = true
      if (error) reject(error)
      else if (token) resolve(token)
      else reject(new Error('未获得 Google 访问令牌'))
    }

    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: DRIVE_FILE_SCOPE,
      include_granted_scopes: false,
      prompt: interactive ? '' : 'none',
      callback: (response) => {
        if (response.error || !response.access_token) {
          finish(new Error(response.error_description || response.error || 'Google 授权未完成'))
          return
        }
        const expiresIn = Number(response.expires_in) || 3600
        cachedToken = {
          token: response.access_token,
          expiresAt: Date.now() + expiresIn * 1000,
        }
        finish(undefined, response.access_token)
      },
      error_callback: (error) => {
        finish(new Error(error.message || 'Google 授权窗口已关闭或被拦截'))
      },
    })

    client.requestAccessToken({ prompt: interactive ? 'select_account' : 'none' })
  })
}

export async function revokeDriveAccessToken(): Promise<void> {
  const token = cachedToken?.token
  clearCachedAccessToken()
  if (!token) return
  await loadGis().catch(() => undefined)
  const oauth2 = window.google?.accounts.oauth2
  if (!oauth2) return
  await new Promise<void>((resolve) => {
    oauth2.revoke(token, () => resolve())
  })
}
