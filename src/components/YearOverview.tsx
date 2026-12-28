import { YEAR, buildMonthModel, type DayCell } from '../lib/calendar'
import type { DisplayPrefs } from '../lib/prefs'
import { MonthGrid } from './MonthGrid'

interface YearOverviewProps {
  prefs: DisplayPrefs
  selectedIso: string
  todayIso: string
  onOpenMonth: (month: number) => void
  onSelect: (cell: DayCell) => void
}

export function YearOverview({
  prefs,
  selectedIso,
  todayIso,
  onOpenMonth,
  onSelect,
}: YearOverviewProps) {
  return (
    <div className="year-overview">
      {Array.from({ length: 12 }, (_, index) => {
        const month = index + 1
        const model = buildMonthModel(YEAR, month, prefs.region, prefs.weekStartsOn)
        return (
          <section key={month} className="year-month">
            <button type="button" className="year-month-title" onClick={() => onOpenMonth(month)}>
              {month}月
            </button>
            <MonthGrid
              model={model}
              prefs={{ ...prefs, showIsoWeek: false, showLunar: false, showGanzhi: false }}
              selectedIso={selectedIso}
              todayIso={todayIso}
              variant="mini"
              onSelect={(cell) => {
                onSelect(cell)
                if (cell.inYear) onOpenMonth(cell.month)
              }}
            />
          </section>
        )
      })}
    </div>
  )
}
