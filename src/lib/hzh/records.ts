export type TrendType = '单边上涨' | '单边下跌' | '先涨后跌' | '先跌后涨' | '震荡' | '结构性行情'
export type ReviewType = '符合' | '部分符合' | '不符合' | '未评估'
export type TurningKind = '高点' | '低点' | '转折'

export interface TurningMonth {
  month: number
  type: TurningKind
  note: string
}

export interface AnnualRecord {
  year: number
  indexName: string
  yearOpen?: number
  yearClose?: number
  yearChangePct?: number
  annualHigh: { date: string; value?: number }
  annualLow: { date: string; value?: number }
  trendType: TrendType
  keyTurningMonths: TurningMonth[]
  strongSectors: string
  actualSummary: string
  forecastReview: ReviewType
  reviewNote: string
  updatedAt: string
}

export interface RecordExport {
  schema: 'hzh-annual-record'
  version: 1
  exportedAt: string
  records: AnnualRecord[]
}

export const RECORD_KEY_PREFIX = 'calendar-web:hzh:annual-record:v1:'
export const RECORD_INDEX_KEY = 'calendar-web:hzh:annual-record:v1:index'
export const RECORDS_CHANGED_EVENT = 'calendar-web:hzh:records-changed'

export type RecordsChangeSource = 'local' | 'import' | 'drive'

export interface RecordsChangedDetail {
  source: RecordsChangeSource
}

export function notifyRecordsChanged(source: RecordsChangeSource): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent<RecordsChangedDetail>(RECORDS_CHANGED_EVENT, { detail: { source } }))
}

export const TREND_TYPES: TrendType[] = ['单边上涨', '单边下跌', '先涨后跌', '先跌后涨', '震荡', '结构性行情']
export const REVIEW_TYPES: ReviewType[] = ['符合', '部分符合', '不符合', '未评估']

export function emptyRecord(year: number): AnnualRecord {
  return {
    year,
    indexName: '上证指数',
    annualHigh: { date: '' },
    annualLow: { date: '' },
    trendType: '震荡',
    keyTurningMonths: [],
    strongSectors: '',
    actualSummary: '',
    forecastReview: '未评估',
    reviewNote: '',
    updatedAt: '',
  }
}

function recordKey(year: number): string {
  return `${RECORD_KEY_PREFIX}${year}`
}

export function loadIndex(): number[] {
  try {
    const raw = localStorage.getItem(RECORD_INDEX_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.map(Number).filter((year) => Number.isInteger(year)).sort((a, b) => a - b)
  } catch {
    return []
  }
}

function saveIndex(years: number[]): void {
  const unique = [...new Set(years)].sort((a, b) => a - b)
  localStorage.setItem(RECORD_INDEX_KEY, JSON.stringify(unique))
}

export function loadRecord(year: number): AnnualRecord {
  try {
    const raw = localStorage.getItem(recordKey(year))
    if (!raw) return emptyRecord(year)
    const parsed = JSON.parse(raw) as Partial<AnnualRecord>
    return { ...emptyRecord(year), ...parsed, year }
  } catch {
    return emptyRecord(year)
  }
}

export function saveRecord(record: AnnualRecord, options?: { notify?: boolean }): AnnualRecord {
  const next = { ...record, updatedAt: new Date().toISOString() }
  if (next.yearOpen != null && next.yearClose != null && next.yearOpen !== 0) {
    next.yearChangePct = Number((((next.yearClose - next.yearOpen) / next.yearOpen) * 100).toFixed(2))
  }
  localStorage.setItem(recordKey(next.year), JSON.stringify(next))
  saveIndex([...loadIndex(), next.year])
  if (options?.notify !== false) notifyRecordsChanged('local')
  return next
}

export function writeRecordPreservingUpdatedAt(record: AnnualRecord): AnnualRecord {
  const next = { ...emptyRecord(record.year), ...record, year: record.year }
  localStorage.setItem(recordKey(next.year), JSON.stringify(next))
  saveIndex([...loadIndex(), next.year])
  return next
}

export function replaceAllRecords(records: AnnualRecord[], source: RecordsChangeSource = 'drive'): void {
  const nextYears = new Set<number>()
  for (const record of records) {
    if (!record || !Number.isInteger(record.year)) continue
    writeRecordPreservingUpdatedAt(record)
    nextYears.add(record.year)
  }
  for (const year of loadIndex()) {
    if (!nextYears.has(year)) localStorage.removeItem(recordKey(year))
  }
  saveIndex([...nextYears])
  notifyRecordsChanged(source)
}

export function loadAllRecords(): AnnualRecord[] {
  return loadIndex().map((year) => loadRecord(year))
}

export function exportRecords(year?: number): RecordExport {
  const records = year ? [loadRecord(year)] : loadAllRecords()
  return {
    schema: 'hzh-annual-record',
    version: 1,
    exportedAt: new Date().toISOString(),
    records,
  }
}

export function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function todayStamp(now = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}${m}${d}`
}

export function parseImport(raw: string): RecordExport {
  const parsed = JSON.parse(raw) as Partial<RecordExport>
  if (parsed.schema !== 'hzh-annual-record' || parsed.version !== 1 || !Array.isArray(parsed.records)) {
    throw new Error('文件不是 hzh-annual-record v1 结构')
  }
  return parsed as RecordExport
}

export type ImportMode = 'overwrite' | 'skip' | 'merge'

export function importRecords(records: AnnualRecord[], mode: ImportMode): { written: number; skipped: number } {
  let written = 0
  let skipped = 0
  for (const incoming of records) {
    if (!incoming || !Number.isInteger(incoming.year)) {
      skipped += 1
      continue
    }
    const existingRaw = localStorage.getItem(recordKey(incoming.year))
    if (!existingRaw) {
      saveRecord({ ...emptyRecord(incoming.year), ...incoming, year: incoming.year }, { notify: false })
      written += 1
      continue
    }
    if (mode === 'skip') {
      skipped += 1
      continue
    }
    if (mode === 'overwrite') {
      saveRecord({ ...emptyRecord(incoming.year), ...incoming, year: incoming.year }, { notify: false })
      written += 1
      continue
    }
    const existing = loadRecord(incoming.year)
    const incomingTime = Date.parse(incoming.updatedAt || '') || 0
    const existingTime = Date.parse(existing.updatedAt || '') || 0
    if (incomingTime >= existingTime) {
      saveRecord({ ...emptyRecord(incoming.year), ...incoming, year: incoming.year }, { notify: false })
      written += 1
    } else {
      skipped += 1
    }
  }
  if (written > 0) notifyRecordsChanged('import')
  return { written, skipped }
}
