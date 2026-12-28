import { useEffect, useMemo, useRef, useState } from 'react'
import { buildMonthModel } from '../lib/calendar'
import { downloadStandaloneHtml, type PrintOrientation } from '../lib/exportHtml'
import { getLichunBaZi } from '../lib/lichun'
import type { DisplayPrefs } from '../lib/prefs'
import { HolidayStrip } from './HolidayStrip'
import { MonthGanzhiLabel } from './MonthGanzhiLabel'
import { MonthGrid } from './MonthGrid'

interface PrintStudioProps {
  year: number
  prefs: DisplayPrefs
  selectedIso: string
  todayIso: string
  onClose: () => void
  onPrefs: (patch: Partial<DisplayPrefs>) => void
}

const SHEETS: Array<[number, number]> = [
  [1, 2],
  [3, 4],
  [5, 6],
  [7, 8],
  [9, 10],
  [11, 12],
]

export function PrintStudio({
  year,
  prefs,
  selectedIso,
  todayIso,
  onClose,
  onPrefs,
}: PrintStudioProps) {
  const [orientation, setOrientation] = useState<PrintOrientation>('landscape')
  const [invertTop, setInvertTop] = useState(false)
  const [inkSaver, setInkSaver] = useState(false)
  const [scale, setScale] = useState(1)
  const stageRef = useRef<HTMLDivElement>(null)
  const lichun = useMemo(() => getLichunBaZi(year), [year])

  useEffect(() => {
    document.body.classList.add('print-desk')
    document.body.classList.toggle('print-portrait', orientation === 'portrait')
    document.body.classList.toggle('print-landscape', orientation === 'landscape')
    document.body.classList.toggle('ink-saver', inkSaver)
    const style = document.createElement('style')
    style.id = 'print-page-size'
    style.textContent = `@page { size: A4 ${orientation}; margin: 0; }`
    document.head.appendChild(style)
    return () => {
      document.body.classList.remove('print-desk', 'print-portrait', 'print-landscape', 'ink-saver')
      style.remove()
    }
  }, [orientation, inkSaver])

  useEffect(() => {
    const update = () => {
      const width = stageRef.current?.clientWidth ?? window.innerWidth
      const sheetPx = orientation === 'landscape' ? 1122.52 : 793.7
      setScale(Math.min(1, Math.max(0.28, (width - 24) / sheetPx)))
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [orientation])

  const models = useMemo(() => {
    return SHEETS.map(([left, right]) => [
      buildMonthModel(year, left, prefs.region, prefs.weekStartsOn),
      buildMonthModel(year, right, prefs.region, prefs.weekStartsOn),
    ] as const)
  }, [year, prefs.region, prefs.weekStartsOn])

  return (
    <div className={`print-studio ${inkSaver ? 'ink-saver' : ''}`}>
      <div className="print-toolbar no-print">
        <div>
          <p className="eyebrow">A4 对折台历</p>
          <h2>{year} 电子日历牌 · 导出 / 打印台历</h2>
          <p className="print-help">
            每页恰好两个月份，共 6 张 A4。打印时请选择 A4、边距无、并开启背景图形。
            {lichun.headerLabel} · {lichun.yearPillar} {lichun.monthPillar} {lichun.dayPillar} {lichun.hourPillar}
          </p>
        </div>
        <div className="print-actions">
          <div className="segmented">
            <button
              type="button"
              className={orientation === 'landscape' ? 'is-on' : ''}
              onClick={() => setOrientation('landscape')}
            >
              A4 横向左右双月
            </button>
            <button
              type="button"
              className={orientation === 'portrait' ? 'is-on' : ''}
              onClick={() => setOrientation('portrait')}
            >
              A4 纵向双月
            </button>
          </div>
          {orientation === 'portrait' ? (
            <label className="toggle">
              <input
                type="checkbox"
                checked={invertTop}
                onChange={(event) => setInvertTop(event.target.checked)}
              />
              上半页 180° 倒置
            </label>
          ) : null}
          <label className="toggle">
            <input
              type="checkbox"
              checked={inkSaver}
              onChange={(event) => setInkSaver(event.target.checked)}
            />
            省墨黑白模式
          </label>
          <label className="toggle">
            <input
              type="checkbox"
              checked={prefs.showFold}
              onChange={(event) => onPrefs({ showFold: event.target.checked })}
            />
            折痕线
          </label>
          <button type="button" className="primary" onClick={() => window.print()}>
            打印 / 另存为 PDF
          </button>
          <button
            type="button"
            onClick={() =>
              downloadStandaloneHtml({
                ...prefs,
                year,
                orientation,
                invertTop,
                inkSaver,
              })
            }
          >
            导出独立 HTML
          </button>
          <button type="button" onClick={onClose}>
            返回月视图
          </button>
        </div>
      </div>

      <div className="print-stage" ref={stageRef}>
        {models.map(([left, right], index) => (
          <div
            key={`${year}-${left.month}-${right.month}`}
            className="sheet-frame"
            style={{
              width: `${(orientation === 'landscape' ? 297 : 210) * scale}mm`,
              height: `${(orientation === 'landscape' ? 210 : 297) * scale}mm`,
            }}
          >
          <article
            className={[
              'sheet',
              orientation,
              invertTop && orientation === 'portrait' ? 'invert-top' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            style={{ transform: `scale(${scale})` }}
          >
            {prefs.showFold ? (
              <div className={`fold ${orientation === 'portrait' ? 'fold-h' : 'fold-v'}`}>
                <span>对折线 / Fold</span>
              </div>
            ) : null}
            {[left, right].map((model, halfIndex) => (
              <section
                key={model.month}
                className={`half ${halfIndex === 0 ? 'half-a' : 'half-b'}`}
              >
                <header className="print-month-head">
                  <h3>
                    {year}年{model.month}月
                    <MonthGanzhiLabel segments={model.solarMonths} compact />
                  </h3>
                  <p>第 {index + 1} 张 · {halfIndex === 0 ? '左/上' : '右/下'}页</p>
                </header>
                <MonthGrid
                  model={model}
                  prefs={prefs}
                  selectedIso={selectedIso}
                  todayIso={todayIso}
                  variant="print"
                />
                <HolidayStrip
                  region={prefs.region}
                  year={year}
                  month={model.month}
                  compact
                />
              </section>
            ))}
          </article>
          </div>
        ))}
      </div>
    </div>
  )
}
