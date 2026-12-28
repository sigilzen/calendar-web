import { useMemo, useState } from 'react'
import {
  FIBONACCI,
  HISTORICAL_TURNING_POINTS,
  addUnit,
  currentYun,
  cycleMatrix,
  sanyuanJiuyun,
  symmetricDate,
  yearTailTag,
  zhouTianTable,
} from '../../lib/hzh/cycles'
import { SourceBadge } from './SourceBadge'
import { TushareYearBanner } from '../TushareYearBanner'

interface ZhouTianPanelProps {
  year: number
}

export function ZhouTianPanel({ year }: ZhouTianPanelProps) {
  const [startYear, setStartYear] = useState(1990)
  const [startMonth, setStartMonth] = useState(12)
  const [fibAnchor, setFibAnchor] = useState('2005-11-01')
  const [fibUnit, setFibUnit] = useState<'day' | 'week' | 'month'>('month')
  const [symA, setSymA] = useState('2005-06-06')
  const [symB, setSymB] = useState('2007-10-16')
  const table = useMemo(() => zhouTianTable(startYear, startMonth), [startYear, startMonth])
  const yun = currentYun(year)
  const tail = yearTailTag(year)

  return (
    <section className="hzh-panel">
      <header className="hzh-panel-head">
        <p className="detail-kicker">页签 · 周天与周期</p>
        <h2>周天公度数与长短周期</h2>
        <p className="hzh-lead">
          作者 2006 年文章：长周期以月为单位，1 个月对应 1 度；默认起点 1990 年 12 月为第 1 个月。
          <SourceBadge kind="author" />
        </p>
      </header>

      <article className="hzh-card">
        <h3>周天计算器</h3>
        <div className="inline-fields">
          <label>起点年
            <input type="number" value={startYear} onChange={(event) => setStartYear(Number(event.target.value) || 1990)} />
          </label>
          <label>起点月
            <input type="number" min={1} max={12} value={startMonth} onChange={(event) => setStartMonth(Math.min(12, Math.max(1, Number(event.target.value) || 1)))} />
          </label>
        </div>
        <div className="degree-ring" aria-hidden="true">
          {table.filter((row) => row.highlight).map((row) => (
            <span key={row.degree} className="degree-chip">{row.degree}° · {row.computed}</span>
          ))}
        </div>
        <div className="table-wrap">
          <table className="hzh-table">
            <thead><tr><th>角度 / 月序</th><th>推算年月</th><th>作者对照</th></tr></thead>
            <tbody>
              {table.map((row) => (
                <tr key={row.degree} className={row.highlight ? 'is-major' : ''}>
                  <td>{row.degree}°</td>
                  <td>{row.computed}</td>
                  <td>{row.authorNote ?? (row.major ? '重要分割点' : '')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>

      <article className="hzh-card">
        <h3>历史拐点对照 <SourceBadge kind="author" /></h3>
        <div className="table-wrap">
          <table className="hzh-table">
            <thead><tr><th>时间</th><th>点位</th><th>说明</th></tr></thead>
            <tbody>
              {HISTORICAL_TURNING_POINTS.map((item) => (
                <tr key={item.date}><td>{item.date}</td><td>{item.value || '—'}</td><td>{item.note}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>

      <article className="hzh-card">
        <h3>{year} 年周期矩阵</h3>
        {tail ? <p>{tail} <SourceBadge kind="author" /></p> : <p>尾数不是 7/8/9，不套用作者尾数年份说法。</p>}
        <ul className="hzh-plain-list">
          {cycleMatrix(year).map((item) => (
            <li key={item.cycle}>{item.cycle} 年周期邻近点：{item.hits.join('、') || '—'}</li>
          ))}
        </ul>
        <p className="hzh-note">5/10/15/30/60 年循环见书1 第九章；具体买卖规则未核实。邻近点按 1990 锚点机械推算。 <SourceBadge kind="program" /></p>
      </article>

      <article className="hzh-card">
        <h3>黄金分割 / 斐波那契 <SourceBadge kind="program" /></h3>
        <p>通用斐波那契序列，作者具体用法未核实。</p>
        <div className="inline-fields">
          <label>锚点
            <input type="date" value={fibAnchor} onChange={(event) => setFibAnchor(event.target.value)} />
          </label>
          <label>单位
            <select value={fibUnit} onChange={(event) => setFibUnit(event.target.value as 'day' | 'week' | 'month')}>
              <option value="day">日</option>
              <option value="week">周</option>
              <option value="month">月</option>
            </select>
          </label>
        </div>
        <div className="tag-row">
          {FIBONACCI.map((n) => (
            <span key={n} className="hzh-tag">{n} → {addUnit(fibAnchor, n, fibUnit)}</span>
          ))}
        </div>
      </article>

      <article className="hzh-card">
        <h3>对称周期 <SourceBadge kind="unverified" /></h3>
        <p>对称周期概念出自书1 第十一章，具体规则未核实。此处只计算 B + (B − A)。</p>
        <div className="inline-fields">
          <label>转折 A <input type="date" value={symA} onChange={(event) => setSymA(event.target.value)} /></label>
          <label>转折 B <input type="date" value={symB} onChange={(event) => setSymB(event.target.value)} /></label>
        </div>
        <p>对称日期：<b>{symmetricDate(symA, symB)}</b></p>
      </article>

      <article className="hzh-card">
        <h3>三元九运</h3>
        <p>
          作者引用：2004–2023 下元八运（土），2024–2043 下元九运（火）。
          <SourceBadge kind="author" />
        </p>
        {yun ? <p>当前所选年 {year} 落在 {yun.yuan}{yun.yun}运（{yun.start}–{yun.end}，{yun.element}）{yun.inferred ? ' · 按 20 年推算' : ''}</p> : null}
        <div className="table-wrap">
          <table className="hzh-table">
            <thead><tr><th>起止</th><th>元运</th><th>五行</th><th>说明</th></tr></thead>
            <tbody>
              {sanyuanJiuyun(1904, 2103).map((item) => (
                <tr key={item.start} className={year >= item.start && year <= item.end ? 'is-major' : ''}>
                  <td>{item.start}–{item.end}</td>
                  <td>{item.yuan}{item.yun}运</td>
                  <td>{item.element}</td>
                  <td>{item.inferred ? '按 20 年推算' : '与作者所述区间衔接'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
      <TushareYearBanner year={year} compact />
    </section>
  )
}
