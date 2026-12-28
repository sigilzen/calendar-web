import { useMemo, useState } from 'react'
import { getLichunChart, nightZiLichunYears } from '../../lib/hzh/pillars'
import { buildForecast } from '../../lib/hzh/forecast'
import { ELEMENTS } from '../../lib/hzh/wuxing'
import { PROGRAM_NOTE } from '../../lib/hzh/sources'
import { AnnualRecordForm } from './AnnualRecordForm'
import { SourceBadge } from './SourceBadge'
import { TushareYearBanner } from '../TushareYearBanner'

interface LichunForecastPanelProps {
  year: number
  onYear: (year: number) => void
}

const NIGHT_ZI_YEARS = nightZiLichunYears()

function BarRow({ label, counts }: { label: string; counts: Record<string, number> }) {
  const max = Math.max(1, ...ELEMENTS.map((element) => counts[element] ?? 0))
  return (
    <div className="wuxing-bars">
      <p>{label}</p>
      {ELEMENTS.map((element) => (
        <div key={element} className="wuxing-bar-row">
          <span>{element}</span>
          <i style={{ width: `${((counts[element] ?? 0) / max) * 100}%` }} />
          <b>{counts[element] ?? 0}</b>
        </div>
      ))}
    </div>
  )
}

export function LichunForecastPanel({ year, onYear }: LichunForecastPanelProps) {
  const defaultChart = useMemo(() => getLichunChart(year), [year])
  const [ziHourChangesDay, setZiHourChangesDay] = useState(false)
  const forecast = useMemo(() => buildForecast(year, ziHourChangesDay), [year, ziHourChangesDay])
  const altChart = defaultChart.nightZi ? getLichunChart(year, true) : null

  return (
    <section className="hzh-panel">
      <header className="hzh-panel-head">
        <p className="detail-kicker">页签 · 立春年运</p>
        <h2>{year} 立春四柱全年推演</h2>
        <p className="hzh-lead">{PROGRAM_NOTE} <SourceBadge kind="program" /></p>
      </header>

      {defaultChart.nightZi ? (
        <div className="hzh-alert">
          <p>本年立春落在 23:00–24:00，属夜子时，日柱可能按次日计算。默认与现有日历一致（0 点换日）。</p>
          <label className="toggle">
            <input
              type="checkbox"
              checked={ziHourChangesDay}
              onChange={(event) => setZiHourChangesDay(event.target.checked)}
            />
            夜子时按次日换日柱
          </label>
          <p>
            默认：{defaultChart.yearPillar} {defaultChart.monthPillar} {defaultChart.dayPillar} {defaultChart.hourPillar}
            {altChart ? ` ／ 夜子时换日：${altChart.yearPillar} ${altChart.monthPillar} ${altChart.dayPillar} ${altChart.hourPillar}` : ''}
          </p>
          {year === 2017 ? (
            <p>作者原文写日柱为壬戌。默认库计算为辛酉。原因推测为夜子时换日，未能证实。 <SourceBadge kind="author" /></p>
          ) : null}
        </div>
      ) : (
        <p className="hzh-note">1900–2100 年立春落在夜子时的年份：{NIGHT_ZI_YEARS.join('、')}。</p>
      )}

      <div className="hzh-grid-2">
        <article className="hzh-card">
          <h3>立春四柱</h3>
          <p>{forecast.chart.stamp}（北京时间）</p>
          <div className="pillar-row">
            {forecast.chart.pillars.map((pillar) => (
              <div key={pillar.label} className="pillar-mini">
                <span>{pillar.label}柱</span>
                <b>{pillar.pillar}</b>
                <small>藏 {pillar.hidden.join('')}</small>
                <small>{pillar.nayin}</small>
              </div>
            ))}
          </div>
        </article>
        <article className="hzh-card">
          <h3>日主与财星 <SourceBadge kind="program" /></h3>
          <dl className="hzh-dl">
            <div><dt>日主</dt><dd>{forecast.dayMaster}{forecast.dayElement} · {forecast.deLing ? '得令' : '失令'} · {forecast.strength}</dd></div>
            <div><dt>生扶 / 克泄耗</dt><dd>{forecast.support} / {forecast.drain}</dd></div>
            <div><dt>财星</dt><dd>{forecast.wealthElement} · {forecast.wealthVisible ? '透干' : '未透干'} · {forecast.wealthRooted ? '有根' : '根气不显'}</dd></div>
          </dl>
          <p className="hzh-note">{forecast.strengthRule}</p>
        </article>
      </div>

      <article className="hzh-card">
        <h3>五行分布</h3>
        <div className="hzh-grid-2">
          <BarRow label="不含藏干（8 字）" counts={forecast.countsPlain} />
          <BarRow label="含藏干" counts={forecast.countsHidden} />
        </div>
      </article>

      <article className="hzh-card">
        <h3>十神（以日主为准） <SourceBadge kind="tradition" /></h3>
        <div className="tag-row">
          {forecast.tenGods.map((item) => (
            <span key={item.position} className="hzh-tag">{item.position}{item.stem} · {item.god}</span>
          ))}
        </div>
      </article>

      <article className="hzh-card">
        <h3>合冲刑害与格局标签</h3>
        <div className="tag-row">
          {forecast.tags.map((tag) => <span key={tag} className="hzh-tag is-strong">{tag}</span>)}
        </div>
        {forecast.interactions.length ? (
          <ul className="hzh-plain-list">
            {forecast.interactions.map((item) => <li key={item}>{item}</li>)}
          </ul>
        ) : <p>四柱之间未见列出的合冲刑害。</p>}
        <p className="hzh-note">冲刑害在此只标为波动/转折窗口，不给出涨跌方向。作者亦称格局极旺时冲克反而可能是好事。 <SourceBadge kind="author" /></p>
      </article>

      <article className="hzh-card">
        <h3>十二节令月</h3>
        <div className="table-wrap">
          <table className="hzh-table">
            <thead>
              <tr><th>节</th><th>交节</th><th>月柱</th><th>月支五行</th><th>与年支</th></tr>
            </thead>
            <tbody>
              {forecast.months.map((item) => (
                <tr key={item.jie} className={item.riskMonth ? 'is-risk' : ''}>
                  <td>{item.jie}{item.riskMonth ? ' · 风险提示月' : ''}</td>
                  <td>{item.stamp}</td>
                  <td>{item.monthPillar}</td>
                  <td>{item.monthElement}</td>
                  <td>{item.vsYear.join('、') || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>

      <article className="hzh-card">
        <h3>文字推演</h3>
        <p>{forecast.narrative}</p>
        <p>{forecast.industryHint}</p>
        <SourceBadge kind="program" />
      </article>

      {forecast.analysis.authorCase ? (
        <article className="hzh-card">
          <h3>作者原文 <SourceBadge kind="author" /></h3>
          <p>{forecast.analysis.authorCase.summary}</p>
          <a href={forecast.analysis.authorCase.sourceUrl} target="_blank" rel="noreferrer">{forecast.analysis.authorCase.sourceLabel}</a>
        </article>
      ) : null}

      <TushareYearBanner year={year} showMonthly title={`当年股市实际走势 · Tushare 实盘 · ${year}`} />

      <AnnualRecordForm year={year} onYear={onYear} />
    </section>
  )
}
