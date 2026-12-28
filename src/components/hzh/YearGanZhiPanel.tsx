import { analyzeYear, fireSummaryLabel } from '../../lib/hzh/yearAnalysis'
import { INDUSTRY_BY_ELEMENT, INDUSTRY_NOTES } from '../../lib/hzh/wuxing'
import { SourceBadge } from './SourceBadge'
import { GanZhiMarketCompare } from '../TushareMarketBlocks'

interface YearGanZhiPanelProps {
  year: number
  onYear: (year: number) => void
}

export function YearGanZhiPanel({ year, onYear }: YearGanZhiPanelProps) {
  const analysis = analyzeYear(year)
  const arrow =
    analysis.relationKey === '比和' ? '＝'
      : analysis.relationKey === 'A生B' ? '→'
        : analysis.relationKey === 'B生A' ? '←'
          : analysis.relationKey === 'A克B' ? '克→'
            : '←克'

  return (
    <section className="hzh-panel">
      <header className="hzh-panel-head">
        <p className="detail-kicker">页签 · 年干支五行</p>
        <h2>{year} · {analysis.yearPillar}年</h2>
        <p className="hzh-lead">
          年柱取该年立春交节后的干支，与现有日历立春换年一致。
          <SourceBadge kind="tradition" />
        </p>
      </header>

      <div className="hzh-grid-2">
        <article className="hzh-card">
          <h3>年柱卡片</h3>
          <dl className="hzh-dl">
            <div><dt>年干</dt><dd>{analysis.stem} · {analysis.stemElement} · {analysis.stemYinYang}</dd></div>
            <div><dt>年支</dt><dd>{analysis.branch} · {analysis.branchElement} · 生肖{analysis.animal}</dd></div>
            <div><dt>藏干</dt><dd>{analysis.hidden.join('、')}</dd></div>
            <div><dt>纳音</dt><dd>{analysis.nayin} <SourceBadge kind="tradition" /></dd></div>
            <div><dt>立春</dt><dd>{analysis.chart.stamp}（北京时间）</dd></div>
          </dl>
        </article>

        <article className="hzh-card">
          <h3>年干 ↔ 年支</h3>
          <div className="relation-figure" aria-label={analysis.relation}>
            <div className="relation-node">
              <b>{analysis.stem}</b>
              <span>{analysis.stemElement}</span>
            </div>
            <div className="relation-arrow">{arrow}</div>
            <div className="relation-node">
              <b>{analysis.branch}</b>
              <span>{analysis.branchElement}</span>
            </div>
          </div>
          <p className="hzh-relation-name">{analysis.relation}</p>
          <p>{analysis.relationNote}</p>
          <SourceBadge kind={analysis.relationSource} />
        </article>
      </div>

      <article className="hzh-card">
        <h3>是否带火 · 透明计分 <SourceBadge kind="program" /></h3>
        <p className="hzh-lead">{fireSummaryLabel(analysis)}。作者所说的“火”看立春四柱整体热度，火旺不等于一定上涨。</p>
        <ul className="fire-check-list">
          {analysis.fireChecks.map((item) => (
            <li key={item.id} className={item.hit ? 'is-hit' : ''}>
              <b>{item.hit ? '是' : '否'}</b>
              <span>{item.label}{item.auxiliary ? ' · 辅助' : ''}</span>
              <em>{item.detail}</em>
            </li>
          ))}
        </ul>
        <p>立春格局火势：<b>{analysis.fireLevel}</b></p>
        <ul className="hzh-plain-list">
          {analysis.fireScoreNotes.map((note) => <li key={note}>{note}</li>)}
        </ul>
      </article>

      <article className="hzh-card">
        <h3>前后各五年对照</h3>
        <div className="neighbor-strip">
          {analysis.neighborYears.map((item) => (
            <button
              key={item.year}
              type="button"
              className={item.year === year ? 'is-on' : ''}
              onClick={() => onYear(item.year)}
            >
              <b>{item.year}</b>
              <span>{item.pillar}</span>
              <small>{item.relation}</small>
              <small>{item.fireTag}</small>
            </button>
          ))}
        </div>
      </article>

      <article className="hzh-card">
        <h3>六十甲子定位 <SourceBadge kind="tradition" /></h3>
        <p>
          {analysis.yearPillar} 为六十甲子第 {analysis.jiazi.index} 位。
          上一个相同干支年：{analysis.jiazi.prevYear}；下一个：{analysis.jiazi.nextYear}。
        </p>
      </article>

      <GanZhiMarketCompare year={year} fireLevel={analysis.fireLevel} fireSummary={fireSummaryLabel(analysis)} />

      <article className="hzh-card">
        <h3>作者原文案例</h3>
        {analysis.authorCase ? (
          <>
            <p>{analysis.authorCase.summary}</p>
            {analysis.authorCase.note ? <p className="hzh-note">{analysis.authorCase.note}</p> : null}
            <p>
              <a href={analysis.authorCase.sourceUrl} target="_blank" rel="noreferrer">
                {analysis.authorCase.sourceLabel}
              </a>
              {' '}<SourceBadge kind="author" />
            </p>
          </>
        ) : (
          <p>本次未找到 {year} 年作者公开发表的年度五行论述。不补写推测性结论。</p>
        )}
      </article>

      <article className="hzh-card">
        <h3>五行行业归类 <SourceBadge kind="author" /></h3>
        <dl className="hzh-dl">
          {Object.entries(INDUSTRY_BY_ELEMENT).map(([element, text]) => (
            <div key={element}><dt>{element}</dt><dd>{text}</dd></div>
          ))}
        </dl>
        {INDUSTRY_NOTES.map((note) => <p key={note} className="hzh-note">{note}</p>)}
      </article>
    </section>
  )
}
