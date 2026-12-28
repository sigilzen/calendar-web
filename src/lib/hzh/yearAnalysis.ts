import { getLichunChart, type LichunChart } from './pillars'
import {
  BRANCH_ANIMAL,
  BRANCH_ELEMENT,
  HIDDEN_STEMS,
  NAYIN_FIRE,
  STEM_ELEMENT,
  STEM_YINYANG,
  elementRelation,
  hiddenHasFire,
  isFireBranch,
  isFireStem,
  jiaziIndex,
  nayinOf,
  relationLabel,
  type Element,
} from './wuxing'
import { authorCaseFor, type AuthorYearCase } from './authorCases'
import { MAX_YEAR, MIN_YEAR } from '../year'

export type FireLevel = '无火' | '弱' | '有火' | '旺' | '极旺'

export interface FireCheck {
  id: string
  label: string
  hit: boolean
  detail: string
  auxiliary?: boolean
}

export interface YearAnalysis {
  year: number
  chart: LichunChart
  yearPillar: string
  stem: string
  branch: string
  stemElement: Element
  branchElement: Element
  stemYinYang: string
  animal: string
  hidden: string[]
  nayin: string
  relation: string
  relationKey: ReturnType<typeof elementRelation>
  relationNote: string
  relationSource: 'author' | 'tradition' | 'program' | 'bibliography'
  bothFire: boolean
  fireChecks: FireCheck[]
  yearPillarHasFire: boolean
  fireLevel: FireLevel
  fireScoreNotes: string[]
  fireCounts: {
    transparent: number
    hidden: number
    woodAndFire: number
    wood: number
  }
  neighborYears: Array<{
    year: number
    pillar: string
    relation: string
    fireTag: string
  }>
  jiazi: {
    index: number
    prevYear: number
    nextYear: number
  }
  authorCase?: AuthorYearCase
}

function relationNote(stemEl: Element, branchEl: Element, year: number): {
  note: string
  source: YearAnalysis['relationSource']
} {
  const rel = elementRelation(stemEl, branchEl)
  if (year === 2010 && rel === 'A克B') {
    return {
      note: '作者 2010 年论述：庚金克寅木，估计该年难以出现大上升机会，以大区间振荡波动偏弱为主。',
      source: 'author',
    }
  }
  if (year === 2019 && rel === 'A克B') {
    return {
      note: '作者 2019 年论述：己土克亥水，或有所制约，需金来化解，因土生金、金生水。',
      source: 'author',
    }
  }
  if (year === 2009 && rel === '比和') {
    return {
      note: '作者 2009 年论述：干支均为土，土气重重，股市如土一般打好基础；土重则金埋。',
      source: 'author',
    }
  }
  if (stemEl === '火' && branchEl === '火') {
    return {
      note: '书目章节《“火”年股市如火冲天》。该年干支皆火，具体年份论述本次未取得。',
      source: 'bibliography',
    }
  }
  if (rel === '比和') {
    return { note: '程序归纳：气势单一，某一五行过重，需看是否失衡。此非作者原文。', source: 'program' }
  }
  if (rel === 'A生B' || rel === 'B生A') {
    return { note: '传统生克含义：相生则流通；生者泄气、被生者得助。非作者对该关系的专门论述。', source: 'tradition' }
  }
  return {
    note: '程序归纳：干支相互制约。作者案例倾向“受制约/偏弱”，但 2018 年亦有“相冲反而冲出机会”的说法。此非对该年的原文判断。',
    source: 'program',
  }
}

function countFire(chart: LichunChart): YearAnalysis['fireCounts'] {
  let transparent = 0
  let hidden = 0
  let wood = 0
  let fire = 0
  for (const pillar of chart.pillars) {
    if (isFireStem(pillar.stem)) {
      transparent += 1
      fire += 1
    } else if (STEM_ELEMENT[pillar.stem] === '木') {
      wood += 1
    }
    if (isFireBranch(pillar.branch)) fire += 1
    else if (BRANCH_ELEMENT[pillar.branch] === '木') wood += 1
    for (const hide of pillar.hidden) {
      if (isFireStem(hide)) {
        hidden += 1
        fire += 1
      } else if (STEM_ELEMENT[hide] === '木') {
        wood += 1
      }
    }
  }
  return { transparent, hidden, woodAndFire: wood + fire, wood }
}

export function fireLevelOf(chart: LichunChart): { level: FireLevel; notes: string[]; counts: YearAnalysis['fireCounts'] } {
  const counts = countFire(chart)
  const hasWoodShengFire = counts.wood > 0 && (counts.transparent + counts.hidden > 0)
  const notes = [
    `透干火 ${counts.transparent} 个`,
    `藏干火 ${counts.hidden} 个`,
    `四柱天干地支及藏干中木+火合计 ${counts.woodAndFire}`,
    hasWoodShengFire ? '有木且有火，视为木生火条件成立' : '木生火条件未同时出现',
    '阈值公开：透干火≥2 且有木生火 → 旺；木+火≥6 → 极旺。此为程序口径，非作者公式。',
  ]
  let level: FireLevel = '无火'
  if (counts.woodAndFire >= 6) level = '极旺'
  else if (counts.transparent >= 2 && hasWoodShengFire) level = '旺'
  else if (counts.transparent >= 1 || counts.hidden >= 2) level = '有火'
  else if (counts.transparent + counts.hidden > 0) level = '弱'
  return { level, notes, counts }
}

