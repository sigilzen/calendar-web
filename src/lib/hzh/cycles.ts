export const ZHOUTIAN_ANGLES = [15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180, 195, 210, 225, 240, 255, 270, 285, 300, 315, 330, 345, 360]
export const ZHOUTIAN_MAJOR = new Set([45, 90, 120, 135, 180, 225, 240, 270, 315, 360])
export const ZHOUTIAN_HIGHLIGHT = new Set([45, 90, 120, 180, 225, 270, 360])

export interface YearMonth {
  year: number
  month: number
}

export function addMonths(year: number, month: number, delta: number): YearMonth {
  const total = year * 12 + (month - 1) + delta
  return { year: Math.floor(total / 12), month: (total % 12) + 1 }
}

export function formatYearMonth(value: YearMonth): string {
  return `${value.year}年${value.month}月`
}

/** 第 n 个月：起点月计为第 1 个月。 */
export function monthAtDegree(startYear: number, startMonth: number, degree: number): YearMonth {
  return addMonths(startYear, startMonth, degree - 1)
}

export interface ZhouTianRow {
  degree: number
  major: boolean
  highlight: boolean
  computed: string
  authorNote?: string
}

const AUTHOR_POINTS: Record<number, string> = {
  45: '作者 2006 文：1994 年 7 月底部 325 点为第 45 个月',
  90: '作者 2006 文：1998 年 5 月顶部 1411 点为第 90 个月',
  120: '作者 2006 文：2000 年 11 月顶部 2125 点为第 120 个月',
  180: '作者 2006 文：2005 年 11 月底部 1074 点为第 180 个月',
  225: '作者写第 225 个月在 2007 年 2 月前后；按“起点月为第 1 个月”推算则为 2009 年 8 月。两种日期并列。',
}

export function zhouTianTable(startYear: number, startMonth: number): ZhouTianRow[] {
  return ZHOUTIAN_ANGLES.map((degree) => ({
    degree,
    major: ZHOUTIAN_MAJOR.has(degree),
    highlight: ZHOUTIAN_HIGHLIGHT.has(degree),
    computed: formatYearMonth(monthAtDegree(startYear, startMonth, degree)),
    authorNote: startYear === 1990 && startMonth === 12 ? AUTHOR_POINTS[degree] : undefined,
  }))
}

export const HISTORICAL_TURNING_POINTS = [
  { date: '1990-12', value: '95.79', note: '上证综指底部，作者周天起点' },
  { date: '1994-07', value: '325', note: '第 45 个月 / 45 度' },
  { date: '1996-01', value: '512', note: '作者提及的低点' },
  { date: '1998-05', value: '1411', note: '第 90 个月 / 90 度' },
  { date: '2000-11', value: '2125', note: '第 120 个月 / 120 度' },
  { date: '2005-11', value: '1074', note: '第 180 个月 / 180 度转折' },
  { date: '2007-02', value: '', note: '作者称 2005-11 之后第 225 个月前后；算法对照见周天表' },
  { date: '2007-10', value: '', note: '书1 第六章：相隔 42 个月高点循环所举 2007 年 10 月大顶' },
]

export function cycleMatrix(year: number, anchorYear = 1990): Array<{ cycle: number; hits: number[] }> {
  return [5, 10, 15, 30, 60].map((cycle) => {
    const hits: number[] = []
    for (let y = anchorYear; y <= 2100; y += cycle) hits.push(y)
    for (let y = anchorYear - cycle; y >= 1900; y -= cycle) hits.push(y)
    return { cycle, hits: [...new Set(hits)].sort((a, b) => a - b).filter((item) => Math.abs(item - year) <= cycle * 2) }
  })
}

export function yearTailTag(year: number): string {
  const tail = year % 10
  if (tail === 7) return '7字年：作者称往往逐渐见顶'
  if (tail === 8) return '8字年：作者称大跌而见底'
  if (tail === 9) return '9字年：作者称反而有回升机会'
  return ''
}

export const FIBONACCI = [1, 2, 3, 5, 8, 13, 21, 34, 55, 89]

export function addUnit(iso: string, amount: number, unit: 'day' | 'week' | 'month'): string {
  const [y, m, d] = iso.split('-').map(Number)
  if (unit === 'month') {
    const next = addMonths(y, m, amount)
    const day = Math.min(d, new Date(Date.UTC(next.year, next.month, 0)).getUTCDate())
    return `${next.year}-${String(next.month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  }
  const days = unit === 'week' ? amount * 7 : amount
  const date = new Date(Date.UTC(y, m - 1, d + days))
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`
}

export function symmetricDate(aIso: string, bIso: string): string {
  const a = Date.parse(`${aIso}T00:00:00Z`)
  const b = Date.parse(`${bIso}T00:00:00Z`)
  const next = new Date(b + (b - a))
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, '0')}-${String(next.getUTCDate()).padStart(2, '0')}`
}

export interface YunPeriod {
  start: number
  end: number
  yuan: string
  yun: number
  element: string
  inferred: boolean
}

const YUN_ELEMENTS = ['水', '土', '木', '木', '土', '金', '金', '土', '火']

export function sanyuanJiuyun(from = 1864, to = 2103): YunPeriod[] {
  const rows: YunPeriod[] = []
  for (let start = from; start <= to; start += 20) {
    const index = Math.floor((start - 1864) / 20)
    const yun = (index % 9) + 1
    const yuan = yun <= 3 ? '上元' : yun <= 6 ? '中元' : '下元'
    rows.push({
      start,
      end: start + 19,
      yuan,
      yun,
      element: YUN_ELEMENTS[yun - 1],
      inferred: !(start === 2004 || start === 2024 || start === 1984),
    })
  }
  return rows
}

export function currentYun(year: number): YunPeriod | undefined {
  return sanyuanJiuyun().find((item) => year >= item.start && year <= item.end)
}
