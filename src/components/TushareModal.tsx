import { useEffect, useMemo, useState } from 'react'
import { useTushare } from '../context/tushareStore'
import {
  DEFAULT_TUSHARE_API_URL,
  INDEX_PRESETS,
  QUERY_PRESETS,
  detectSecurityKind,
  fetchSecurityQuery,
  formatPct,
  formatPoint,
  formatTradeDate,
  normalizeTsCode,
  pctClass,
  testTushareConnection,
  type ConnectionTestResult,
  type SecurityKind,
  type SecurityQueryResult,
  type TushareConfig,
} from '../services/tushare'
import { MarketLineChart } from './MarketLineChart'

function ServerStatusBanner() {
  const { config, serverStatus } = useTushare()
  const localToken = Boolean(config.token.trim())
  if (serverStatus.serverTokenConfigured && !serverStatus.accessKeyConfigured) {
    return (
      <p className="ts-status-banner is-locked">
        服务端已配置 <code>TUSHARE_TOKEN</code>，但尚未配置 <code>TUSHARE_ACCESS_KEY</code>，已拒绝公开使用服务端 Token。请先在 Vercel 环境变量中设置访问密钥。访客仍可填写自己的 Token。
      </p>
    )
  }
  if (serverStatus.serverConfigured && !localToken) {
    return (
      <p className="ts-status-banner is-server">
        本机已解锁服务端云端配置。手机/电脑输入访问密钥后即可同步，无需重复填写 Token。
      </p>
    )
  }
  if (serverStatus.serverConfigured && localToken) {
    return (
      <p className="ts-status-banner is-local">
        当前正使用本地浏览器覆盖配置；清空本地 Token 后将自动恢复使用已解锁的服务端云端配置。
      </p>
    )
  }
  if (serverStatus.accessKeyRequired && serverStatus.accessKeyConfigured && !serverStatus.unlocked) {
    return (
      <p className="ts-status-banner is-locked">
        服务端已配置 Tushare Token，但本机尚未解锁。站长可在下方填写访问密钥；其他访客请填写自己的 Token，无需访问密钥。
      </p>
    )
  }
  return (
    <p className="ts-status-banner is-none">
      访客可在本机填写自己的 Tushare Token。站长如需多设备同步，请在 Vercel 同时配置 <code>TUSHARE_TOKEN</code> 与 <code>TUSHARE_ACCESS_KEY</code>，再在每台设备输入访问密钥解锁。
    </p>
  )
}

function AccessKeySection() {
  const { serverStatus, unlockServerAccess, lockServerAccess } = useTushare()
  const [accessKey, setAccessKey] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  if (!serverStatus.serverTokenConfigured) return null

  async function onUnlock() {
    setBusy(true)
    setMessage('')
    const result = await unlockServerAccess(accessKey)
    setBusy(false)
    if (result.ok) {
      setAccessKey('')
      setMessage('本机已解锁服务端同步')
    } else {
      setMessage(result.error || '解锁失败')
    }
  }

  async function onLock() {
    setBusy(true)
    setMessage('')
    const result = await lockServerAccess()
    setBusy(false)
    setAccessKey('')
    setMessage(result.ok ? '本机已锁定服务端同步' : (result.error || '锁定失败'))
  }

  return (
    <div className="ts-access-block">
      <label className="record-block">访问密钥（仅站长多设备同步需要）
        <span className="ts-token-row">
          <input
            type={showKey ? 'text' : 'password'}
            value={accessKey}
            onChange={(event) => { setAccessKey(event.target.value); setMessage('') }}
            placeholder={serverStatus.unlocked ? '本机已解锁，可重新填写以更换' : 'TUSHARE_ACCESS_KEY'}
            autoComplete="off"
            spellCheck={false}
            disabled={!serverStatus.accessKeyConfigured}
          />
          <button type="button" onClick={() => setShowKey((value) => !value)}>{showKey ? '隐藏' : '显示'}</button>
        </span>
      </label>
      <p className="hzh-note">访问密钥只用于解锁服务端 Token，校验通过后保存在本机 HttpOnly Cookie 中，不会写入页面，也不会返回给浏览器脚本。</p>
      <div className="record-actions ts-actions">
        <button type="button" className="primary" onClick={() => void onUnlock()} disabled={busy || !serverStatus.accessKeyConfigured || !accessKey.trim()}>
          {busy ? '处理中…' : '解锁本机'}
        </button>
        <button type="button" className="ghost" onClick={() => void onLock()} disabled={busy || !serverStatus.unlocked}>锁定本机</button>
        {message ? <span className="save-status">{message}</span> : null}
      </div>
    </div>
  )
}

