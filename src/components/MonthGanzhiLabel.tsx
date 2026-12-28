import type { SolarMonthSegment } from '../lib/calendar'

interface MonthGanzhiLabelProps {
  segments: SolarMonthSegment[]
  compact?: boolean
}

export function MonthGanzhiLabel({ segments, compact = false }: MonthGanzhiLabelProps) {
  if (segments.length === 0) return null

  return (
    <span className={`month-ganzhi ${compact ? 'is-compact' : ''}`}>
      {segments.map((segment, index) => (
        <span key={`${segment.yearGanZhi}-${segment.monthGanZhi}-${index}`} className="month-ganzhi-seg">
          {index > 0 ? <span className="month-ganzhi-sep">/</span> : null}
          <span className={segment.clash ? 'is-clash' : undefined} title={segment.clash?.tooltip}>
            {segment.monthGanZhi}月
            {segment.clash ? (
              <b className={`tkdc-badge ${compact ? 'is-subtle' : ''}`} title={segment.clash.tooltip}>
                天克地冲
              </b>
            ) : null}
          </span>
        </span>
      ))}
    </span>
  )
}
