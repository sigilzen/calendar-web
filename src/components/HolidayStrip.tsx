import {
  formatHolidayDate,
  monthHolidaySummary,
  type HolidayRegion,
} from '../lib/holidays'

interface HolidayStripProps {
  region: HolidayRegion
  year: number
  month: number
  compact?: boolean
}

export function HolidayStrip({ region, year, month, compact = false }: HolidayStripProps) {
  const rows = monthHolidaySummary(region, year, month)
  if (rows.length === 0) {
    return (
      <div className={`holiday-strip ${compact ? 'is-compact' : ''}`}>
        <span className="holiday-empty">本月无该地区法定节假日</span>
      </div>
    )
  }

  return (
    <div className={`holiday-strip ${compact ? 'is-compact' : ''}`}>
      {rows.map((row) => (
        <span
          key={`${row.date}-${row.name}`}
          className={row.kind === 'makeup' ? 'is-work' : 'is-rest'}
        >
          <b>{row.kind === 'makeup' ? '班' : '休'}</b>
          {formatHolidayDate(row.date)} {row.name}
        </span>
      ))}
    </div>
  )
}
