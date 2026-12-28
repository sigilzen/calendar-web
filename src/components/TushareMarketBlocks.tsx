import { useMemo } from 'react'
import { useTushare } from '../context/tushareStore'
import { analyzeYear, fireSummaryLabel } from '../lib/hzh/yearAnalysis'
import { formatPct, formatPoint, indexName, pctClass } from '../services/tushare'
import { TushareYearBanner } from './TushareYearBanner'

/** 年干支与火：干支/火分析 与 Tushare 当年实盘涨跌对照。 */
export function GanZhiMarketCompare({ year, fireLevel, fireSummary }: { year: number; fireLevel: string; fireSummary: string }) {
  const ts = useTushare()
  const data = ts.yearMarketData && ts.yearMarketData.year === year ? ts.yearMarketData : null

  const neighbors = useMemo(() => {
    if (!data) return []
    return [year - 1, year + 1].filter((y) => y >= 1900 && y <= 2100)
  }, [data, year])

  return (
    <>
      <TushareYearBanner year={year} showMonthly title={`干支火象 × Tushare 实盘对照 · ${year}`} />
      {data ? (
        <article className="hzh-card ts-compare">
          <h3>对照：{year} 年干支火象与实盘结果</h3>
          <div className="table-wrap">
            <table className="hzh-table">
              <thead>
                <tr><th>项目</th><th>干支 / 火象分析</th><th>Tushare 实盘（{indexName(data.tsCode)}）</th></tr>
              </thead>
              <tbody>
                <tr>
                  <td>年度方向</td>
                  <td>{fireSummary}；火势 {fireLevel}</td>
                  <td className={pctClass(data.stats.ytdPct)}>
                    年度涨跌幅 {formatPct(data.stats.ytdPct)}（{data.stats.ytdPct > 0 ? '上涨' : data.stats.ytdPct < 0 ? '下跌' : '持平'}）
                  </td>
                </tr>
                <tr>
                  <td>年内区间</td>
                  <td>火旺不等于一定上涨，仅作节律参考</td>
                  <td>最高 {formatPoint(data.stats.yearHigh)} / 最低 {formatPoint(data.stats.yearLow)}</td>
                </tr>
                <tr>
                  <td>月度表现</td>
                  <td>见上方月度涨跌幅热力图</td>
                  <td>
                    上涨月份 {data.stats.monthlyStats.filter((m) => (m.pctChange ?? 0) > 0).length} 个，
                    下跌月份 {data.stats.monthlyStats.filter((m) => (m.pctChange ?? 0) < 0).length} 个
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          {neighbors.length ? (
            <p className="hzh-note">
              邻年干支：{neighbors.map((y) => {
                const a = analyzeYear(y)
                return `${y} ${a.yearPillar}（${fireSummaryLabel(a)}）`
              }).join('；')}。切换年份即可查看对应实盘。
            </p>
          ) : null}
          <p className="hzh-note">对照仅并列展示，不代表干支或火象与涨跌之间存在因果关系。</p>
        </article>
      ) : null}
    </>
  )
}
