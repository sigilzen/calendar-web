import { useEffect, useMemo, useState } from 'react'
import { DetailCard } from './components/DetailCard'
import { HolidayStrip } from './components/HolidayStrip'
import { MonthGrid } from './components/MonthGrid'
import { PrintStudio } from './components/PrintStudio'
import { YearOverview } from './components/YearOverview'
import {
  YEAR,
  buildMonthModel,
  defaultMonth,
  defaultSelectedIso,
  getDayInfo,
  homeMonthLabel,
  parseIso,
  type DayCell,
} from './lib/calendar'
import { REGIONS, isoDate, type HolidayRegion } from './lib/holidays'
import { loadPrefs, savePrefs, type DisplayPrefs } from './lib/prefs'
import './index.css'

function todayIso(now = new Date()): string {
  return isoDate(now.getFullYear(), now.getMonth() + 1, now.getDate())
}

export default function App() {
  const [prefs, setPrefs] = useState<DisplayPrefs>(() => loadPrefs())
  const [month, setMonth] = useState(() => defaultMonth())
  const [selectedIso, setSelectedIso] = useState(() => defaultSelectedIso())
  const [view, setView] = useState<'month' | 'year'>('month')
  const [printOpen, setPrintOpen] = useState(false)
  const nowIso = todayIso()

  useEffect(() => {
    savePrefs(prefs)
  }, [prefs])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (printOpen) {
        if (event.key === 'Escape') setPrintOpen(false)
        return
      }
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        const next = event.key === 'ArrowLeft' ? Math.max(1, month - 1) : Math.min(12, month + 1)
        setMonth(next)
        const parsed = parseIso(selectedIso)
        if (parsed.year !== YEAR || parsed.month !== next) {
          setSelectedIso(isoDate(YEAR, next, 1))
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [printOpen, month, selectedIso])

  const model = useMemo(
    () => buildMonthModel(YEAR, month, prefs.region, prefs.weekStartsOn),
    [month, prefs.region, prefs.weekStartsOn],
  )

  const selected = useMemo(() => {
    const parsed = parseIso(selectedIso)
    const info = getDayInfo(parsed.year, parsed.month, parsed.day)
    const fromGrid = model.weeks.flat().find((cell) => cell.iso === selectedIso)
    if (fromGrid) return fromGrid
    const rebuilt = buildMonthModel(parsed.year === YEAR ? YEAR : parsed.year, parsed.month, prefs.region, prefs.weekStartsOn)
    return (
      rebuilt.weeks.flat().find((cell) => cell.iso === selectedIso) ?? {
        ...info,
        inMonth: parsed.month === month,
        inYear: parsed.year === YEAR,
        kind: 'normal' as const,
        badge: '',
        markLabel: '',
      }
    )
  }, [selectedIso, model, month, prefs.region, prefs.weekStartsOn])

  const headerDay = selected
  const regionMeta = REGIONS.find((item) => item.id === prefs.region) ?? REGIONS[0]

  function updatePrefs(patch: Partial<DisplayPrefs>) {
    setPrefs((current) => ({ ...current, ...patch }))
  }

  function selectCell(cell: DayCell) {
    setSelectedIso(cell.iso)
    if (cell.year === YEAR) setMonth(cell.month)
  }

  function changeMonth(value: number) {
    setMonth(value)
    const parsed = parseIso(selectedIso)
    if (parsed.year !== YEAR || parsed.month !== value) {
      setSelectedIso(isoDate(YEAR, value, 1))
    }
  }

  function goHome() {
    const home = defaultMonth()
    setMonth(home)
    setView('month')
    setSelectedIso(defaultSelectedIso())
  }

  if (printOpen) {
    return (
      <PrintStudio
        prefs={prefs}
        selectedIso={selectedIso}
        todayIso={nowIso}
        onClose={() => setPrintOpen(false)}
        onPrefs={updatePrefs}
      />
    )
  }

  return (
    <div className="app-shell">
      <header className="plaque-header">
        <div className="brand-block">
          <p className="eyebrow">电子日历牌</p>
          <h1>2027</h1>
          <p className="brand-sub">公历 · 农历 · 干支历</p>
        </div>
        <div className="header-meta">
          <p className="ganzhi-line">
            {headerDay.yearGanZhi}年 · {headerDay.monthGanZhi}月 · {headerDay.dayGanZhi}日
          </p>
          <p className="lunar-line">
            {headerDay.lunarFull} · 生肖{headerDay.shengxiao}
            {headerDay.jieqi ? ` · ${headerDay.jieqi}` : ''}
          </p>
          <p className="source-line">{regionMeta.source}</p>
        </div>
        <div className="header-actions">
          <button type="button" className="primary" onClick={() => setPrintOpen(true)}>
            导出 / 打印台历
          </button>
          <button type="button" onClick={() => setView(view === 'month' ? 'year' : 'month')}>
            {view === 'month' ? '全年概览' : '返回月视图'}
          </button>
        </div>
      </header>

      <section className="toolbar">
        <div className="segmented" role="tablist" aria-label="节假日地区">
          {REGIONS.map((region) => (
            <button
              key={region.id}
              type="button"
              className={prefs.region === region.id ? 'is-on' : ''}
              onClick={() => updatePrefs({ region: region.id as HolidayRegion })}
            >
              {region.label}
            </button>
          ))}
        </div>
        <div className="toggle-row">
          <label className="toggle">
            <input
              type="checkbox"
              checked={prefs.showGregorian}
              onChange={(event) => updatePrefs({ showGregorian: event.target.checked })}
            />
            公历
          </label>
          <label className="toggle">
            <input
              type="checkbox"
              checked={prefs.showLunar}
              onChange={(event) => updatePrefs({ showLunar: event.target.checked })}
            />
            农历
          </label>
          <label className="toggle">
            <input
              type="checkbox"
              checked={prefs.showGanzhi}
              onChange={(event) => updatePrefs({ showGanzhi: event.target.checked })}
            />
            干支历
          </label>
          <label className="toggle">
            <input
              type="checkbox"
              checked={prefs.showIsoWeek}
              onChange={(event) => updatePrefs({ showIsoWeek: event.target.checked })}
            />
            ISO 周数
          </label>
          <label className="toggle">
            <input
              type="checkbox"
              checked={prefs.weekStartsOn === 0}
              onChange={(event) => updatePrefs({ weekStartsOn: event.target.checked ? 0 : 1 })}
            />
            周日起始
          </label>
        </div>
      </section>

      {view === 'month' ? (
        <>
          <section className="month-nav">
            <button type="button" onClick={() => changeMonth(Math.max(1, month - 1))} disabled={month === 1}>
              上一月
            </button>
            <div className="month-title">
              <h2>
                {YEAR}年{month}月
              </h2>
              <p>
                {prefs.weekStartsOn === 1 ? '周一起始' : '周日起始'} · 点击日期查看日课
              </p>
            </div>
            <button type="button" onClick={() => changeMonth(Math.min(12, month + 1))} disabled={month === 12}>
              下一月
            </button>
            <button type="button" className="ghost" onClick={goHome}>
              {homeMonthLabel()}
            </button>
          </section>

          <nav className="month-jump" aria-label="月份快速跳转">
            {Array.from({ length: 12 }, (_, index) => {
              const value = index + 1
              return (
                <button
                  key={value}
                  type="button"
                  className={value === month ? 'is-on' : ''}
                  onClick={() => changeMonth(value)}
                >
                  {value}
                </button>
              )
            })}
          </nav>

          <div className="main-layout">
            <section className="calendar-panel">
              <MonthGrid
                model={model}
                prefs={prefs}
                selectedIso={selectedIso}
                todayIso={nowIso}
                onSelect={selectCell}
              />
              <div className="legend">
                <span><b className="badge-rest">休</b> 法定节假日 / 休息日</span>
                {prefs.region === 'cn' ? <span><b className="badge-work">班</b> 调休工作日</span> : null}
                <span><i className="weekend-swatch" /> 周末</span>
                <span><i className="jieqi-swatch" /> 节气 / 节日</span>
              </div>
              <HolidayStrip region={prefs.region} year={YEAR} month={month} />
            </section>
            <DetailCard cell={selected} region={prefs.region} />
          </div>
        </>
      ) : (
        <YearOverview
          prefs={prefs}
          selectedIso={selectedIso}
          todayIso={nowIso}
          onOpenMonth={(value) => {
            setMonth(value)
            setView('month')
          }}
          onSelect={selectCell}
        />
      )}
    </div>
  )
}
