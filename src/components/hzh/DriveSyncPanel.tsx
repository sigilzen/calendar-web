import { useDriveSync } from '../../hooks/useDriveSync'
import { DRIVE_RECORDS_FILENAME } from '../../lib/hzh/recordsMerge'

function formatSyncedAt(value: string): string {
  if (!value) return '尚未同步'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('zh-CN', { hour12: false })
}

export function DriveSyncPanel() {
  const sync = useDriveSync()
  const connected = sync.status === '已连接' || sync.status === '同步中' || sync.status === '同步失败'
  const driveUrl = sync.fileId ? `https://drive.google.com/file/d/${sync.fileId}/view` : ''

  return (
    <section className="drive-sync" aria-live="polite">
      <div className="drive-sync-head">
        <div>
          <b>Google Drive 同步</b>
          <p className="hzh-note">
            将全部年份的立春实盘记录保存为你自己云端硬盘中的 <code>{DRIVE_RECORDS_FILENAME}</code>
            ，可在 Google Drive 中直接打开、下载或查看版本历史。未登录时仍只使用本机记录。
          </p>
        </div>
        <span className={`drive-sync-status is-${sync.status}`}>{sync.status}</span>
      </div>

      <p className="save-status">上次同步：{formatSyncedAt(sync.lastSyncedAt)}</p>
      {sync.error ? <p className="hzh-alert">{sync.error}</p> : null}

      <div className="record-actions">
        {connected ? (
          <>
            <button type="button" className="primary" onClick={() => void sync.syncNow()} disabled={sync.status === '同步中'}>
              立即同步
            </button>
            <button type="button" onClick={() => void sync.disconnect()} disabled={sync.status === '同步中'}>
              断开连接
            </button>
          </>
        ) : (
          <button type="button" className="primary" onClick={() => void sync.connect()}>
            连接 Google Drive
          </button>
        )}
        <button type="button" className="ghost" onClick={() => sync.setSettingsOpen(!sync.settingsOpen)}>
          {sync.settingsOpen ? '收起设置' : '同步设置'}
        </button>
        {driveUrl ? (
          <a className="drive-sync-link" href={driveUrl} target="_blank" rel="noreferrer">
            在 Drive 中打开
          </a>
        ) : null}
      </div>

      {sync.settingsOpen ? (
        <div className="drive-sync-settings">
          <p className="hzh-note">
            本应用只申请最小权限 <code>drive.file</code>，只能访问自己创建或打开的这一份 JSON，看不到云端硬盘里的其他文件。
            授权在浏览器内完成，无需服务器保存密钥。
          </p>
          {!sync.envClientId ? (
            <p className="hzh-note">
              尚未检测到环境变量 <code>VITE_GOOGLE_CLIENT_ID</code>。请到 Google Cloud Console 创建「Web
              应用」OAuth 客户端，启用 Google Drive API，并把本站地址加入「已授权的 JavaScript
              来源」。然后把 Client ID 填到下方；也可在部署环境中设置该变量。
            </p>
          ) : (
            <p className="hzh-note">已从环境变量读取 Client ID。如需临时覆盖，可在下方填写。</p>
          )}
          <label className="record-block">
            Google OAuth Client ID
            <input
              value={sync.clientIdDraft}
              onChange={(event) => sync.setClientIdDraft(event.target.value)}
              placeholder="xxxx.apps.googleusercontent.com"
              spellCheck={false}
              autoComplete="off"
            />
          </label>
          <div className="record-actions">
            <button type="button" onClick={sync.saveClientId}>
              保存 Client ID
            </button>
          </div>
          {sync.clientId ? <p className="hzh-note">当前使用：{sync.clientId}</p> : null}
        </div>
      ) : null}
    </section>
  )
}
