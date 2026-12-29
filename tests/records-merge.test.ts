import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  mergeRecordsByYear,
  parseDriveRecordsFile,
  recordsFingerprint,
  serializeDriveRecordsFile,
  syncLocalRecordsWithDrive,
  type DriveRecordsStore,
} from '../src/lib/hzh/recordsMerge.ts'
import type { AnnualRecord } from '../src/lib/hzh/records.ts'

function record(year: number, updatedAt: string, summary: string): AnnualRecord {
  return {
    year,
    indexName: '上证指数',
    annualHigh: { date: '' },
    annualLow: { date: '' },
    trendType: '震荡',
    keyTurningMonths: [],
    strongSectors: '',
    actualSummary: summary,
    forecastReview: '未评估',
    reviewNote: '',
    updatedAt,
  }
}

class MemoryDriveStore implements DriveRecordsStore {
  file: { id: string; name: string; content: string } | null
  writes = 0

  constructor(content?: string) {
    this.file = content == null ? null : { id: 'file-1', name: 'calendar-web-records.json', content }
  }

  async findFile() {
    return this.file ? { id: this.file.id, name: this.file.name } : null
  }

  async createFile(content: string) {
    this.file = { id: 'file-created', name: 'calendar-web-records.json', content }
    this.writes += 1
    return { id: this.file.id }
  }

  async readFile(id: string) {
    if (!this.file || this.file.id !== id) throw new Error('missing file')
    return this.file.content
  }

  async writeFile(id: string, content: string) {
    if (!this.file || this.file.id !== id) throw new Error('missing file')
    this.file.content = content
    this.writes += 1
  }
}

describe('mergeRecordsByYear', () => {
  it('keeps the newer per-year updatedAt from either side', () => {
    const local = [
      record(2024, '2026-01-02T00:00:00.000Z', '本地较新'),
      record(2025, '2026-01-01T00:00:00.000Z', '本地较旧'),
    ]
    const remote = [
      record(2024, '2026-01-01T00:00:00.000Z', '云端较旧'),
      record(2025, '2026-01-03T00:00:00.000Z', '云端较新'),
    ]

    const merged = mergeRecordsByYear(local, remote)
    assert.equal(merged.find((item) => item.year === 2024)?.actualSummary, '本地较新')
    assert.equal(merged.find((item) => item.year === 2025)?.actualSummary, '云端较新')
    assert.equal(merged.find((item) => item.year === 2024)?.updatedAt, '2026-01-02T00:00:00.000Z')
    assert.equal(merged.find((item) => item.year === 2025)?.updatedAt, '2026-01-03T00:00:00.000Z')
  })

  it('preserves years that exist on only one device', () => {
    const merged = mergeRecordsByYear(
      [record(2023, '2026-01-01T00:00:00.000Z', '仅本地')],
      [record(2026, '2026-01-02T00:00:00.000Z', '仅云端')],
    )
    assert.deepEqual(merged.map((item) => item.year), [2023, 2026])
    assert.equal(merged[0]?.actualSummary, '仅本地')
    assert.equal(merged[1]?.actualSummary, '仅云端')
  })

  it('keeps the local copy when timestamps are equal', () => {
    const merged = mergeRecordsByYear(
      [record(2024, '2026-01-01T00:00:00.000Z', '本地')],
      [record(2024, '2026-01-01T00:00:00.000Z', '云端')],
    )
    assert.equal(merged[0]?.actualSummary, '本地')
  })

  it('does not rewrite updatedAt while merging', () => {
    const merged = mergeRecordsByYear(
      [record(2022, '2025-05-01T08:00:00.000Z', '旧本地')],
      [record(2022, '2025-06-01T08:00:00.000Z', '新云端')],
    )
    assert.equal(merged[0]?.updatedAt, '2025-06-01T08:00:00.000Z')
  })
})

describe('drive records file', () => {
  it('round-trips a human-readable JSON document', () => {
    const raw = serializeDriveRecordsFile([record(2024, '2026-01-01T00:00:00.000Z', '可读')], '2026-12-29T00:00:00.000Z')
    assert.match(raw, /\n  "records": /)
    const parsed = parseDriveRecordsFile(raw)
    assert.equal(parsed.schema, 'hzh-annual-record')
    assert.equal(parsed.records[0]?.actualSummary, '可读')
  })

  it('rejects files that are not hzh-annual-record v1', () => {
    assert.throws(() => parseDriveRecordsFile('{"hello":true}'), /hzh-annual-record v1/)
    assert.throws(() => parseDriveRecordsFile('{'), /有效的 JSON/)
  })
})

describe('syncLocalRecordsWithDrive', () => {
  it('creates the JSON file when Drive has none', async () => {
    const store = new MemoryDriveStore()
    const local = [record(2024, '2026-01-01T00:00:00.000Z', '首次上传')]
    const result = await syncLocalRecordsWithDrive(store, local, '2026-12-29T04:00:00.000Z')
    assert.equal(result.created, true)
    assert.equal(result.fileId, 'file-created')
    assert.equal(store.file?.content.includes('首次上传'), true)
    assert.equal(result.localChanged, false)
  })

  it('merges remote and local years and writes the union back', async () => {
    const store = new MemoryDriveStore(
      serializeDriveRecordsFile([
        record(2024, '2026-01-01T00:00:00.000Z', '云端旧'),
        record(2026, '2026-01-04T00:00:00.000Z', '仅云端'),
      ]),
    )
    const local = [
      record(2024, '2026-01-05T00:00:00.000Z', '本地新'),
      record(2025, '2026-01-03T00:00:00.000Z', '仅本地'),
    ]
    const result = await syncLocalRecordsWithDrive(store, local, '2026-12-29T04:00:00.000Z')
    assert.equal(result.created, false)
    assert.equal(result.localChanged, true)
    assert.equal(result.remoteChanged, true)
    assert.deepEqual(result.records.map((item) => item.year), [2024, 2025, 2026])
    assert.equal(result.records.find((item) => item.year === 2024)?.actualSummary, '本地新')
    const saved = parseDriveRecordsFile(store.file?.content ?? '')
    assert.equal(recordsFingerprint(saved.records), recordsFingerprint(result.records))
  })

  it('does not rewrite Drive when remote already contains the merged result', async () => {
    const records = [record(2024, '2026-01-05T00:00:00.000Z', '已对齐')]
    const store = new MemoryDriveStore(serializeDriveRecordsFile(records))
    const result = await syncLocalRecordsWithDrive(store, records)
    assert.equal(result.remoteChanged, false)
    assert.equal(store.writes, 0)
  })
})
