import { Solar } from 'lunar-javascript'
import { getLichunChart } from './pillars'
import { branchInteractions } from './relations'
import { BRANCH_ELEMENT, type Element } from './wuxing'

export const JIEQI_ORDER = [
  '小寒', '大寒', '立春', '雨水', '惊蛰', '春分', '清明', '谷雨',
  '立夏', '小满', '芒种', '夏至', '小暑', '大暑', '立秋', '处暑',
  '白露', '秋分', '寒露', '霜降', '立冬', '小雪', '大雪', '冬至',
] as const

export const EIGHT_NODES = new Set(['立春', '春分', '立夏', '夏至', '立秋', '秋分', '立冬', '冬至'])
export const HEAT_NODES = new Set(['小暑', '大暑'])
export const COLD_NODES = new Set(['小寒', '大寒'])

export interface SolarTermItem {
  name: string
  stamp: string
  iso: string
  year: number
  month: number
  day: number
  major: boolean
  heat: boolean
  cold: boolean
}

export interface SeasonBlock {
  name: string
  range: string
  titleNote: string
}

function collectTable(year: number): Map<string, Solar> {
  const map = new Map<string, Solar>()
  const anchors = [
    Solar.fromYmd(year - 1, 12, 15),
    Solar.fromYmd(year, 3, 15),
    Solar.fromYmd(year, 6, 15),
    Solar.fromYmd(year, 9, 15),
    Solar.fromYmd(year + 1, 1, 10),
  ]
  for (const anchor of anchors) {
    const table = anchor.getLunar().getJieQiTable()
    for (const name of JIEQI_ORDER) {
      const solar = table[name]
      if (!solar) continue
      if (solar.getYear() !== year) continue
      map.set(name, solar)
    }
  }
  return map
}

export function solarTermsOfYear(year: number): SolarTermItem[] {
  const table = collectTable(year)
  return JIEQI_ORDER.map((name) => {
    const solar = table.get(name)
    if (!solar) {
      return {
        name,
        stamp: '',
        iso: '',
        year,
        month: 0,
        day: 0,
        major: EIGHT_NODES.has(name),
        heat: HEAT_NODES.has(name),
        cold: COLD_NODES.has(name),
      }
    }
    return {
      name,
      stamp: solar.toYmdHms(),
      iso: solar.toYmd(),
      year: solar.getYear(),
      month: solar.getMonth(),
      day: solar.getDay(),
      major: EIGHT_NODES.has(name),
      heat: HEAT_NODES.has(name),
      cold: COLD_NODES.has(name),
    }
  }).sort((a, b) => a.stamp.localeCompare(b.stamp))
}

export function seasonsOfYear(year: number): SeasonBlock[] {
  return [
    { name: '春', range: `${year} 立春 → 立夏`, titleNote: '书1 第五章标题：春季为升势的启动阶段。' },
    { name: '夏', range: `${year} 立夏 → 立秋`, titleNote: '书1 第五章标题：夏季赚钱效应达到最高潮。' },
    { name: '秋', range: `${year} 立秋 → 立冬`, titleNote: '书1 第五章标题：落一叶而知秋。' },
    { name: '冬', range: `${year} 立冬 → ${year + 1} 立春`, titleNote: '书1 第五章标题：严冬不肃杀何以见阳春。' },
  ]
}

export interface JieMonthRow {
  jie: string
  stamp: string
  monthPillar: string
  vsYear: string[]
  element: Element | ''
}

const JIE_NAMES = ['立春', '惊蛰', '清明', '立夏', '芒种', '小暑', '立秋', '白露', '寒露', '立冬', '大雪', '小寒'] as const

export function jieMonthsOfYear(year: number): JieMonthRow[] {
  const yearBranch = getLichunChart(year).yearPillar.slice(1, 2)
  return JIE_NAMES.map((jie) => {
    const searchYear = jie === '小寒' ? year + 1 : year
    const tableYear = solarTermsOfYear(searchYear).find((item) => item.name === jie)
    const stamp = tableYear?.stamp ?? ''
    let monthPillar = ''
    if (tableYear?.stamp) {
      const [date, time] = tableYear.stamp.split(' ')
      const [y, m, d] = date.split('-').map(Number)
      const [hh, mm, ss] = time.split(':').map(Number)
      monthPillar = Solar.fromYmdHms(y, m, d, hh, mm, ss).getLunar().getMonthInGanZhiExact()
    }
    const branch = monthPillar.slice(1, 2)
    return {
      jie,
      stamp,
      monthPillar,
      vsYear: branch ? branchInteractions(branch, yearBranch).map((item) => item.label) : [],
      element: branch ? BRANCH_ELEMENT[branch] : '',
    }
  })
}

export function addDaysIso(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d + delta))
  const yy = date.getUTCFullYear()
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0')
  const dd = String(date.getUTCDate()).padStart(2, '0')
  return `${yy}-${mm}-${dd}`
}

export function windowAround(iso: string, days: number): { start: string; end: string } {
  return { start: addDaysIso(iso, -days), end: addDaysIso(iso, days) }
}

export function sixtyDayWindows(anchorIso: string, count = 8): Array<{ iso: string; nearestTerm: string }> {
  const terms = [
    ...solarTermsOfYear(Number(anchorIso.slice(0, 4)) - 1),
    ...solarTermsOfYear(Number(anchorIso.slice(0, 4))),
    ...solarTermsOfYear(Number(anchorIso.slice(0, 4)) + 1),
  ].filter((item) => item.iso)
  const rows: Array<{ iso: string; nearestTerm: string }> = []
  for (let i = -count; i <= count; i += 1) {
    const iso = addDaysIso(anchorIso, i * 60)
    let nearest = terms[0]
    let best = Number.POSITIVE_INFINITY
    for (const term of terms) {
      const diff = Math.abs(Date.parse(`${term.iso}T00:00:00Z`) - Date.parse(`${iso}T00:00:00Z`))
      if (diff < best) {
        best = diff
        nearest = term
      }
    }
    rows.push({
      iso,
      nearestTerm: nearest ? `${nearest.name} ${nearest.iso}` : '—',
    })
  }
  return rows
}
