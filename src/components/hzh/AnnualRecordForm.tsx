import { useEffect, useRef, useState } from 'react'
import { useTushare } from '../../context/tushareStore'
import {
  RECORDS_CHANGED_EVENT,
  REVIEW_TYPES,
  TREND_TYPES,
  downloadJson,
  emptyRecord,
  exportRecords,
  importRecords,
  loadIndex,
  loadRecord,
  parseImport,
  saveRecord,
  todayStamp,
  type AnnualRecord,
  type ImportMode,
  type RecordsChangedDetail,
  type ReviewType,
  type TrendType,
  type TurningKind,
} from '../../lib/hzh/records'
import { buildYearSummaryText, formatTradeDate, indexName } from '../../services/tushare'
import { DriveSyncPanel } from './DriveSyncPanel'

interface AnnualRecordFormProps {
  year: number
  onYear: (year: number) => void
}

function numOrUndef(value: string): number | undefined {
  if (!value.trim()) return undefined
  const n = Number(value)
  return Number.isFinite(n) ? n : undefined
}

export function AnnualRecordForm({ year, onYear }: AnnualRecordFormProps) {
  const [record, setRecord] = useState<AnnualRecord>(() => loadRecord(year))
  const [savedAt, setSavedAt] = useState('')
  const [indexYears, setIndexYears] = useState<number[]>(() => loadIndex())
  const [importMode, setImportMode] = useState<ImportMode>('merge')
  const [importMessage, setImportMessage] = useState('')
  const [fillNotice, setFillNotice] = useState('')
  const [baseline, setBaseline] = useState(() => JSON.stringify(loadRecord(year)))
  const fileRef = useRef<HTMLInputElement>(null)
  const ts = useTushare()
  const market = ts.yearMarketData && ts.yearMarketData.year === year ? ts.yearMarketData : null
  const [recordYear, setRecordYear] = useState(year)

  function hydrate(nextYear: number) {
    const next = loadRecord(nextYear)
    setBaseline(JSON.stringify(next))
    setRecord(next)
  }

  if (year !== recordYear) {
    const next = loadRecord(year)
    setRecordYear(year)
    setBaseline(JSON.stringify(next))
    setRecord(next)
    setSavedAt('')
    setFillNotice('')
    setIndexYears(loadIndex())
  }

  useEffect(() => {
    const onRecordsChanged = (event: Event) => {
      const source = (event as CustomEvent<RecordsChangedDetail>).detail?.source
      if (source !== 'drive' && source !== 'import') return
      hydrate(year)
      setIndexYears(loadIndex())
    }
    window.addEventListener(RECORDS_CHANGED_EVENT, onRecordsChanged)
    return () => window.removeEventListener(RECORDS_CHANGED_EVENT, onRecordsChanged)
  }, [year])

  useEffect(() => {
    if (record.year !== year) return
    if (JSON.stringify(record) === baseline) return
    const timer = window.setTimeout(() => {
      const saved = saveRecord(record)
      setBaseline(JSON.stringify(saved))
      setRecord(saved)
      setSavedAt(new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }))
      setIndexYears(loadIndex())
    }, 500)
    return () => window.clearTimeout(timer)
  }, [record, year, baseline])

  function patch(partial: Partial<AnnualRecord>) {
    setRecord((current) => ({ ...current, ...partial, year }))
  }

  function fillFromTushare() {
    if (!market) return
    const s = market.stats
    const summary = buildYearSummaryText(market)
    const existing = record.actualSummary.trim()
    if (existing.includes('【Tushare 实盘摘要')) {
      setFillNotice('走势描述中已包含 Tushare 实盘摘要，未重复写入。')
      return
    }
    if (existing && !window.confirm('“实际走势描述”已有内容。确定把 Tushare 实盘摘要追加到现有内容之后吗？原有文字会保留。')) {
      return
    }
    patch({
      indexName: record.indexName.trim() ? record.indexName : indexName(market.tsCode),
      yearOpen: record.yearOpen ?? Number(s.yearOpen.toFixed(2)),
      yearClose: record.yearClose ?? Number(s.yearClose.toFixed(2)),
      yearChangePct: record.yearChangePct ?? Number(s.ytdPct.toFixed(2)),
      annualHigh: {
        date: record.annualHigh.date || formatTradeDate(s.yearHighDate),
        value: record.annualHigh.value ?? Number(s.yearHigh.toFixed(2)),
      },
      annualLow: {
        date: record.annualLow.date || formatTradeDate(s.yearLowDate),
        value: record.annualLow.value ?? Number(s.yearLow.toFixed(2)),
      },
      actualSummary: existing ? `${existing}\n\n${summary}` : summary,
    })
    setFillNotice(existing ? '已将 Tushare 实盘摘要追加到现有走势描述之后；已填写的点位予以保留。' : '已从 Tushare 填入实盘指标与摘要。')
  }

  function exportOne() {
    downloadJson(`huang-zhihua-records-${year}-${todayStamp()}.json`, exportRecords(year))
  }

  function exportAll() {
    downloadJson(`huang-zhihua-records-all-${todayStamp()}.json`, exportRecords())
  }

  async function onImportFile(file: File) {
    try {
      const parsed = parseImport(await file.text())
      const result = importRecords(parsed.records, importMode)
      setImportMessage(`导入完成：写入 ${result.written} 年，跳过 ${result.skipped} 年。`)
      hydrate(year)
      setIndexYears(loadIndex())
    } catch (error) {
      setImportMessage(error instanceof Error ? error.message : '导入失败')
    }
  }

  return (
    <article className="hzh-card record-card">
      <div className="turning-head">
        <h3>实际走势记录 · {year}</h3>
        {market ? (
          <button type="button" className="primary" onClick={fillFromTushare}>
            一键填入 Tushare 实盘摘要
          </button>
        ) : null}
      </div>
      <p className="hzh-lead">按立春年分别保存于本机 localStorage。自动保存，仅供个人复盘。连接 Google Drive 后，会把全部年份写入你自己云端硬盘中的一份 JSON 文件。</p>
      <DriveSyncPanel />
      {fillNotice ? <p className="hzh-note">{fillNotice}</p> : null}
      <p className="save-status">{savedAt ? `已保存 ${savedAt}` : record.updatedAt ? `上次保存 ${record.updatedAt.slice(11, 16)}` : '尚未保存'}</p>

      {indexYears.length ? (
        <div className="record-jump">
          <span>已记录年份</span>
          {indexYears.map((item) => (
            <button key={item} type="button" className={item === year ? 'is-on' : ''} onClick={() => onYear(item)}>
              {item}
            </button>
          ))}
        </div>
      ) : null}

      <div className="record-grid">
        <label>指数名称
          <input value={record.indexName} onChange={(event) => patch({ indexName: event.target.value })} />
        </label>
        <label>走势类型
          <select value={record.trendType} onChange={(event) => patch({ trendType: event.target.value as TrendType })}>
            {TREND_TYPES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label>年初点位
          <input type="number" value={record.yearOpen ?? ''} onChange={(event) => patch({ yearOpen: numOrUndef(event.target.value) })} />
        </label>
        <label>年末点位
          <input type="number" value={record.yearClose ?? ''} onChange={(event) => patch({ yearClose: numOrUndef(event.target.value) })} />
        </label>
        <label>全年涨跌幅 %
          <input type="number" value={record.yearChangePct ?? ''} onChange={(event) => patch({ yearChangePct: numOrUndef(event.target.value) })} />
        </label>
        <label>复盘评估
          <select value={record.forecastReview} onChange={(event) => patch({ forecastReview: event.target.value as ReviewType })}>
            {REVIEW_TYPES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label>年内最高日期
          <input type="date" value={record.annualHigh.date} onChange={(event) => patch({ annualHigh: { ...record.annualHigh, date: event.target.value } })} />
        </label>
        <label>年内最高点位
          <input type="number" value={record.annualHigh.value ?? ''} onChange={(event) => patch({ annualHigh: { ...record.annualHigh, value: numOrUndef(event.target.value) } })} />
        </label>
        <label>年内最低日期
          <input type="date" value={record.annualLow.date} onChange={(event) => patch({ annualLow: { ...record.annualLow, date: event.target.value } })} />
        </label>
        <label>年内最低点位
          <input type="number" value={record.annualLow.value ?? ''} onChange={(event) => patch({ annualLow: { ...record.annualLow, value: numOrUndef(event.target.value) } })} />
        </label>
      </div>

      <label className="record-block">强势板块
        <input value={record.strongSectors} onChange={(event) => patch({ strongSectors: event.target.value })} placeholder="可标注五行属性" />
      </label>
      <label className="record-block">实际走势描述
        <textarea rows={4} value={record.actualSummary} onChange={(event) => patch({ actualSummary: event.target.value })} />
      </label>
      <label className="record-block">复盘结论
        <textarea rows={3} value={record.reviewNote} onChange={(event) => patch({ reviewNote: event.target.value })} />
      </label>

      <div className="turning-editor">
        <div className="turning-head">
          <b>关键转折月份</b>
          <button
            type="button"
            onClick={() => patch({
              keyTurningMonths: [...record.keyTurningMonths, { month: 5, type: '转折', note: '' }],
            })}
          >
            添加月份
          </button>
        </div>
        {record.keyTurningMonths.map((item, index) => (
          <div key={`${item.month}-${index}`} className="turning-row">
            <input
              type="number"
              min={1}
              max={12}
              value={item.month}
              onChange={(event) => {
                const next = [...record.keyTurningMonths]
                next[index] = { ...item, month: Number(event.target.value) }
                patch({ keyTurningMonths: next })
              }}
            />
            <select
              value={item.type}
              onChange={(event) => {
                const next = [...record.keyTurningMonths]
                next[index] = { ...item, type: event.target.value as TurningKind }
                patch({ keyTurningMonths: next })
              }}
            >
              <option value="高点">高点</option>
              <option value="低点">低点</option>
              <option value="转折">转折</option>
            </select>
            <input
              value={item.note}
              placeholder="备注"
              onChange={(event) => {
                const next = [...record.keyTurningMonths]
                next[index] = { ...item, note: event.target.value }
                patch({ keyTurningMonths: next })
              }}
            />
            <button
              type="button"
              onClick={() => patch({ keyTurningMonths: record.keyTurningMonths.filter((_, i) => i !== index) })}
            >
              删除
            </button>
          </div>
        ))}
      </div>

      <div className="record-actions">
        <button type="button" onClick={exportOne}>导出本年 JSON</button>
        <button type="button" onClick={exportAll}>导出全部 JSON</button>
        <label className="import-mode">
          冲突处理
          <select value={importMode} onChange={(event) => setImportMode(event.target.value as ImportMode)}>
            <option value="overwrite">覆盖</option>
            <option value="skip">跳过</option>
            <option value="merge">合并（保留较新）</option>
          </select>
        </label>
        <button type="button" onClick={() => fileRef.current?.click()}>导入 JSON</button>
        <input
          ref={fileRef}
          className="sr-only"
          type="file"
          accept="application/json"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) void onImportFile(file)
            event.target.value = ''
          }}
        />
        <button
          type="button"
          className="ghost"
          onClick={() => {
            saveRecord(emptyRecord(year))
            hydrate(year)
            setIndexYears(loadIndex())
          }}
        >
          清空本年
        </button>
      </div>
      {importMessage ? <p className="hzh-note">{importMessage}</p> : null}
    </article>
  )
}
