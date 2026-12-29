import { useCallback, useEffect, useRef, useState } from 'react'
import {
  getEnvGoogleClientId,
  getGoogleClientId,
  getStoredGoogleClientId,
  loadDriveSyncState,
  saveDriveSyncState,
  saveGoogleClientIdOverride,
} from '../lib/googleDrive/config'
import { requestDriveAccessToken, revokeDriveAccessToken } from '../lib/googleDrive/gis'
import { syncAnnualRecordsToDrive } from '../lib/googleDrive/sync'
import { RECORDS_CHANGED_EVENT, type RecordsChangedDetail } from '../lib/hzh/records'

export type DriveSyncStatus = '未连接' | '已连接' | '同步中' | '同步失败'

const AUTO_SYNC_DELAY_MS = 1600

export function useDriveSync() {
  const [persisted] = useState(() => loadDriveSyncState())
  const [status, setStatus] = useState<DriveSyncStatus>(persisted.connected ? '已连接' : '未连接')
  const [lastSyncedAt, setLastSyncedAt] = useState(persisted.lastSyncedAt)
  const [fileId, setFileId] = useState(persisted.fileId)
  const [error, setError] = useState('')
  const [clientId, setClientId] = useState(() => getGoogleClientId())
  const [clientIdDraft, setClientIdDraft] = useState(() => getStoredGoogleClientId() || getEnvGoogleClientId())
  const [settingsOpen, setSettingsOpen] = useState(() => !getGoogleClientId())
  const connectedRef = useRef(persisted.connected)
  const syncingRef = useRef(false)
  const queuedRef = useRef(false)
  const timerRef = useRef<number>(0)
  const runSyncRef = useRef<(interactive: boolean) => Promise<void>>(async () => undefined)

  const refreshClientId = useCallback(() => {
    setClientId(getGoogleClientId())
  }, [])

  const runSync = useCallback(async (interactive: boolean, restore = false) => {
    if (syncingRef.current) {
      queuedRef.current = true
      return
    }
    syncingRef.current = true
    setStatus('同步中')
    setError('')
    try {
      const token = await requestDriveAccessToken(interactive)
      const result = await syncAnnualRecordsToDrive(token)
      const next = loadDriveSyncState()
      connectedRef.current = true
      setFileId(result.fileId)
      setLastSyncedAt(next.lastSyncedAt)
      setStatus('已连接')
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : '同步失败'
      if (restore) {
        connectedRef.current = false
        saveDriveSyncState({ ...loadDriveSyncState(), connected: false })
        setError('')
        setStatus('未连接')
      } else {
        setError(message)
        setStatus(connectedRef.current ? '同步失败' : '未连接')
      }
      throw caught
    } finally {
      syncingRef.current = false
      if (queuedRef.current) {
        queuedRef.current = false
        window.setTimeout(() => {
          void runSyncRef.current(false).catch(() => undefined)
        }, AUTO_SYNC_DELAY_MS)
      }
    }
  }, [])

  useEffect(() => {
    runSyncRef.current = runSync
  }, [runSync])

  const connect = useCallback(async () => {
    if (!getGoogleClientId()) {
      setSettingsOpen(true)
      setError('请先填写 Google OAuth Client ID')
      setStatus('未连接')
      return
    }
    try {
      await runSync(true)
    } catch {
      /* status already updated */
    }
  }, [runSync])

  const syncNow = useCallback(async () => {
    if (!connectedRef.current) {
      await connect()
      return
    }
    try {
      await runSync(false)
    } catch {
      try {
        await runSync(true)
      } catch {
        /* status already updated */
      }
    }
  }, [connect, runSync])

  const disconnect = useCallback(async () => {
    window.clearTimeout(timerRef.current)
    connectedRef.current = false
    await revokeDriveAccessToken()
    const current = loadDriveSyncState()
    saveDriveSyncState({ ...current, connected: false })
    setStatus('未连接')
    setError('')
  }, [])

  const saveClientId = useCallback(() => {
    saveGoogleClientIdOverride(clientIdDraft)
    refreshClientId()
    setError('')
  }, [clientIdDraft, refreshClientId])

  useEffect(() => {
    if (!persisted.connected || !getGoogleClientId()) return
    const timer = window.setTimeout(() => {
      void runSync(false, true).catch(() => undefined)
    }, 0)
    return () => window.clearTimeout(timer)
  }, [persisted.connected, runSync])

  useEffect(() => {
    const onRecordsChanged = (event: Event) => {
      const detail = (event as CustomEvent<RecordsChangedDetail>).detail
      if (!connectedRef.current || detail?.source === 'drive') return
      window.clearTimeout(timerRef.current)
      timerRef.current = window.setTimeout(() => {
        void runSync(false).catch(() => undefined)
      }, AUTO_SYNC_DELAY_MS)
    }
    window.addEventListener(RECORDS_CHANGED_EVENT, onRecordsChanged)
    return () => {
      window.removeEventListener(RECORDS_CHANGED_EVENT, onRecordsChanged)
      window.clearTimeout(timerRef.current)
    }
  }, [runSync])

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible' || !connectedRef.current) return
      void runSync(false).catch(() => undefined)
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [runSync])

  return {
    status,
    lastSyncedAt,
    fileId,
    error,
    clientId,
    envClientId: getEnvGoogleClientId(),
    clientIdDraft,
    setClientIdDraft,
    settingsOpen,
    setSettingsOpen,
    saveClientId,
    connect,
    syncNow,
    disconnect,
  }
}
