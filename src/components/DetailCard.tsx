import type { DayCell } from '../lib/calendar'
import { REGIONS, type HolidayRegion } from '../lib/holidays'

interface DetailCardProps {
  cell: DayCell
  region: HolidayRegion
}

function statusText(cell: DayCell): string {
  if (cell.kind === 'work') return '调休工作日（班）'
  if (cell.kind === 'rest') return '法定节假日 / 休息日（休）'
  if (cell.kind === 'weekend') return '周末休息日'
  return '工作日'
}

export function DetailCard({ cell, region }: DetailCardProps) {
  const regionLabel = REGIONS.find((item) => item.id === region)?.label ?? ''
  const handover = cell.lichunHandover
  const shiftNote = handover
    ? `立春交节：${handover.stamp}（北京时间）。立春前：${handover.beforeYear}年 ${handover.beforeMonth}月 / 立春后：${handover.afterYear}年 ${handover.afterMonth}月。年柱以立春精确交节为界，不以公历元旦或正月初一换年。牌面年柱月柱取正午时刻。`
    : cell.pillarShift
      ? `当日交节：子夜 ${cell.pillarsAtStart.yearGanZhi}年 ${cell.pillarsAtStart.monthGanZhi}月，日终 ${cell.pillarsAtEnd.yearGanZhi}年 ${cell.pillarsAtEnd.monthGanZhi}月。牌面年柱月柱取正午时刻，立春换年、十二节令换月。`
      : '年柱以立春精确交节为界，月柱以十二节令精确交节为界。不以公历 1 月 1 日或农历正月初一换年。'

  return (
    <aside className={`detail-card ${handover ? 'is-lichun' : ''}`} id="detail-card">
      <p className="detail-kicker">日课详览</p>
      <h2>
        {cell.year}年{cell.month}月{cell.day}日
        <span>星期{cell.weekdayLabel}</span>
      </h2>
      {handover ? (
        <p className="lichun-detail-banner">
          立春交节 {handover.timeHms}（北京时间）
          <br />
          立春前：{handover.beforeYear}年 / 立春后：{handover.afterYear}年
        </p>
      ) : null}
      <dl className="detail-grid">
        <div>
          <dt>公历</dt>
          <dd>
            {cell.iso} · 当年第 {cell.dayOfYear} 天
          </dd>
        </div>
        <div>
          <dt>农历全称</dt>
          <dd>{cell.lunarFull}</dd>
        </div>
        <div>
          <dt>干支</dt>
          <dd>
            {handover
              ? `正午 ${cell.yearGanZhi}年 · ${cell.monthGanZhi}月 · ${cell.dayGanZhi}日`
              : `${cell.yearGanZhi}年 · ${cell.monthGanZhi}月 · ${cell.dayGanZhi}日`}
          </dd>
        </div>
        <div>
          <dt>立春换年</dt>
          <dd>
            子夜 {cell.pillarsAtStart.yearGanZhi}年 · 日终 {cell.pillarsAtEnd.yearGanZhi}年
          </dd>
        </div>
        <div>
          <dt>生肖</dt>
          <dd>{cell.shengxiao}</dd>
        </div>
        <div>
          <dt>节气</dt>
          <dd>
            {cell.jieqi
              ? `${cell.jieqi}${cell.jieqiMoment ? ` · ${cell.jieqiMoment.stamp.slice(11)}` : ''}`
              : '当日无交节'}
          </dd>
        </div>
        <div>
          <dt>传统节日</dt>
          <dd>{cell.festivals.length ? cell.festivals.join('、') : '—'}</dd>
        </div>
        <div>
          <dt>{regionLabel}</dt>
          <dd>
            {cell.holiday
              ? `${cell.holiday.name}${cell.holiday.nameEn ? ` · ${cell.holiday.nameEn}` : ''}`
              : '无该地区法定节假日'}
          </dd>
        </div>
        <div>
          <dt>休班状态</dt>
          <dd>{statusText(cell)}</dd>
        </div>
        <div>
          <dt>ISO 周数</dt>
          <dd>
            {cell.isoWeekYear} 年第 {cell.isoWeek} 周
          </dd>
        </div>
        <div>
          <dt>纳音 · 冲煞</dt>
          <dd>
            {cell.nayin} · 冲{cell.chong}
          </dd>
        </div>
      </dl>
      {cell.dayTianKeDiChong || cell.monthTianKeDiChong ? (
        <div className="tkdc-callout">
          {cell.dayTianKeDiChong ? <p>{cell.dayTianKeDiChong.detail}</p> : null}
          {cell.monthTianKeDiChong ? <p>{cell.monthTianKeDiChong.detail}</p> : null}
        </div>
      ) : null}
      <p className="detail-note">{shiftNote}</p>
      <div className="yiji">
        <p>
          <b>宜</b>
          {cell.yi.join(' ')}
        </p>
        <p>
          <b>忌</b>
          {cell.ji.join(' ')}
        </p>
      </div>
    </aside>
  )
}
