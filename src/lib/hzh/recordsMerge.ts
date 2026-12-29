import type { AnnualRecord, RecordExport } from './records'

function blankRecord(year: number): AnnualRecord {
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

export const DRIVE_RECORDS_FILENAME = 'calendar-web-records.json'

export interface DriveRecordsFile extends RecordExport {
  source?: 'calendar-web-google-drive'
}

export function recordUpdatedAtMs(record: Pick<AnnualRecord, 'updatedAt'>): number {
  const parsed = Date.parse(record.updatedAt || '')
  return Number.isFinite(parsed) ? parsed : 0
}

export function normalizeRecord(input: Partial<AnnualRecord> | null | undefined): AnnualRecord | null {
  if (!input || !Number.isInteger(input.year)) return null
  const year = Number(input.year)
  return {
    ...blankRecord(year),
    ...input,
    year,
    annualHigh: { ...blankRecord(year).annualHigh, ...(input.annualHigh ?? {}) },
    annualLow: { ...blankRecord(year).annualLow, ...(input.annualLow ?? {}) },
    keyTurningMonths: Array.isArray(input.keyTurningMonths) ? input.keyTurningMonths : [],
    updatedAt: typeof input.updatedAt === 'string' ? input.updatedAt : '',
  }
}

export function recordsFingerprint(records: AnnualRecord[]): string {
  const normalized = [...records]
    .map((record) => normalizeRecord(record))
    .filter((record): record is AnnualRecord => record != null)
    .sort((a, b) => a.year - b.year)
  return JSON.stringify(normalized)
}

function pickNewerRecord(local: AnnualRecord, remote: AnnualRecord): AnnualRecord {
  const localTime = recordUpdatedAtMs(local)
  const remoteTime = recordUpdatedAtMs(remote)
  if (remoteTime > localTime) return remote
  return local
}

/** Merge per year, keeping the newer `updatedAt`. Ties keep the local copy. */
export function mergeRecordsByYear(local: AnnualRecord[], remote: AnnualRecord[]): AnnualRecord[] {
  const merged = new Map<number, AnnualRecord>()

  for (const incoming of remote) {
    const record = normalizeRecord(incoming)
    if (record) merged.set(record.year, record)
  }

  for (const incoming of local) {
    const record = normalizeRecord(incoming)
    if (!record) continue
    const existing = merged.get(record.year)
    merged.set(record.year, existing ? pickNewerRecord(record, existing) : record)
  }

  return [...merged.values()].sort((a, b) => a.year - b.year)
}

export function buildDriveRecordsFile(records: AnnualRecord[], exportedAt = new Date().toISOString()): DriveRecordsFile {
  return {
    schema: 'hzh-annual-record',
    version: 1,
    exportedAt,
    source: 'calendar-web-google-drive',
    records: mergeRecordsByYear(records, []),
  }
}

export function serializeDriveRecordsFile(records: AnnualRecord[], exportedAt?: string): string {
  return `${JSON.stringify(buildDriveRecordsFile(records, exportedAt), null, 2)}\n`
}

export function parseDriveRecordsFile(raw: string): DriveRecordsFile {
  const trimmed = raw.trim()
  if (!trimmed) {
    return buildDriveRecordsFile([])
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(trimmed) as unknown
  } catch {
    throw new Error('云端文件不是有效的 JSON')
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('云端文件不是 hzh-annual-record v1 结构')
  }

  const data = parsed as Partial<DriveRecordsFile>
  if (data.schema !== 'hzh-annual-record' || data.version !== 1 || !Array.isArray(data.records)) {
    throw new Error('云端文件不是 hzh-annual-record v1 结构')
  }

  const records = data.records
    .map((item) => normalizeRecord(item))
    .filter((item): item is AnnualRecord => item != null)

  return {
    schema: 'hzh-annual-record',
    version: 1,
    exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt : '',
    source: data.source === 'calendar-web-google-drive' ? data.source : undefined,
    records,
  }
}

export interface DriveRecordsStore {
  findFile(): Promise<{ id: string; name: string } | null>
  createFile(content: string): Promise<{ id: string }>
  readFile(id: string): Promise<string>
  writeFile(id: string, content: string): Promise<void>
}

export interface SyncRecordsResult {
  fileId: string
  created: boolean
  records: AnnualRecord[]
  localChanged: boolean
  remoteChanged: boolean
}

export async function syncLocalRecordsWithDrive(
  store: DriveRecordsStore,
  localRecords: AnnualRecord[],
  now = new Date().toISOString(),
): Promise<SyncRecordsResult> {
  const local = mergeRecordsByYear(localRecords, [])
  const existing = await store.findFile()

  if (!existing) {
    const content = serializeDriveRecordsFile(local, now)
    const created = await store.createFile(content)
    return {
      fileId: created.id,
      created: true,
      records: local,
      localChanged: false,
      remoteChanged: true,
    }
  }

  const remoteFile = parseDriveRecordsFile(await store.readFile(existing.id))
  const merged = mergeRecordsByYear(local, remoteFile.records)
  const localChanged = recordsFingerprint(merged) !== recordsFingerprint(local)
  const remoteChanged = recordsFingerprint(merged) !== recordsFingerprint(remoteFile.records)

  if (remoteChanged) {
    await store.writeFile(existing.id, serializeDriveRecordsFile(merged, now))
  }

  return {
    fileId: existing.id,
    created: false,
    records: merged,
    localChanged,
    remoteChanged,
  }
}