function SettingsSection() {
  const { config, setConfig, clearConfig, serverStatus } = useTushare()
  const [draft, setDraft] = useState<TushareConfig>(config)
  const [showToken, setShowToken] = useState(false)
  const [testing, setTesting] = useState(false)
  const [result, setResult] = useState<ConnectionTestResult | null>(null)
  const [saved, setSaved] = useState('')
  const canUseServerEnv = serverStatus.serverConfigured && !draft.token.trim()
  const canTest = Boolean(draft.token.trim()) || canUseServerEnv

  function patch(partial: Partial<TushareConfig>) {
    setDraft((current) => ({ ...current, ...partial }))
    setSaved('')
  }

  async function onTest() {
    setTesting(true)
    setResult(null)
    const res = await testTushareConnection(draft, { useServerEnv: canUseServerEnv })
    setResult(res)
    setTesting(false)
  }

  function onSave() {
    setConfig(draft)
    setSaved(`已保存 ${new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`)
  }

  function onClear() {
    if (!window.confirm('清除本机保存的 Tushare 接口地址与 Token？')) return
    clearConfig()
    setResult(null)
    setSaved('已清除配置')
  }

  return (
    <div className="ts-settings">
      <ServerStatusBanner />
      <AccessKeySection />
      <label className="record-block">API 接口地址
        <input
          value={draft.apiUrl}
          onChange={(event) => patch({ apiUrl: event.target.value })}
          placeholder={DEFAULT_TUSHARE_API_URL}
          spellCheck={false}
        />
      </label>
      <p className="hzh-note">默认 {DEFAULT_TUSHARE_API_URL}，也可填写自建或第三方 Tushare 兼容代理地址。</p>

      <label className="toggle ts-toggle">
        <input type="checkbox" checked={draft.useProxy} onChange={(event) => patch({ useProxy: event.target.checked })} />
        同源代理（/api/tushare）转发至上述接口地址，解决浏览器跨域 CORS 问题
      </label>

      <label className="record-block">Token
        <span className="ts-token-row">
          <input
            type={showToken ? 'text' : 'password'}
            value={draft.token}
            onChange={(event) => patch({ token: event.target.value })}
            placeholder={serverStatus.serverConfigured ? '留空则使用已解锁的服务端 Token' : 'Tushare Pro Token（访客填写自己的）'}
            autoComplete="off"
            spellCheck={false}
          />
          <button type="button" onClick={() => setShowToken((value) => !value)}>{showToken ? '隐藏' : '显示'}</button>
        </span>
      </label>
      <p className="hzh-note">本地 Token 仅保存在本机浏览器 localStorage，访客无需访问密钥即可使用自己的 Token。服务端 Token 只存在于 Vercel 环境变量，解锁后浏览器请求也不会带回该 Token。</p>

      <label className="record-block">默认基准指数
        <select value={draft.defaultIndex} onChange={(event) => patch({ defaultIndex: event.target.value })}>
          {INDEX_PRESETS.map((item) => <option key={item.code} value={item.code}>{item.name} {item.code}</option>)}
        </select>
      </label>

      <div className="record-actions ts-actions">
        <button type="button" onClick={() => void onTest()} disabled={testing || !canTest}>{testing ? '测试中…' : '测试连接'}</button>
        <button type="button" className="primary" onClick={onSave}>保存设置</button>
        <button type="button" className="ghost" onClick={onClear}>清除配置</button>
        {saved ? <span className="save-status">{saved}</span> : null}
      </div>
      {result ? (
        <p className={result.ok ? 'ts-test is-ok' : 'ts-test is-fail'}>
          {result.ok ? '✓ ' : '✗ '}{result.message}{result.latencyMs ? ` · 延迟 ${result.latencyMs} ms` : ''}
        </p>
      ) : null}
    </div>
  )
}

