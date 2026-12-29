interface GoogleTokenResponse {
  access_token?: string
  expires_in?: number
  error?: string
  error_description?: string
  scope?: string
  token_type?: string
}

interface GoogleTokenClientConfig {
  client_id: string
  scope: string
  callback: (response: GoogleTokenResponse) => void
  error_callback?: (error: { type?: string; message?: string }) => void
  include_granted_scopes?: boolean
  prompt?: string
}

interface GoogleTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void
}

interface GoogleAccountsOauth2 {
  initTokenClient: (config: GoogleTokenClientConfig) => GoogleTokenClient
  revoke: (accessToken: string, done?: () => void) => void
  hasGrantedAllScopes?: (response: GoogleTokenResponse, ...scopes: string[]) => boolean
}

interface GoogleAccounts {
  oauth2: GoogleAccountsOauth2
}

interface Window {
  google?: {
    accounts: GoogleAccounts
  }
}
