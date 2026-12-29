import { createContext, useContext } from 'react'
import type { TushareConfig, TushareServerStatus, TushareSource, YearMarketData } from '../services/tushare'

export type ModalSection = 'settings' | 'query'

export interface TushareContextValue {
  config: TushareConfig
  setConfig: (next: TushareConfig) => void
  clearConfig: () => void
  isConfigured: boolean
  serverStatus: TushareServerStatus
  activeSource: TushareSource
  unlockServerAccess: (accessKey: string) => Promise<{ ok: boolean; error?: string }>
  lockServerAccess: () => Promise<{ ok: boolean; error?: string }>
  settingsOpen: boolean
  modalSection: ModalSection
  setModalSection: (section: ModalSection) => void
  openSettings: (section?: ModalSection) => void
  closeSettings: () => void
  selectedYear: number
  yearMarketData: YearMarketData | null
  loading: boolean
  error: string | null
  unavailableReason: string | null
  refreshYearData: () => void
}

export const TushareContext = createContext<TushareContextValue | null>(null)

export function useTushare(): TushareContextValue {
  const ctx = useContext(TushareContext)
  if (!ctx) throw new Error('useTushare must be used within TushareProvider')
  return ctx
}
