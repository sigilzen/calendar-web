import { useMemo, useState } from 'react'
import { YEAR_HEXAGRAM_EXAMPLES } from '../../lib/hzh/authorCases'
import {
  BAGUA_STAGES,
  UNVERIFIED_TOPICS,
  expandLevels,
  loadCustomDates,
  loadMonthStages,
  loadYearHexagram,
  saveCustomDates,
  saveMonthStages,
  saveYearHexagram,
  splitLevels,
} from '../../lib/hzh/bagua'
import {
  QUICK_CHONG,
  QUICK_HAI,
  QUICK_LIUHE,
  QUICK_PO,
  QUICK_STEM_HE,
  QUICK_XING,
} from '../../lib/hzh/relations'
import { SourceBadge } from './SourceBadge'
import { TushareYearBanner } from '../TushareYearBanner'

interface BaguaPanelProps {
  year: number
}

export function BaguaPanel({ year }: BaguaPanelProps) {
  const [low, setLow] = useState(2700)
  const [high, setHigh] = useState(3700)
  const [stages, setStages] = useState<Record<string, string>>(() => loadMonthStages(year))
  const [customDates, setCustomDates] = useState(() => loadCustomDates())
  const [hexagram, setHexagram] = useState(() => loadYearHexagram(year))
  const eighths = useMemo(() => splitLevels(low, high, 8), [low, high])
  const expanded = useMemo(() => expandLevels(low, high), [low, high])
  const example = YEAR_HEXAGRAM_EXAMPLES.find((item) => item.year === year)

  function updateStage(month: number, gua: string) {
    const next = { ...stages, [String(month)]: gua }
    setStages(next)
    saveMonthStages(year, next)
  }

  return (
    <section className="hzh-panel">
      <header className="hzh-panel-head">
        <p className="detail-kicker">页签 · 八卦时空律</p>
        <h2>八卦八阶段与空间分割</h2>
        <p className="hzh-lead">阶段名称与买卖原则类别来自目录标题；具体买卖条件未取得。 <SourceBadge kind="bibliography" /></p>
      </header>

      <article className="hzh-card">
        <h3>八卦八阶段</h3>
        <div className="bagua-ring">
          {BAGUA_STAGES.map((item) => (
            <div key={item.gua} className={`bagua-cell role-${item.role}`}>
              <b>{item.gua}</b>
              <span>{item.name}</span>
              <small>{item.stage}</small>
              <em>{item.principle}</em>
            </div>
          ))}
        </div>
        <p className="hzh-note">坤→离→震→乾→兑→坎为升跌主序；艮为整理、巽为短线。作者 2017 年称走势常呈 8 浪升跌。 <SourceBadge kind="author" /></p>
      </article>

      <article className="hzh-card">
        <h3>{year} 年各月阶段标注（本机保存）</h3>
        <div className="month-stage-grid">
          {Array.from({ length: 12 }, (_, index) => {
            const month = index + 1
            return (
              <label key={month}>
                {month}月
                <select value={stages[String(month)] ?? ''} onChange={(event) => updateStage(month, event.target.value)}>
                  <option value="">未标注</option>
                  {BAGUA_STAGES.map((item) => <option key={item.gua} value={item.gua}>{item.gua} · {item.stage}</option>)}
                </select>
              </label>
            )
          })}
        </div>
      </article>

      <article className="hzh-card">
        <h3>空间分割计算器</h3>
        <p>二分、三分、四分、八等分按高低点等距计算。 <SourceBadge kind="bibliography" /></p>
        <div className="inline-fields">
          <label>低点 L <input type="number" value={low} onChange={(event) => setLow(Number(event.target.value))} /></label>
          <label>高点 H <input type="number" value={high} onChange={(event) => setHigh(Number(event.target.value))} /></label>
        </div>
        <div className="split-grid">
          {[2, 3, 4, 8].map((parts) => (
            <div key={parts}>
              <b>{parts} 等分</b>
              <p>{splitLevels(low, high, parts).join(' · ')}</p>
            </div>
          ))}
        </div>
        <p>八等分位：{eighths.join(' · ')}</p>
        <p>向上扩展：{expanded.up.join(' · ')}</p>
        <p>向下扩展：{expanded.down.join(' · ')}</p>
        <p className="hzh-note">扩展法按 (H−L)/8 递增，属通用等分扩展；原书“八卦空间扩展法”具体规则未核实。 <SourceBadge kind="unverified" /></p>
      </article>

      <article className="hzh-card">
        <h3>干支合克速查 <SourceBadge kind="tradition" /></h3>
        <p>天干五合：{QUICK_STEM_HE.join('、')}</p>
        <p>地支六合：{QUICK_LIUHE.join('、')}</p>
        <p>六冲：{QUICK_CHONG.join('、')}</p>
        <p>相刑：{QUICK_XING.join('、')}</p>
        <p>相害：{QUICK_HAI.join('、')}</p>
        <p>相破：{QUICK_PO.join('、')}</p>
      </article>

      <article className="hzh-card">
        <h3>值年卦</h3>
        {example ? <p>{example.year}：{example.name}。{example.note} <SourceBadge kind="author" /></p> : <p>该年无作者给出的值年卦例子，不自动推算。</p>}
        <label className="record-block">自行记录值年卦
          <input
            value={hexagram}
            onChange={(event) => {
              setHexagram(event.target.value)
              saveYearHexagram(year, event.target.value)
            }}
          />
        </label>
      </article>

      <article className="hzh-card">
        <h3>用户自定义关注日期</h3>
        <p>八卦日期等定义未核实。此处只保存你自己的规则说明，不把它写成原书公式。</p>
        <textarea
          rows={3}
          value={customDates}
          onChange={(event) => {
            setCustomDates(event.target.value)
            saveCustomDates(event.target.value)
          }}
        />
      </article>

      <article className="hzh-card">
        <h3>原书目录条目（公式未公开 / 未核实）</h3>
        <div className="unverified-grid">
          {UNVERIFIED_TOPICS.map((item) => (
            <div key={item.title} className="unverified-card">
              <b>{item.title}</b>
              <p>{item.detail}</p>
              <SourceBadge kind="unverified" />
            </div>
          ))}
        </div>
      </article>
      <TushareYearBanner year={year} compact />
    </section>
  )
}
