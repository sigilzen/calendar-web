import { useMemo, useState } from 'react'
import { AUTHOR_TURNING_MONTHS } from '../../lib/hzh/authorCases'
import {
  jieMonthsOfYear,
  seasonsOfYear,
  sixtyDayWindows,
  solarTermsOfYear,
  windowAround,
} from '../../lib/hzh/solarTerms'
import { SourceBadge } from './SourceBadge'

interface SolarTermsPanelProps {
  year: number
}

export function SolarTermsPanel({ year }: SolarTermsPanelProps) {
  const terms = useMemo(() => solarTermsOfYear(year), [year])
  const months = useMemo(() => jieMonthsOfYear(year), [year])
  const [windowDays, setWindowDays] = useState(3)
  const [anchor, setAnchor] = useState(`${year}-03-08`)
  const windows = useMemo(() => sixtyDayWindows(anchor, 6), [anchor])
  const turning = AUTHOR_TURNING_MONTHS.filter((item) => item.year === year)

  return (
    <section className="hzh-panel">
      <header className="hzh-panel-head">
        <p className="detail-kicker">页签 · 节气节律</p>
        <h2>{year} 二十四节气</h2>
        <p className="hzh-lead">
          交节时刻由 lunar-javascript 现场计算。八大节令高亮。日历页本身不加节气变盘窗标记，以免改动原有月历外观。
        </p>
      </header>

      <article className="hzh-card">
        <h3>作者与书目要点</h3>
        <p>A 股在 24 节气时点往往会形成阶段性转折，春分、立夏、夏至、立秋、秋分、立冬、冬至、立春更常被作者称为重要转折点。 <SourceBadge kind="author" /></p>
        <p>小暑、大暑为“情绪中暑”的节气；小寒、大寒为“形成大底”的节气。此据章节标题，统计数字未取得。 <SourceBadge kind="bibliography" /></p>
        <p>书中称每年 5 月或 6 月形成转折，1 月时段有反转现象。 <SourceBadge kind="bibliography" /></p>
        {turning.length ? (
          <p>作者已公布的 {year} 年转折月份：{turning.map((item) => `${item.month}月`).join('、')}。完整 7-5 节列表未取得。 <SourceBadge kind="author" /></p>
        ) : null}
      </article>

      <article className="hzh-card">
        <div className="turning-head">
          <h3>节气时刻与变盘窗</h3>
          <label>前后天数
            <input type="number" min={1} max={10} value={windowDays} onChange={(event) => setWindowDays(Number(event.target.value) || 3)} />
          </label>
        </div>
        <div className="table-wrap">
          <table className="hzh-table">
            <thead>
              <tr><th>节气</th><th>交节</th><th>标记</th><th>前后 {windowDays} 天</th></tr>
            </thead>
            <tbody>
              {terms.map((item) => {
                const win = item.iso ? windowAround(item.iso, windowDays) : null
                return (
                  <tr key={item.name} className={item.major ? 'is-major' : ''}>
                    <td>{item.name}</td>
                    <td>{item.stamp || '—'}</td>
                    <td>
                      {item.major ? '八大节令 ' : ''}
                      {item.heat ? '冲顶类节气 ' : ''}
                      {item.cold ? '大底类节气' : ''}
                    </td>
                    <td>{win ? `${win.start} ～ ${win.end}` : '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </article>

      <article className="hzh-card">
        <h3>四季分段 <SourceBadge kind="bibliography" /></h3>
        <div className="season-grid">
          {seasonsOfYear(year).map((item) => (
            <div key={item.name} className="season-card">
              <b>{item.name}</b>
              <span>{item.range}</span>
              <small>{item.titleNote}</small>
            </div>
          ))}
        </div>
      </article>

      <article className="hzh-card">
        <h3>十二节令月干支</h3>
        <div className="table-wrap">
          <table className="hzh-table">
            <thead>
              <tr><th>节</th><th>交节</th><th>月柱</th><th>与年支</th></tr>
            </thead>
            <tbody>
              {months.map((item) => (
                <tr key={item.jie}>
                  <td>{item.jie}</td>
                  <td>{item.stamp}</td>
                  <td>{item.monthPillar} · {item.element}</td>
                  <td>{item.vsYear.join('、') || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>

      <article className="hzh-card">
        <h3>60 日周期参考 <SourceBadge kind="program" /></h3>
        <p>作者提到 60 日自然周期波动时窗，起算锚点未核实。请自行指定锚点日期。</p>
        <label className="record-block">锚点日期
          <input type="date" value={anchor} onChange={(event) => setAnchor(event.target.value)} />
        </label>
        <div className="table-wrap">
          <table className="hzh-table">
            <thead><tr><th>时窗日</th><th>最近节气</th></tr></thead>
            <tbody>
              {windows.map((item) => (
                <tr key={item.iso}><td>{item.iso}</td><td>{item.nearestTerm}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
    </section>
  )
}
