import { useState } from 'react'
import { useTushare } from '../context/tushareStore'
import {
  INDEX_PRESETS,
  formatPct,
  formatPoint,
  formatTradeDate,
  indexName,
  pctClass,
} from '../services/tushare'
import { MarketLineChart, MonthlyHeatmap } from './MarketLineChart'

interface TushareYearBannerProps {
  year: number
  /** compact: collapsible summary used on cycle / bagua / zhinian tabs. */
  compact?: boolean
  /** Show the 12-month return heatmap. */
  showMonthly?: boolean
  title?: string
}

export function TushareBenchmarkSelect() {
  const { config, setConfig } = useTushare()
  const presets = INDEX_PRESETS.some((item) => item.code === config.defaultIndex)
    ? INDEX_PRESETS
    : [...INDEX_PRESETS, { code: config.defaultIndex, name: config.defaultIndex }]
  return (
    <label className="ts-benchmark">
      基准
      <select value={config.defaultIndex} onChange={(event) => setConfig({ ...config, defaultIndex: event.target.value })}>
        {presets.map((item) => <option key={item.code} value={item.code}>{item.name} {item.code}</option>)}
      </select>
    </label>
  )
}

export function TushareYearBanner({ year, compact = false, showMonthly = false, title }: TushareYearBannerProps) {
  const ts = useTushare()
  const [open, setOpen] = useState(!compact)
  const data = ts.yearMarketData && ts.yearMarketData.year === year ? ts.yearMarketData : null

  if (!ts.isConfigured) {
    return (
      <article className={`hzh-card ts-banner ts-banner-empty ${compact ? 'is-compact' : ''}`}>
        <div className="ts-banner-row">
          <p>
            <span className="ts-dot" aria-hidden="true" />
            配置本地 Tushare Token，或在 Vercel 环境变量中设置 TUSHARE_TOKEN 后，可实时拉取 {year} 年 A 股实盘走势与涨跌数据
          </p>
          <button type="button" onClick={() => ts.openSettings('settings')}>配置 Tushare</button>
        </div>
      </article>
    )
  }

  const heading = title ?? `Tushare 实盘 · ${indexName(ts.config.defaultIndex)} · ${year} 年`

  return (
    <article className={`hzh-card ts-banner ${compact ? 'is-compact' : ''}`}>
      <div className="ts-banner-head">
        <h3>
          <span className="ts-dot is-on" aria-hidden="true" /> {heading}
        </h3>
        <div className="ts-banner-actions">
          <TushareBenchmarkSelect />
          <button type="button" onClick={() => ts.openSettings('query')}>行情查询</button>
          <button type="button" onClick={ts.refreshYearData} disabled={ts.loading || Boolean(ts.unavailableReason)}>
            {ts.loading ? '加载中…' : '刷新'}
          </button>
          {compact ? (
            <button type="button" className="ghost" onClick={() => setOpen((value) => !value)} aria-expanded={open}>
              {open ? '收起' : '展开'}
            </button>
          ) : null}
        </div>
      </div>

      {ts.unavailableReason ? <p className="hzh-note">{ts.unavailableReason}</p> : null}
      {ts.error ? (
        <p className="ts-error">
          {ts.error}{' '}
          <button type="button" className="ts-link-button" onClick={() => ts.openSettings('settings')}>检查设置</button>
        </p>
      ) : null}
      {ts.loading && !data ? <p className="hzh-note">正在从 Tushare 拉取 {year} 年行情…</p> : null}

      {data ? (
        <>
          <div className="ts-kpi-strip">
            <div><span>年初开盘</span><b>{formatPoint(data.stats.yearOpen)}</b></div>
            <div><span>{data.stats.endDate.slice(4, 6) === '12' ? '年终收盘' : '最新收盘'}<small>{formatTradeDate(data.stats.endDate)}</small></span><b>{formatPoint(data.stats.yearClose)}</b></div>
            <div><span>年度涨跌幅</span><b className={pctClass(data.stats.ytdPct)}>{formatPct(data.stats.ytdPct)}</b></div>
            <div><span>年内最高<small>{formatTradeDate(data.stats.yearHighDate)}</small></span><b>{formatPoint(data.stats.yearHigh)}</b></div>
            <div><span>年内最低<small>{formatTradeDate(data.stats.yearLowDate)}</small></span><b>{formatPoint(data.stats.yearLow)}</b></div>
            <div><span>最大回撤</span><b className="ts-down">{formatPct(data.stats.maxDrawdownPct)}</b></div>
          </div>
          {open ? (
            <>
              <MarketLineChart bars={data.dailyRows} label={`${year} 年 ${indexName(data.tsCode)} 收盘走势`} />
              {showMonthly ? (
                <>
                  <h4 className="ts-subhead">月度涨跌幅</h4>
                  <MonthlyHeatmap months={data.stats.monthlyStats} />
                </>
              ) : null}
              <p className="hzh-note">
                数据来源：Tushare Pro · {data.tsCode} · {data.stats.tradingDays} 个交易日 · 年度涨跌幅以首个交易日前收盘为基准 · 获取于 {new Date(data.fetchedAt).toLocaleString('zh-CN', { hour12: false })}
              </p>
            </>
          ) : null}
        </>
      ) : null}
    </article>
  )
}
