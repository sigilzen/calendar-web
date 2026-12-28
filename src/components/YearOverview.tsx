import { buildMonthModel, type DayCell } from '../lib/calendar'
import type { DisplayPrefs } from '../lib/prefs'
import { MonthGanzhiLabel } from './MonthGanzhiLabel'
import { MonthGrid } from './MonthGrid'

interface YearOverviewProps {
  year: number
  prefs: DisplayPrefs
  selectedIso: string
  todayIso: string
  onOpenMonth: (month: number) => void
  onSelect: (cell: DayCell) => void
}

export function YearOverview({
  year,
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
        const model = buildMonthModel(year, month, prefs.region, prefs.weekStartsOn)
        return (
          <section key={`${year}-${month}`} className="year-month">
            <button type="button" className="year-month-title" onClick={() => onOpenMonth(month)}>
              <span>{year}年{month}月</span>
              <MonthGanzhiLabel segments={model.solarMonths} compact />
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
