import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  EMPTY_TUSHARE_SERVER_STATUS,
  clearTushareConfig,
  fetchTushareServerStatus,
  fetchYearIndexDaily,
  getActiveSource,
  isEffectivelyConfigured,
  loadTushareConfig,
  lockTushareServerAccess,
  sanitizeConfig,
  saveTushareConfig,
  unlockTushareServerAccess,
  yearDataAvailable,
  type TushareConfig,
  type TushareServerStatus,
  type YearMarketData,
} from '../services/tushare'
import { TushareContext, type ModalSection, type TushareContextValue } from './tushareStore'

interface FetchResult {
  key: string
  data: YearMarketData | null
  error: string | null
}

export function TushareProvider({ year, children }: { year: number; children: ReactNode }) {
  const [config, setConfigState] = useState<TushareConfig>(() => loadTushareConfig())
  const [serverStatus, setServerStatus] = useState<TushareServerStatus>(EMPTY_TUSHARE_SERVER_STATUS)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [modalSection, setModalSection] = useState<ModalSection>('settings')
  const [refreshTick, setRefreshTick] = useState(0)
  const [result, setResult] = useState<FetchResult>({ key: '', data: null, error: null })
  const forceRef = useRef(false)

  const activeSource = getActiveSource(config, serverStatus)
  const configured = isEffectivelyConfigured(config, serverStatus)
  const availability = yearDataAvailable(year)
  const unavailableReason = configured && !availability.ok ? availability.reason : null
  const useServerEnv = activeSource === 'server'
  const activeKey = configured && availability.ok
    ? `${activeSource}|${config.apiUrl}|${config.useProxy}|${config.token}|${config.defaultIndex}|${year}|${refreshTick}`
    : ''

  const setConfig = useCallback((next: TushareConfig) => {
    const clean = sanitizeConfig(next)
    saveTushareConfig(clean)
    setConfigState(clean)
  }, [])

  const clearConfig = useCallback(() => {
    clearTushareConfig()
    setConfigState(loadTushareConfig())
    setResult({ key: '', data: null, error: null })
  }, [])

  const openSettings = useCallback((section: ModalSection = 'settings') => {
    setModalSection(section)
    setSettingsOpen(true)
  }, [])

  const closeSettings = useCallback(() => setSettingsOpen(false), [])

  const refreshYearData = useCallback(() => {
    forceRef.current = true
    setRefreshTick((tick) => tick + 1)
  }, [])

  const applyServerStatus = useCallback(async () => {
    try {
      return await fetchTushareServerStatus()
    } catch {
      return { checked: true, serverConfigured: false }
    }
  }, [])

  const unlockServerAccess = useCallback(async (accessKey: string) => {
    const result = await unlockTushareServerAccess(accessKey)
    if (result.ok) setServerStatus(await applyServerStatus())
    return result
  }, [applyServerStatus])

  const lockServerAccess = useCallback(async () => {
    const result = await lockTushareServerAccess()
    setServerStatus(await applyServerStatus())
    setResult({ key: '', data: null, error: null })
    return result
  }, [applyServerStatus])

  useEffect(() => {
    let cancelled = false
    fetchTushareServerStatus()
      .then((status) => {
        if (!cancelled) setServerStatus(status)
      })
      .catch(() => {
        if (!cancelled) setServerStatus({ checked: true, serverConfigured: false })
      })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (!activeKey) return
    let cancelled = false
    const force = forceRef.current
    forceRef.current = false
    fetchYearIndexDaily(config, config.defaultIndex, year, { force, useServerEnv })
      .then((data) => {
        if (!cancelled) setResult({ key: activeKey, data, error: null })
      })
      .catch((err: unknown) => {
        if (!cancelled) setResult({ key: activeKey, data: null, error: err instanceof Error ? err.message : String(err) })
      })
    return () => { cancelled = true }
  }, [activeKey, config, useServerEnv, year])

  const matched = Boolean(activeKey) && result.key === activeKey
  const loading = Boolean(activeKey) && !matched
  const yearMarketData = matched ? result.data : null
  const error = matched ? result.error : null

  const value = useMemo<TushareContextValue>(() => ({
    config,
    setConfig,
    clearConfig,
    isConfigured: configured,
    serverStatus,
    activeSource,
    unlockServerAccess,
    lockServerAccess,
    settingsOpen,
    modalSection,
    setModalSection,
    openSettings,
    closeSettings,
    selectedYear: year,
    yearMarketData,
    loading,
    error,
    unavailableReason,
    refreshYearData,
  }), [config, setConfig, clearConfig, configured, serverStatus, activeSource, unlockServerAccess, lockServerAccess, settingsOpen, modalSection, openSettings, closeSettings, year, yearMarketData, loading, error, unavailableReason, refreshYearData])

  return <TushareContext.Provider value={value}>{children}</TushareContext.Provider>
}
