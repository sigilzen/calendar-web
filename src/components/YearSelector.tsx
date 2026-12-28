import { useState } from 'react'
import { FEATURED_YEAR, MAX_YEAR, MIN_YEAR, clampYear } from '../lib/year'

interface YearSelectorProps {
  year: number
  onYear: (year: number) => void
  onToday: () => void
  onFeaturedYear: () => void
}

export function YearSelector({ year, onYear, onToday, onFeaturedYear }: YearSelectorProps) {
  const [draft, setDraft] = useState(String(year))
  const [draftYear, setDraftYear] = useState(year)

  if (year !== draftYear) {
    setDraftYear(year)
    setDraft(String(year))
  }

  function commit(raw: string) {
    const next = clampYear(Number(raw))
    setDraft(String(next))
    if (next !== year) onYear(next)
  }

  return (
    <div className="year-selector" aria-label="年份选择器">
      <p className="year-selector-label">年份选择器</p>
      <div className="year-selector-row">
        <button
          type="button"
          aria-label="上一年"
          disabled={year <= MIN_YEAR}
          onClick={() => onYear(year - 1)}
        >
          ‹
        </button>
        <label className="year-input-wrap">
          <span className="sr-only">选择年份</span>
          <input
            type="number"
            min={MIN_YEAR}
            max={MAX_YEAR}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={() => commit(draft)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.currentTarget.blur()
              }
            }}
          />
        </label>
        <select
          aria-label="年份下拉"
          value={year}
          onChange={(event) => onYear(clampYear(Number(event.target.value)))}
        >
          {Array.from({ length: MAX_YEAR - MIN_YEAR + 1 }, (_, index) => {
            const value = MIN_YEAR + index
            return (
              <option key={value} value={value}>
                {value}
              </option>
            )
          })}
        </select>
        <button
          type="button"
          aria-label="下一年"
          disabled={year >= MAX_YEAR}
          onClick={() => onYear(year + 1)}
        >
          ›
        </button>
      </div>
      <div className="year-selector-jumps">
        <button type="button" className="ghost" onClick={onToday}>
          回到今日
        </button>
        <button type="button" className="ghost" onClick={onFeaturedYear}>
          {FEATURED_YEAR}
        </button>
      </div>
    </div>
  )
}
