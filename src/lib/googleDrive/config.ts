export const GOOGLE_CLIENT_ID_OVERRIDE_KEY = 'calendar-web:google-client-id:v1'
export const DRIVE_SYNC_STATE_KEY = 'calendar-web:drive-sync:v1'
export const DRIVE_FILE_SCOPE = 'https://www.googleapis.com/auth/drive.file'

export interface DriveSyncPersistedState {
  connected: boolean
  fileId: string
  lastSyncedAt: string
}

export function getEnvGoogleClientId(): string {
  return String(import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '').trim()
}

export function getStoredGoogleClientId(): string {
  try {
    return (localStorage.getItem(GOOGLE_CLIENT_ID_OVERRIDE_KEY) ?? '').trim()
  } catch {
    return ''
  }
}

export function getGoogleClientId(): string {
  return getStoredGoogleClientId() || getEnvGoogleClientId()
}

export function saveGoogleClientIdOverride(clientId: string): void {
  const next = clientId.trim()
  if (!next) {
    localStorage.removeItem(GOOGLE_CLIENT_ID_OVERRIDE_KEY)
    return
  }
  localStorage.setItem(GOOGLE_CLIENT_ID_OVERRIDE_KEY, next)
}

export function loadDriveSyncState(): DriveSyncPersistedState {
  try {
    const raw = localStorage.getItem(DRIVE_SYNC_STATE_KEY)
    if (!raw) return { connected: false, fileId: '', lastSyncedAt: '' }
    const parsed = JSON.parse(raw) as Partial<DriveSyncPersistedState>
    return {
      connected: parsed.connected === true,
      fileId: typeof parsed.fileId === 'string' ? parsed.fileId : '',
      lastSyncedAt: typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : '',
    }
  } catch {
    return { connected: false, fileId: '', lastSyncedAt: '' }
  }
}

export function saveDriveSyncState(state: DriveSyncPersistedState): void {
  localStorage.setItem(DRIVE_SYNC_STATE_KEY, JSON.stringify(state))
}
