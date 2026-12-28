import { useEffect, useMemo, useState } from 'react'
import { DetailCard } from './components/DetailCard'
import { HolidayStrip } from './components/HolidayStrip'
import { BaguaPanel } from './components/hzh/BaguaPanel'
import { LichunForecastPanel } from './components/hzh/LichunForecastPanel'
import { SolarTermsPanel } from './components/hzh/SolarTermsPanel'
import { TabNav } from './components/hzh/TabNav'
import { YearGanZhiPanel } from './components/hzh/YearGanZhiPanel'
import { ZhouTianPanel } from './components/hzh/ZhouTianPanel'
import { ZhiNianGuaPanel } from './components/hzh/ZhiNianGuaPanel'
import { TushareHeaderButton, TushareModal } from './components/TushareModal'
import { TushareProvider } from './context/TushareContext'
import { LichunBanner } from './components/LichunBanner'
import { MonthGanzhiLabel } from './components/MonthGanzhiLabel'
import { MonthGrid } from './components/MonthGrid'
import { PrintStudio } from './components/PrintStudio'
import { YearOverview } from './components/YearOverview'
import { YearSelector } from './components/YearSelector'
import {
  buildMonthModel,
  daysInMonth,
  defaultMonth,
  defaultSelectedIso,
  getDayInfo,
  homeMonthLabel,
  parseIso,
  type DayCell,
} from './lib/calendar'
import { REGIONS, hasOfficialCnSchedule, isoDate, regionSource, type HolidayRegion } from './lib/holidays'
import { getLichunBaZi } from './lib/lichun'
import { loadPrefs, savePrefs, type DisplayPrefs } from './lib/prefs'
import { DISCLAIMER } from './lib/hzh/sources'
import type { AppTabId } from './lib/hzh/tabs'
import { FEATURED_YEAR, clampYear } from './lib/year'
import './index.css'
import './hzh.css'

const TAB_KEY = 'calendar-web:hzh:active-tab:v1'

function loadTab(): AppTabId {
  try {
    const raw = localStorage.getItem(TAB_KEY)
    if (raw === 'year' || raw === 'lichun' || raw === 'jieqi' || raw === 'cycle' || raw === 'bagua' || raw === 'zhinian' || raw === 'calendar') {
      return raw
    }
  } catch {
    /* ignore */
  }
  return 'calendar'
}

function todayIso(now = new Date()): string {
  return isoDate(now.getFullYear(), now.getMonth() + 1, now.getDate())
}

interface AppContentProps {
  onYearChange: (year: number) => void
}

