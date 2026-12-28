import { useMemo } from 'react'
import { SourceBadge } from './SourceBadge'
import { TushareYearBanner } from '../TushareYearBanner'
import { TRIGRAMS, type HexagramBits, type HexagramInfo } from '../../lib/hzh/hexagrams'
import { HUANG_2020_MINGYI_CASE, getZhiNianGua } from '../../lib/hzh/zhinianGua'

interface ZhiNianGuaPanelProps {
  year: number
  onYear: (year: number) => void
  onOpenLichun: () => void
}

const LINE_NAMES = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'] as const

function HexagramDiagram({
  bits,
  upperLabel,
  lowerLabel,
}: {
  bits: HexagramBits
  upperLabel: string
  lowerLabel: string
}) {
  // Visual order: top (index 5, 上爻) down to bottom (index 0, 初爻)
  const upperIndices = [5, 4, 3] as const
  const lowerIndices = [2, 1, 0] as const

  const renderLine = (idx: number) => {
    const isYang = bits[idx] === 1
    return (
      <div key={idx} className="gua-line-row">
        <span className="gua-line-label">{LINE_NAMES[idx]}</span>
        <div
          className={`gua-line-bar ${isYang ? 'is-yang' : 'is-yin'}`}
          aria-label={`${LINE_NAMES[idx]}：${isYang ? '阳爻' : '阴爻'}`}
        >
          {isYang ? (
            <span className="gua-seg-solid" />
          ) : (
            <>
              <span className="gua-seg-half" />
              <span className="gua-seg-gap" />
              <span className="gua-seg-half" />
            </>
          )}
        </div>
        <span className="gua-line-type">{isYang ? '阳' : '阴'}</span>
      </div>
    )
  }

  return (
    <div className="gua-diagram" role="img" aria-label={`六爻卦象：${upperLabel}，${lowerLabel}`}>
      <div className="gua-trigram-group">
        <div className="gua-trigram-lines">{upperIndices.map(renderLine)}</div>
        <div className="gua-trigram-bracket">
          <span className="gua-trigram-pos">上卦</span>
          <strong>{upperLabel}</strong>
        </div>
      </div>
      <div className="gua-trigram-divider" aria-hidden="true" />
      <div className="gua-trigram-group">
        <div className="gua-trigram-lines">{lowerIndices.map(renderLine)}</div>
        <div className="gua-trigram-bracket">
          <span className="gua-trigram-pos">下卦</span>
          <strong>{lowerLabel}</strong>
        </div>
      </div>
    </div>
  )
}

function DerivedGuaCard({
  title,
  subtitle,
  hex,
}: {
  title: string
  subtitle: string
  hex: HexagramInfo
}) {
  const up = TRIGRAMS[hex.upper]
  const lo = TRIGRAMS[hex.lower]
  return (
    <div className="derived-gua-card">
      <div className="derived-gua-head">
        <span className="derived-gua-title">{title}</span>
        <span className="derived-gua-sub">{subtitle}</span>
      </div>
      <div className="derived-gua-body">
        <span className="derived-gua-unicode" aria-hidden="true">{hex.unicode}</span>
        <div>
          <strong>{hex.fullName}</strong>
          <small>
            上{up.name}（{up.nature}·{up.element}） / 下{lo.name}（{lo.nature}·{lo.element}）
          </small>
          <small>{hex.theme}</small>
        </div>
      </div>
    </div>
  )
}