function yearFireTag(stem: string, branch: string): string {
  const tags: string[] = []
  if (isFireStem(stem)) tags.push('干火')
  if (isFireBranch(branch)) tags.push('支火')
  if (hiddenHasFire(branch)) tags.push('藏火')
  return tags.length ? tags.join('·') : '年柱不带火'
}

export function analyzeYear(year: number, ziHourChangesDay = false): YearAnalysis {
  const chart = getLichunChart(year, ziHourChangesDay)
  const stem = chart.yearPillar.slice(0, 1)
  const branch = chart.yearPillar.slice(1, 2)
  const stemElement = STEM_ELEMENT[stem]
  const branchElement = BRANCH_ELEMENT[branch]
  const rel = relationNote(stemElement, branchElement, year)
  const fire = fireLevelOf(chart)
  const nayin = nayinOf(chart.yearPillar)
  const fireChecks: FireCheck[] = [
    {
      id: 'stem',
      label: '年干带火',
      hit: isFireStem(stem),
      detail: isFireStem(stem) ? `年干${stem}属火` : `年干${stem}属${stemElement}`,
    },
    {
      id: 'branch',
      label: '年支带火',
      hit: isFireBranch(branch),
      detail: isFireBranch(branch) ? `年支${branch}属火` : `年支${branch}属${branchElement}`,
    },
    {
      id: 'hidden',
      label: '年支藏火',
      hit: hiddenHasFire(branch),
      detail: `藏干 ${(HIDDEN_STEMS[branch] ?? []).join('、') || '无'}`,
    },
    {
      id: 'nayin',
      label: '纳音带火（辅助，不计入主判断）',
      hit: NAYIN_FIRE.has(nayin),
      detail: `年柱纳音 ${nayin || '—'}。未找到作者用纳音判断带火的证据。`,
      auxiliary: true,
    },
    {
      id: 'chart',
      label: '立春格局火势',
      hit: fire.level !== '无火',
      detail: `等级：${fire.level}。作者判断“火”看立春四柱整体，不只看年柱两字。`,
    },
  ]
  const yearPillarHasFire = isFireStem(stem) || isFireBranch(branch) || hiddenHasFire(branch)
  const neighbors = []
  for (let y = year - 5; y <= year + 5; y += 1) {
    if (y < MIN_YEAR || y > MAX_YEAR) continue
    const other = getLichunChart(y)
    const oStem = other.yearPillar.slice(0, 1)
    const oBranch = other.yearPillar.slice(1, 2)
    neighbors.push({
      year: y,
      pillar: other.yearPillar,
      relation: relationLabel(STEM_ELEMENT[oStem], BRANCH_ELEMENT[oBranch]),
      fireTag: yearFireTag(oStem, oBranch),
    })
  }
  const index = jiaziIndex(chart.yearPillar)
  return {
    year,
    chart,
    yearPillar: chart.yearPillar,
    stem,
    branch,
    stemElement,
    branchElement,
    stemYinYang: STEM_YINYANG[stem],
    animal: BRANCH_ANIMAL[branch],
    hidden: HIDDEN_STEMS[branch] ?? [],
    nayin,
    relation: relationLabel(stemElement, branchElement),
    relationKey: elementRelation(stemElement, branchElement),
    relationNote: rel.note,
    relationSource: rel.source,
    bothFire: stemElement === '火' && branchElement === '火',
    fireChecks,
    yearPillarHasFire,
    fireLevel: fire.level,
    fireScoreNotes: fire.notes,
    fireCounts: fire.counts,
    neighborYears: neighbors,
    jiazi: {
      index: index + 1,
      prevYear: year - 60,
      nextYear: year + 60,
    },
    authorCase: authorCaseFor(year),
  }
}

export function fireSummaryLabel(analysis: YearAnalysis): string {
  if (analysis.bothFire) return '年柱带火（干支皆火）'
  if (analysis.yearPillarHasFire && analysis.fireCounts.transparent >= 2) {
    return `年柱带火，且立春四柱透干火 ${analysis.fireCounts.transparent} 个`
  }
  if (analysis.yearPillarHasFire) return '年柱带火'
  if (analysis.fireCounts.transparent >= 2) {
    return `年柱不带火，但立春四柱透干火 ${analysis.fireCounts.transparent} 个`
  }
  if (analysis.fireLevel === '无火') return '年柱与立春格局均未见火'
  return `年柱不带火，立春格局火势为「${analysis.fireLevel}」`
}
