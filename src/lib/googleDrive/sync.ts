import { loadAllRecords, replaceAllRecords } from '../hzh/records'
import { recordsFingerprint, syncLocalRecordsWithDrive, type SyncRecordsResult } from '../hzh/recordsMerge'
import { createDriveRecordsStore } from './api'
import { loadDriveSyncState, saveDriveSyncState } from './config'

export async function syncAnnualRecordsToDrive(token: string): Promise<SyncRecordsResult> {
  const persisted = loadDriveSyncState()
  const store = createDriveRecordsStore(token, persisted.fileId)
  const before = loadAllRecords()
  const result = await syncLocalRecordsWithDrive(store, before)

  const latestLocal = loadAllRecords()
  if (recordsFingerprint(latestLocal) !== recordsFingerprint(before)) {
    const retry = await syncLocalRecordsWithDrive(store, latestLocal)
    if (retry.localChanged) replaceAllRecords(retry.records, 'drive')
    saveDriveSyncState({
      connected: true,
      fileId: retry.fileId,
      lastSyncedAt: new Date().toISOString(),
    })
    return retry
  }

  if (result.localChanged) replaceAllRecords(result.records, 'drive')
  saveDriveSyncState({
    connected: true,
    fileId: result.fileId,
    lastSyncedAt: new Date().toISOString(),
  })
  return result
}