function QuerySection() {
  const { config, isConfigured, openSettings, selectedYear, activeSource } = useTushare()
  const [code, setCode] = useState(config.defaultIndex)
  const [kind, setKind] = useState<SecurityKind | 'auto'>('auto')
  const [start, setStart] = useState(`${selectedYear}-01-01`)
  const [end, setEnd] = useState(`${selectedYear}-12-31`)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<SecurityQueryResult | null>(null)

  const detected = useMemo(() => detectSecurityKind(code || ''), [code])

  async function run(force = false) {
    setLoading(true)
    setError('')
    try {
      const res = await fetchSecurityQuery(config, code, start.replace(/-/g, ''), end.replace(/-/g, ''), kind, { force, useServerEnv: activeSource === 'server' })
      setResult(res)
      if (!res.bars.length) setError(`${res.tsCode} 在该区间没有返回 ${res.apiName} 数据，请确认代码类型（指数/个股）与日期区间。`)
    } catch (err) {
      setResult(null)
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  if (!isConfigured) {
    return (
      <div className="ts-query">
        <p>尚未配置个人 Tushare Token，且本机也未解锁服务端云端配置，无法查询行情。</p>
        <button type="button" className="primary" onClick={() => openSettings('settings')}>前往接口设置</button>
      </div>
    )
  }

  const stats = result?.stats
  const recent = result ? [...result.bars].reverse().slice(0, 15) : []

  return (
    <div className="ts-query">
      <div className="ts-preset-row">
        {QUERY_PRESETS.map((item) => (
          <button
            key={item.code}
            type="button"
            className={normalizeTsCode(code) === item.code ? 'is-on' : ''}
            onClick={() => { setCode(item.code); setKind(item.kind) }}
          >
            {item.name}
          </button>
        ))}
      </div>
      <div className="record-grid ts-query-fields">
        <label>代码
          <input value={code} onChange={(event) => setCode(event.target.value)} placeholder="000001.SH / 600519.SH" spellCheck={false} />
        </label>
        <label>类型
          <select value={kind} onChange={(event) => setKind(event.target.value as SecurityKind | 'auto')}>
            <option value="auto">自动识别（当前：{detected === 'index' ? '指数' : '个股'}）</option>
            <option value="index">指数 index_daily</option>
            <option value="stock">个股 daily</option>
          </select>
        </label>
        <label>开始日期
          <input type="date" value={start} onChange={(event) => setStart(event.target.value)} />
        </label>
        <label>结束日期
          <input type="date" value={end} onChange={(event) => setEnd(event.target.value)} />
        </label>
      </div>
      <div className="record-actions ts-actions">
        <button type="button" className="primary" onClick={() => void run()} disabled={loading || !code.trim()}>{loading ? '查询中…' : '查询'}</button>
        <button type="button" onClick={() => void run(true)} disabled={loading || !result}>强制刷新</button>
        <button type="button" onClick={() => { setStart(`${selectedYear}-01-01`); setEnd(`${selectedYear}-12-31`) }}>设为 {selectedYear} 全年</button>
      </div>
      {error ? <p className="ts-error">{error}</p> : null}

      {result && stats ? (
        <>
          <p className="ts-result-title">
            {result.tsCode} · {result.kind === 'index' ? '指数' : '个股'}（{result.apiName}） · {formatTradeDate(stats.startDate)} ～ {formatTradeDate(stats.endDate)}
          </p>
          <div className="ts-kpi-strip">
            <div><span>最新收盘<small>{formatTradeDate(stats.endDate)}</small></span><b>{formatPoint(stats.close)}</b></div>
            <div><span>最新涨跌幅</span><b className={pctClass(result.bars[result.bars.length - 1].pct_chg)}>{formatPct(result.bars[result.bars.length - 1].pct_chg)}</b></div>
            <div><span>区间涨跌</span><b className={pctClass(stats.pctChange)}>{formatPct(stats.pctChange)}</b></div>
            <div><span>区间最高<small>{formatTradeDate(stats.highDate)}</small></span><b>{formatPoint(stats.high)}</b></div>
            <div><span>区间最低<small>{formatTradeDate(stats.lowDate)}</small></span><b>{formatPoint(stats.low)}</b></div>
            <div><span>最大回撤</span><b className="ts-down">{formatPct(stats.maxDrawdownPct)}</b></div>
            <div><span>成交额合计<small>千元</small></span><b>{stats.amountTotal.toLocaleString('zh-CN', { maximumFractionDigits: 0 })}</b></div>
          </div>
          <MarketLineChart bars={result.bars} label={`${result.tsCode} 收盘走势`} />
          <div className="table-wrap">
            <table className="hzh-table ts-bars-table">
              <thead>
                <tr><th>交易日</th><th>开盘</th><th>最高</th><th>最低</th><th>收盘</th><th>涨跌幅</th><th>成交量(手)</th><th>成交额(千元)</th></tr>
              </thead>
              <tbody>
                {recent.map((bar) => (
                  <tr key={bar.trade_date}>
                    <td>{formatTradeDate(bar.trade_date)}</td>
                    <td>{formatPoint(bar.open)}</td>
                    <td>{formatPoint(bar.high)}</td>
                    <td>{formatPoint(bar.low)}</td>
                    <td>{formatPoint(bar.close)}</td>
                    <td className={pctClass(bar.pct_chg)}>{formatPct(bar.pct_chg)}</td>
                    <td>{Number.isFinite(bar.vol) ? bar.vol.toLocaleString('zh-CN', { maximumFractionDigits: 0 }) : '—'}</td>
                    <td>{Number.isFinite(bar.amount) ? bar.amount.toLocaleString('zh-CN', { maximumFractionDigits: 0 }) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="hzh-note">明细表显示区间内最近 {recent.length} 个交易日。区间涨跌以区间首日的前收盘为基准。</p>
        </>
      ) : null}
    </div>
  )
}

export function TushareModal() {
  const { settingsOpen, closeSettings, modalSection, setModalSection, config } = useTushare()
  const section = modalSection
  const setSection = setModalSection

  useEffect(() => {
    if (!settingsOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeSettings()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [settingsOpen, closeSettings])

  if (!settingsOpen) return null

  return (
    <div className="ts-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeSettings() }}>
      <div className="ts-modal" role="dialog" aria-modal="true" aria-label="Tushare 设置与行情查询">
        <div className="ts-modal-head">
          <h2>Tushare 设置与行情查询</h2>
          <button type="button" className="ghost" onClick={closeSettings} aria-label="关闭">关闭</button>
        </div>
        <div className="segmented ts-modal-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={section === 'settings'} className={section === 'settings' ? 'is-on' : ''} onClick={() => setSection('settings')}>接口设置</button>
          <button type="button" role="tab" aria-selected={section === 'query'} className={section === 'query' ? 'is-on' : ''} onClick={() => setSection('query')}>实时行情查询</button>
        </div>
        <div className="ts-modal-body">
          {section === 'settings' ? <SettingsSection key={JSON.stringify(config)} /> : <QuerySection />}
        </div>
      </div>
    </div>
  )
}

export function TushareHeaderButton() {
  const { isConfigured, openSettings } = useTushare()
  return (
    <button
      type="button"
      className="ts-header-button"
      onClick={() => openSettings(isConfigured ? 'query' : 'settings')}
      title={isConfigured ? 'Tushare 已配置' : 'Tushare 未配置'}
    >
      <span className={`ts-dot ${isConfigured ? 'is-on' : ''}`} aria-hidden="true" />
      Tushare
    </button>
  )
}