function AppContent({ onYearChange }: AppContentProps) {
  const [prefs, setPrefs] = useState<DisplayPrefs>(() => loadPrefs())
  const year = prefs.year
  const [month, setMonth] = useState(() => defaultMonth(loadPrefs().year))
  const [selectedIso, setSelectedIso] = useState(() => defaultSelectedIso(loadPrefs().year))
  const [view, setView] = useState<'month' | 'year'>('month')
  const [printOpen, setPrintOpen] = useState(false)
  const [tab, setTab] = useState<AppTabId>(() => loadTab())
  const nowIso = todayIso()
  const lichun = useMemo(() => getLichunBaZi(year), [year])

  useEffect(() => {
    localStorage.setItem(TAB_KEY, tab)
  }, [tab])

  useEffect(() => {
    savePrefs(prefs)
  }, [prefs])

  useEffect(() => {
    onYearChange(year)
  }, [year, onYearChange])

  useEffect(() => {
    document.title = tab === 'calendar' ? `${year} 电子日历牌` : `${year} · 黄智华节律研究`
  }, [year, tab])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (printOpen) {
        if (event.key === 'Escape') setPrintOpen(false)
        return
      }
      if (tab !== 'calendar') return
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        const next = event.key === 'ArrowLeft' ? Math.max(1, month - 1) : Math.min(12, month + 1)
        setMonth(next)
        const parsed = parseIso(selectedIso)
        if (parsed.year !== year || parsed.month !== next) {
          setSelectedIso(isoDate(year, next, 1))
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [printOpen, month, selectedIso, year, tab])

  const model = useMemo(
    () => buildMonthModel(year, month, prefs.region, prefs.weekStartsOn),
    [year, month, prefs.region, prefs.weekStartsOn],
  )

  const selected = useMemo(() => {
    const parsed = parseIso(selectedIso)
    const info = getDayInfo(parsed.year, parsed.month, parsed.day)
    const fromGrid = model.weeks.flat().find((cell) => cell.iso === selectedIso)
    if (fromGrid) return fromGrid
    const rebuilt = buildMonthModel(parsed.year, parsed.month, prefs.region, prefs.weekStartsOn)
    return (
      rebuilt.weeks.flat().find((cell) => cell.iso === selectedIso) ?? {
        ...info,
        inMonth: parsed.month === month,
        inYear: parsed.year === year,
        kind: 'normal' as const,
        badge: '',
        markLabel: '',
      }
    )
  }, [selectedIso, model, month, year, prefs.region, prefs.weekStartsOn])

  const headerDay = selected
  const regionMeta = REGIONS.find((item) => item.id === prefs.region) ?? REGIONS[0]
  const sourceLine = regionSource(prefs.region, year)

  function updatePrefs(patch: Partial<DisplayPrefs>) {
    setPrefs((current) => ({ ...current, ...patch }))
  }

  function applyYear(nextYear: number, nextMonth = month, nextIso?: string) {
    const clamped = clampYear(nextYear)
    const safeMonth = Math.min(12, Math.max(1, nextMonth))
    const parsed = nextIso ? parseIso(nextIso) : parseIso(selectedIso)
    const day = Math.min(parsed.day || 1, daysInMonth(clamped, safeMonth))
    updatePrefs({ year: clamped })
    setMonth(safeMonth)
    setSelectedIso(nextIso && parseIso(nextIso).year === clamped ? nextIso : isoDate(clamped, safeMonth, day))
  }

  function selectCell(cell: DayCell) {
    setSelectedIso(cell.iso)
    if (cell.year !== year) {
      updatePrefs({ year: clampYear(cell.year) })
    }
    if (cell.inMonth || cell.year === year) setMonth(cell.month)
  }

  function changeMonth(value: number) {
    setMonth(value)
    const parsed = parseIso(selectedIso)
    if (parsed.year !== year || parsed.month !== value) {
      setSelectedIso(isoDate(year, value, 1))
    }
  }

  function goHome() {
    const now = new Date()
    if (now.getFullYear() === year) {
      setMonth(now.getMonth() + 1)
      setView('month')
      setSelectedIso(todayIso(now))
      return
    }
    setMonth(1)
    setView('month')
    setSelectedIso(isoDate(year, 1, 1))
  }

  function goToday() {
    const now = new Date()
    const currentYear = clampYear(now.getFullYear())
    applyYear(currentYear, now.getMonth() + 1, todayIso(now))
    setView('month')
  }

  function goFeaturedYear() {
    applyYear(FEATURED_YEAR, month)
    setView('month')
  }

  if (printOpen) {
    return (
      <PrintStudio
        year={year}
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
        <div className="plaque-topbar">
          <div className="plaque-identity">
            <div className="brand-block">
              <h1>
                <span className="brand-year">{year}</span>
                <span className="brand-title">电子日历牌</span>
              </h1>
              <p className="brand-sub">公历 · 农历 · 干支历</p>
              <p className="lichun-year-line">{lichun.headerLabel}</p>
            </div>
            <YearSelector
              year={year}
              onYear={(next) => applyYear(next)}
              onToday={goToday}
              onFeaturedYear={goFeaturedYear}
            />
          </div>
          <LichunBanner info={lichun} />
        </div>
        <div className="header-subrow">
          <div className="header-meta">
            <p className="ganzhi-line">
              {headerDay.yearGanZhi}年 · {headerDay.monthGanZhi}月 · {headerDay.dayGanZhi}日
            </p>
            <p className="lunar-line">
              {headerDay.lunarFull} · 生肖{headerDay.shengxiao}
              {headerDay.jieqi ? ` · ${headerDay.jieqi}` : ''}
            </p>
            <p className="source-line">{sourceLine || regionMeta.source}</p>
          </div>
          <div className="header-actions">
            <TushareHeaderButton />
            {tab === 'calendar' ? (
              <>
                <button type="button" className="primary" onClick={() => setPrintOpen(true)}>
                  导出 / 打印台历
                </button>
                <button type="button" onClick={() => setView(view === 'month' ? 'year' : 'month')}>
                  {view === 'month' ? '全年概览' : '返回月视图'}
                </button>
              </>
            ) : (
              <p className="hzh-header-note">研究页签与日历共用年份（1900–2100）</p>
            )}
          </div>
        </div>
      </header>

      <TabNav active={tab} onChange={setTab} />

      {tab !== 'calendar' ? (
        <p className="hzh-disclaimer-banner">{DISCLAIMER}</p>
      ) : null}

      {tab === 'year' ? <YearGanZhiPanel year={year} onYear={(next) => applyYear(next)} /> : null}
      {tab === 'lichun' ? <LichunForecastPanel key={year} year={year} onYear={(next) => applyYear(next)} /> : null}
      {tab === 'jieqi' ? <SolarTermsPanel key={year} year={year} /> : null}
      {tab === 'cycle' ? <ZhouTianPanel key={year} year={year} /> : null}
      {tab === 'bagua' ? <BaguaPanel key={year} year={year} /> : null}
      {tab === 'zhinian' ? (
        <ZhiNianGuaPanel
          year={year}
          onYear={(next) => applyYear(next)}
          onOpenLichun={() => setTab('lichun')}
        />
      ) : null}

      {tab === 'calendar' ? (
      <>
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
              <div className="month-title-row">
                <h2>
                  {year}年{month}月
                </h2>
                <MonthGanzhiLabel segments={model.solarMonths} />
              </div>
              <p>
                {prefs.weekStartsOn === 1 ? '周一起始' : '周日起始'} · 点击日期查看日课
              </p>
            </div>
            <button type="button" onClick={() => changeMonth(Math.min(12, month + 1))} disabled={month === 12}>
              下一月
            </button>
            <button type="button" className="ghost" onClick={goHome}>
              {homeMonthLabel(year)}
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
              <div className="calendar-extras">
                <div className="legend">
                  <span><b className="badge-rest">休</b> 法定节假日 / 休息日</span>
                  {prefs.region === 'cn' && hasOfficialCnSchedule(year) ? (
                    <span><b className="badge-work">班</b> 调休工作日</span>
                  ) : null}
                  <span><i className="weekend-swatch" /> 周末</span>
                  <span><i className="jieqi-swatch" /> 节气 / 节日</span>
                  <span><i className="lichun-swatch" /> 立春换年</span>
                  <span><i className="tkdc-swatch" /> 日柱天克地冲</span>
                </div>
                {prefs.region === 'cn' && !hasOfficialCnSchedule(year) ? (
                  <p className="holiday-note">已公布国务院放假安排的年份（如 2027）会显示调休补班；其他年份只标注法定节日本身。</p>
                ) : null}
                <HolidayStrip region={prefs.region} year={year} month={month} />
              </div>
            </section>
            <DetailCard cell={selected} region={prefs.region} />
          </div>
        </>
      ) : (
        <YearOverview
          year={year}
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
      </>
      ) : null}

      <footer className="hzh-disclaimer-footer">{DISCLAIMER}</footer>
      <TushareModal />
    </div>
  )
}

export default function App() {
  const [year, setYear] = useState(() => loadPrefs().year)
  return (
    <TushareProvider year={year}>
      <AppContent onYearChange={setYear} />
    </TushareProvider>
  )
}
