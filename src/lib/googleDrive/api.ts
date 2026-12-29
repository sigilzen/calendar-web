import { DRIVE_RECORDS_FILENAME, type DriveRecordsStore } from '../hzh/recordsMerge'

const DRIVE_FILES_URL = 'https://www.googleapis.com/drive/v3/files'
const DRIVE_UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files'

interface DriveFileRef {
  id: string
  name: string
  modifiedTime?: string
}

async function driveFetch(token: string, url: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers)
  headers.set('Authorization', `Bearer ${token}`)
  const response = await fetch(url, { ...init, headers })
  if (response.status === 401) {
    throw new Error('Google 授权已过期，请重新连接')
  }
  if (!response.ok) {
    throw new Error(`Google Drive 请求失败（${response.status}）`)
  }
  return response
}

export async function findDriveRecordsFile(token: string, preferredId = ''): Promise<DriveFileRef | null> {
  if (preferredId) {
    try {
      const response = await driveFetch(
        token,
        `${DRIVE_FILES_URL}/${encodeURIComponent(preferredId)}?fields=id,name,trashed,modifiedTime`,
      )
      const file = (await response.json()) as DriveFileRef & { trashed?: boolean }
      if (file.id && !file.trashed) return { id: file.id, name: file.name, modifiedTime: file.modifiedTime }
    } catch {
      /* fall through to name search */
    }
  }

  const query = encodeURIComponent(`name = '${DRIVE_RECORDS_FILENAME}' and trashed = false`)
  const response = await driveFetch(
    token,
    `${DRIVE_FILES_URL}?q=${query}&spaces=drive&fields=files(id,name,modifiedTime)&orderBy=modifiedTime desc&pageSize=10`,
  )
  const payload = (await response.json()) as { files?: DriveFileRef[] }
  return payload.files?.[0] ?? null
}

export async function createDriveRecordsFile(token: string, content: string): Promise<DriveFileRef> {
  const boundary = 'calendar_web_records_boundary'
  const metadata = {
    name: DRIVE_RECORDS_FILENAME,
    mimeType: 'application/json',
  }
  const body =
    `--${boundary}\r\n` +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    `${content}\r\n` +
    `--${boundary}--`

  const response = await driveFetch(token, `${DRIVE_UPLOAD_URL}?uploadType=multipart&fields=id,name`, {
    method: 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body,
  })
  return (await response.json()) as DriveFileRef
}

export async function readDriveRecordsFile(token: string, fileId: string): Promise<string> {
  const response = await driveFetch(token, `${DRIVE_FILES_URL}/${encodeURIComponent(fileId)}?alt=media`)
  return response.text()
}

export async function writeDriveRecordsFile(token: string, fileId: string, content: string): Promise<void> {
  await driveFetch(token, `${DRIVE_UPLOAD_URL}/${encodeURIComponent(fileId)}?uploadType=media`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    body: content,
  })
}

export function createDriveRecordsStore(token: string, preferredId = ''): DriveRecordsStore {
  return {
    async findFile() {
      const file = await findDriveRecordsFile(token, preferredId)
      return file ? { id: file.id, name: file.name } : null
    },
    async createFile(content: string) {
      const file = await createDriveRecordsFile(token, content)
      return { id: file.id }
    },
    readFile(id: string) {
      return readDriveRecordsFile(token, id)
    },
    writeFile(id: string, content: string) {
      return writeDriveRecordsFile(token, id, content)
    },
  }
}
