import {
  WEEKDAY_LABELS_MON,
  WEEKDAY_LABELS_SUN,
  cellCaption,
  type DayCell,
  type MonthModel,
} from '../lib/calendar'
import type { DisplayPrefs } from '../lib/prefs'

interface MonthGridProps {
  model: MonthModel
  prefs: DisplayPrefs
  selectedIso: string
  todayIso: string
  variant?: 'screen' | 'print' | 'mini'
  onSelect?: (cell: DayCell) => void
}

export function MonthGrid({
  model,
  prefs,
  selectedIso,
  todayIso,
  variant = 'screen',
  onSelect,
}: MonthGridProps) {
  const labels = prefs.weekStartsOn === 1 ? WEEKDAY_LABELS_MON : WEEKDAY_LABELS_SUN

  return (
    <div className={`month-grid month-grid-${variant} ${prefs.showIsoWeek ? 'has-iso' : ''}`}>
      <div className="weekday-row">
        {prefs.showIsoWeek ? <span className="iso-head">周</span> : null}
        {labels.map((label, index) => {
          const weekend =
            prefs.weekStartsOn === 1 ? index >= 5 : index === 0 || index === 6
          return (
            <span key={label} className={weekend ? 'is-weekend' : undefined}>
              {label}
            </span>
          )
        })}
      </div>
      <div className="weeks">
        {model.weeks.map((week, rowIndex) => (
          <div className="week-row" key={`${model.year}-${model.month}-${rowIndex}`}>
            {prefs.showIsoWeek ? (
              <span className="iso-cell">{model.isoWeeks[rowIndex]}</span>
            ) : null}
            {week.map((cell) => {
              const caption = cellCaption(cell)
              const selected = variant !== 'print' && cell.iso === selectedIso
              const today = variant !== 'print' && cell.iso === todayIso
              const lichun = Boolean(cell.lichunHandover)
              return (
                <button
                  type="button"
                  key={cell.iso}
                  className={[
                    'day-cell',
                    cell.inMonth ? '' : 'is-out',
                    cell.kind === 'rest' || cell.kind === 'weekend' ? 'is-rest' : '',
                    cell.kind === 'work' ? 'is-work' : '',
                    cell.holiday ? 'is-holiday' : '',
                    selected ? 'is-selected' : '',
                    today ? 'is-today' : '',
                    lichun ? 'is-lichun' : '',
                    cell.dayTianKeDiChong ? 'is-tkdc' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => onSelect?.(cell)}
                  disabled={!onSelect}
                >
                  {cell.badge ? (
                    <span className={`badge ${cell.kind === 'work' ? 'badge-work' : 'badge-rest'}`}>
                      {cell.badge}
                    </span>
                  ) : null}
                  <span className={`solar ${prefs.showGregorian ? '' : 'is-quiet'}`}>{cell.day}</span>
                  {variant !== 'mini' && caption ? (
                    <span className="caption">{caption}</span>
                  ) : null}
                  {variant !== 'mini' && lichun && cell.lichunHandover ? (
                    <span className="lichun-shift">
                      {cell.lichunHandover.beforeYear}→{cell.lichunHandover.afterYear}
                    </span>
                  ) : null}
                  {variant !== 'mini' && prefs.showLunar && caption !== cell.lunarLabel ? (
                    <span className="lunar">{cell.lunarLabel}</span>
                  ) : null}
                  {variant !== 'mini' && prefs.showGanzhi ? (
                    <span className="ganzhi">{cell.dayGanZhi}</span>
                  ) : null}
                  {variant !== 'mini' && cell.dayTianKeDiChong ? (
                    <span
                      className={`tkdc-day ${variant === 'print' ? 'is-print' : ''}`}
                      title={cell.dayTianKeDiChong.tooltip}
                    >
                      天克地冲
                    </span>
                  ) : null}
                  {variant === 'mini' && (cell.kind === 'rest' || cell.holiday || lichun) ? (
                    <span className="mini-dot" />
                  ) : null}
                </button>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