export function ZhiNianGuaPanel({ year, onYear, onOpenLichun }: ZhiNianGuaPanelProps) {
  const report = useMemo(() => getZhiNianGua(year), [year])
  const { nian, yearAnalysis: ya, hui, yun, shi, xun, combined } = report
  const hex = nian.hexagram

  return (
    <section className="hzh-panel" aria-label="值年卦分析">
      <header className="hzh-panel-head">
        <h2>
          {year} 年（{ya.yearPillar}）值年卦：{hex.fullName} · {hex.unicode}
        </h2>
        <p className="hzh-lead">
          按《皇极经世》通行排法（先天圆图去乾坤坎离，{shi.startYear} 甲子起{shi.hexagram.fullName}），
          第 {nian.seqIndex + 1}/60 卦 · {nian.halfQuadrant} · {hex.theme}
        </p>
      </header>

      {/* 1. 核心卦象卡片 */}
      <div className="hzh-grid-2">
        <article className="hzh-card gua-hero-card">
          <h3>
            核心卦象 <SourceBadge kind="tradition" />
          </h3>
          <div className="gua-hero-layout">
            <HexagramDiagram
              bits={hex.bits}
              upperLabel={`${nian.upperTrigram.name}${nian.upperTrigram.symbol} · ${nian.upperTrigram.nature}（${nian.upperTrigram.element}）`}
              lowerLabel={`${nian.lowerTrigram.name}${nian.lowerTrigram.symbol} · ${nian.lowerTrigram.nature}（${nian.lowerTrigram.element}）`}
            />
            <div className="gua-hero-meta">
              <div className="gua-title-row">
                <span className="gua-unicode-big" aria-hidden="true">{hex.unicode}</span>
                <div>
                  <div className="gua-fullname">{hex.fullName}</div>
                  <div className="gua-kingwen">《周易》第 {hex.kingWen} 卦 · 卦名「{hex.shortName}」</div>
                </div>
              </div>
              <div className="gua-tags">
                <span className="hzh-tag is-strong">{nian.half}</span>
                <span className="hzh-tag">
                  {nian.yangCount} 阳 {nian.yinCount} 阴
                </span>
                <span className="hzh-tag">
                  上{nian.upperTrigram.element}下{nian.lowerTrigram.element}
                </span>
                <span className="hzh-tag">{ya.yearPillar}年 · {ya.nayin}</span>
              </div>
              <dl className="hzh-dl gua-classic-dl">
                <div>
                  <dt>卦辞（《周易》原文）</dt>
                  <dd className="gua-classic-text">{hex.guaci}</dd>
                </div>
                <div>
                  <dt>大象辞（象曰）</dt>
                  <dd className="gua-classic-text">{hex.xiangci}</dd>
                </div>
              </dl>
            </div>
          </div>
        </article>

        <article className="hzh-card">
          <h3>
            互卦 · 错卦 · 综卦（程序推演） <SourceBadge kind="tradition" />
          </h3>
          <p className="hzh-note">
            由本卦六爻按传统易学规则直接推导：互卦看事态中段演变，错卦看阴阳对立面，综卦看易位反观。
          </p>
          <div className="derived-gua-stack">
            <DerivedGuaCard
              title="互卦"
              subtitle="二三四爻为下互，三四五爻为上互"
              hex={nian.huGua}
            />
            <DerivedGuaCard
              title="错卦（旁通）"
              subtitle="六爻阴阳全反"
              hex={nian.cuoGua}
            />
            <DerivedGuaCard
              title="综卦（覆卦）"
              subtitle="六爻上下颠倒"
              hex={nian.zongGua}
            />
          </div>
        </article>
      </div>

      {/* 2. 元会运世层级坐标条 */}
      <article className="hzh-card">
        <h3>
          元会运世层级坐标（{year} 年） <SourceBadge kind="tradition" />
        </h3>
        <div className="yhys-strip" role="list" aria-label="元会运世层级坐标">
          <div className="yhys-step" role="listitem">
            <span className="yhys-level">会卦</span>
            <strong>{hui.hexagram.fullName} {hui.hexagram.unicode}</strong>
            <small>{hui.name}</small>
            <small>{hui.range}</small>
          </div>
          <span className="yhys-arrow" aria-hidden="true">→</span>
          <div className="yhys-step" role="listitem">
            <span className="yhys-level">运卦</span>
            <strong>{yun.hexagram.fullName} {yun.hexagram.unicode}</strong>
            <small>{yun.name}</small>
            <small>{yun.range}</small>
          </div>
          <span className="yhys-arrow" aria-hidden="true">→</span>
          <div className="yhys-step" role="listitem">
            <span className="yhys-level">世卦（60年）</span>
            <strong>{shi.hexagram.fullName} {shi.hexagram.unicode}</strong>
            <small>{shi.range}</small>
            <small>{shi.changedLine}</small>
          </div>
          <span className="yhys-arrow" aria-hidden="true">→</span>
          <div className="yhys-step" role="listitem">
            <span className="yhys-level">旬卦（10年）</span>
            <strong>{xun.hexagram.fullName} {xun.hexagram.unicode}</strong>
            <small>{xun.range} · {xun.label}</small>
            <small>世卦{xun.lineLabel}</small>
          </div>
          <span className="yhys-arrow" aria-hidden="true">→</span>
          <div className="yhys-step is-active" role="listitem">
            <span className="yhys-level">值年卦（1年）</span>
            <strong>{hex.fullName} {hex.unicode}</strong>
            <small>{year} {ya.yearPillar}年</small>
            <small>圆图序 {nian.seqIndex + 1}/60</small>
          </div>
        </div>
      </article>

      {/* 3. 值年卦 × 流年干支合参分析 */}
      <div className="hzh-grid-2">
        <article className="hzh-card">
          <h3>
            值年卦 × 流年干支合参 <SourceBadge kind="program" />
          </h3>
          <p className="hzh-note">传统易理与程序归纳，仅供参考，不构成投资建议。</p>
          <dl className="hzh-dl">
            <div>
              <dt>上下卦五行生克</dt>
              <dd>
                <strong>{combined.upperLowerRelation}</strong> — {combined.upperLowerNote}
              </dd>
            </div>
            <div>
              <dt>卦气 × 流年干支（{ya.yearPillar} · {ya.stemElement}{ya.branchElement}）</dt>
              <dd>{combined.ganzhiInteraction}</dd>
            </div>
            <div>
              <dt>火象共振参考（衔接黄智华五行火研究）</dt>
              <dd>{combined.fireResonance}</dd>
            </div>
            <div>
              <dt>阴阳消息半周</dt>
              <dd>{combined.halfCycleNote}</dd>
            </div>
            <div>
              <dt>年度总纲与市场节律参考</dt>
              <dd>
                {combined.annualOverview} {combined.marketRhythmRef}
              </dd>
            </div>
          </dl>
        </article>

        <article className="hzh-card">
          <h3>
            作者专栏实证参照与当年实盘记录 <SourceBadge kind="author" />
          </h3>
          <div className="gua-author-box">
            <div className="gua-author-head">
              <strong>
                {HUANG_2020_MINGYI_CASE.year} {HUANG_2020_MINGYI_CASE.pillar}年 · {HUANG_2020_MINGYI_CASE.hexagramName}
              </strong>
              <span>{HUANG_2020_MINGYI_CASE.articleTitle}</span>
            </div>
            <p className="hzh-note">{HUANG_2020_MINGYI_CASE.summary}</p>
            <div className="gua-action-row">
              {year !== 2020 ? (
                <button type="button" onClick={() => onYear(2020)}>
                  切换查看 2020 地火明夷
                </button>
              ) : (
                <span className="hzh-tag is-strong">当前正在查看 2020 年</span>
              )}
              <button type="button" className="primary" onClick={onOpenLichun}>
                前往「立春年运」查看 / 记录 {year} 年实际股市走势
              </button>
            </div>
          </div>

          <h4 className="gua-subhead">邻年值年卦演进（{year - 2}–{year + 2}）</h4>
          <div className="gua-neighbor-strip">
            {report.neighbors.map((item) => (
              <button
                key={item.year}
                type="button"
                className={`gua-neighbor-btn ${item.year === year ? 'is-on' : ''}`}
                onClick={() => onYear(item.year)}
              >
                <span className="gua-neighbor-year">
                  {item.year} {item.pillar}
                </span>
                <span className="gua-neighbor-gua">
                  {item.hexagram.unicode} {item.hexagram.fullName}
                </span>
              </button>
            ))}
          </div>
        </article>
      </div>

      {/* 4. 本世 60 年值年卦速查表（按六旬分组） */}
      <article className="hzh-card">
        <h3>
          本世 60 年值年卦速查表（{shi.range} · 世卦 {shi.hexagram.fullName} {shi.hexagram.unicode}）
          <SourceBadge kind="tradition" />
        </h3>
        <p className="hzh-note">
          按 6 个十年旬卦分组（世卦自初爻至上爻逐爻变）；点击 1900–2100 范围内的任意年份可立即切换全年分析。
        </p>
        <div className="shi-decades-grid">
          {report.shiTable.map((group) => {
            const isCurrentDecade = group.xun.index === xun.index
            return (
              <div
                key={group.xun.index}
                className={`shi-decade-card ${isCurrentDecade ? 'is-current-decade' : ''}`}
              >
                <div className="shi-decade-head">
                  <div>
                    <strong>
                      {group.xun.label}（{group.xun.range}）
                    </strong>
                    <small>世卦{group.xun.lineLabel}</small>
                  </div>
                  <span className="shi-xun-badge">
                    旬卦：{group.xun.hexagram.unicode} {group.xun.hexagram.fullName}
                  </span>
                </div>
                <div className="shi-year-list">
                  {group.years.map((row) => {
                    const isSelected = row.year === year
                    return (
                      <button
                        key={row.year}
                        type="button"
                        disabled={!row.inRange}
                        className={`shi-year-btn ${isSelected ? 'is-selected' : ''}`}
                        onClick={() => row.inRange && onYear(row.year)}
                        title={
                          row.inRange
                            ? `切换到 ${row.year} ${row.pillar}年（${row.hexagram.fullName}）`
                            : `${row.year} 年超出日历 1900–2100 联动范围`
                        }
                      >
                        <span className="shi-year-num">{row.year}</span>
                        <span className="shi-year-gz">{row.pillar}</span>
                        <span className="shi-year-gua">
                          {row.hexagram.unicode} {row.hexagram.shortName}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </article>

      {/* 5. 口径透明说明 */}
      <article className="hzh-card">
        <h3>
          口径透明说明 <SourceBadge kind="tradition" />
        </h3>
        <ul className="gua-notes-list">
          <li>
            <strong>通行排法：</strong>本页采用民间与易学界最通行的《皇极经世》排法——以先天六十四卦圆图去除乾、坤、坎、离四正卦，余六十卦自「地雷复」起顺行至「山地剥」终，循环值年。
          </li>
          <li>
            <strong>本世锚点：</strong>午会（泽风大过）→ 姤运（1744–2103，天风姤）→ 1984–2043 世卦为「火风鼎」（姤五爻变），1984 甲子年起「火风鼎」，2012 壬辰年起「地雷复」，2020 庚子年为「地火明夷」（与黄智华专栏实证口径一致），2026 丙午年为「天火同人」。
          </li>
          <li>
            <strong>流派差异提示：</strong>历史上《皇极经世》值年卦存在不同校订流派（例如部分学院派或古籍注本在起算锚点、甲子起卦位置或四正卦分配上另有排法，如 1984 起大过或起复等），若与其他资料对照，请先核对起算锚点是否一致。
          </li>
        </ul>
      </article>
      <TushareYearBanner year={year} compact />
    </section>
  )
}
