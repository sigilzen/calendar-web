import { Solar } from 'lunar-javascript'
import { isTianKeDiChong } from '../ganzhiRelation'
import { getLichunChart, type LichunChart } from './pillars'
import { analyzeYear, fireSummaryLabel, type YearAnalysis } from './yearAnalysis'
import {
  BRANCH_ELEMENT,
  CONTROLS,
  ELEMENTS,
  GENERATES,
  HIDDEN_STEMS,
  INDUSTRY_BY_ELEMENT,
  STEM_ELEMENT,
  STEM_YINYANG,
  addElement,
  emptyCounts,
  type Element,
} from './wuxing'
import {
  branchInteractions,
  collectSanHe,
  isStemKeBidirectional,
  stemHe,
} from './relations'
import { PROGRAM_NOTE } from './sources'
import { authorCaseFor } from './authorCases'

export type StrengthLabel = '身强' | '偏强' | '中和' | '偏弱' | '身弱'
export type TenGod = '比肩' | '劫财' | '食神' | '伤官' | '偏财' | '正财' | '七杀' | '正官' | '偏印' | '正印' | '日主'

const JIE_MONTHS = [
  { jie: '立春', branch: '寅' },
  { jie: '惊蛰', branch: '卯' },
  { jie: '清明', branch: '辰' },
  { jie: '立夏', branch: '巳' },
  { jie: '芒种', branch: '午' },
  { jie: '小暑', branch: '未' },
  { jie: '立秋', branch: '申' },
  { jie: '白露', branch: '酉' },
  { jie: '寒露', branch: '戌' },
  { jie: '立冬', branch: '亥' },
  { jie: '大雪', branch: '子' },
  { jie: '小寒', branch: '丑' },
] as const

export interface TenGodItem {
  position: string
  stem: string
  god: TenGod
}

export interface MonthLuck {
  jie: string
  stamp: string
  monthPillar: string
  monthBranch: string
  monthElement: Element
  vsYear: string[]
  riskMonth: boolean
}

export interface ForecastResult {
  year: number
  chart: LichunChart
  analysis: YearAnalysis
  countsPlain: Record<Element, number>
  countsHidden: Record<Element, number>
  dayMaster: string
  dayElement: Element
  deLing: boolean
  support: number
  drain: number
  strength: StrengthLabel
  strengthRule: string
  tenGods: TenGodItem[]
  wealthElement: Element
  wealthVisible: boolean
  wealthRooted: boolean
  interactions: string[]
  yearMonthClash: boolean
  tags: string[]
  dominant: Element
  secondary: Element
  months: MonthLuck[]
  narrative: string
  industryHint: string
}

function tenGod(dayStem: string, otherStem: string): TenGod {
  if (dayStem === otherStem) return '比肩'
  const dayEl = STEM_ELEMENT[dayStem]
  const otherEl = STEM_ELEMENT[otherStem]
  const samePolarity = STEM_YINYANG[dayStem] === STEM_YINYANG[otherStem]
  if (dayEl === otherEl) return samePolarity ? '比肩' : '劫财'
  if (GENERATES[otherEl] === dayEl) return samePolarity ? '偏印' : '正印'
  if (GENERATES[dayEl] === otherEl) return samePolarity ? '食神' : '伤官'
  if (CONTROLS[dayEl] === otherEl) return samePolarity ? '偏财' : '正财'
  return samePolarity ? '七杀' : '正官'
}

function jieSolar(year: number, name: string): Solar | null {
  const anchors = [
    Solar.fromYmd(year, 2, 4),
    Solar.fromYmd(year, 6, 15),
    Solar.fromYmd(year, 12, 15),
    Solar.fromYmd(year + 1, 1, 10),
  ]
  for (const anchor of anchors) {
    const table = anchor.getLunar().getJieQiTable()
    const solar = table[name]
    if (!solar) continue
    if (name === '小寒') {
      if (solar.getYear() === year + 1) return solar
    } else if (solar.getYear() === year) {
      return solar
    }
  }
  return null
}

function monthPillarAt(solar: Solar): string {
  return Solar.fromYmdHms(
    solar.getYear(),
    solar.getMonth(),
    solar.getDay(),
    solar.getHour(),
    solar.getMinute(),
    solar.getSecond(),
  ).getLunar().getMonthInGanZhiExact()
}

function ranked(counts: Record<Element, number>): [Element, Element] {
  const sorted = [...ELEMENTS].sort((a, b) => counts[b] - counts[a] || ELEMENTS.indexOf(a) - ELEMENTS.indexOf(b))
  return [sorted[0], sorted[1]]
}

export function buildForecast(year: number, ziHourChangesDay = false): ForecastResult {
  const chart = getLichunChart(year, ziHourChangesDay)
  const analysis = analyzeYear(year, ziHourChangesDay)
  const countsPlain = emptyCounts()
  const countsHidden = emptyCounts()
  for (const pillar of chart.pillars) {
    addElement(countsPlain, STEM_ELEMENT[pillar.stem])
    addElement(countsPlain, BRANCH_ELEMENT[pillar.branch])
    addElement(countsHidden, STEM_ELEMENT[pillar.stem])
    addElement(countsHidden, BRANCH_ELEMENT[pillar.branch])
    for (const hide of pillar.hidden) addElement(countsHidden, STEM_ELEMENT[hide])
  }

  const dayMaster = chart.dayPillar.slice(0, 1)
  const dayElement = STEM_ELEMENT[dayMaster]
  const monthBranch = chart.monthPillar.slice(1, 2)
  const monthElement = BRANCH_ELEMENT[monthBranch]
  const deLing = monthElement === dayElement || GENERATES[monthElement] === dayElement

  let support = 0
  let drain = 0
  const consider = (element: Element) => {
    if (element === dayElement || GENERATES[element] === dayElement) support += 1
    else drain += 1
  }
  for (const pillar of chart.pillars) {
    consider(STEM_ELEMENT[pillar.stem])
    consider(BRANCH_ELEMENT[pillar.branch])
    for (const hide of HIDDEN_STEMS[pillar.branch] ?? []) consider(STEM_ELEMENT[hide])
  }
  // 日干本身计入生扶，避免把自己算成克泄耗。
  let strength: StrengthLabel = '中和'
  if (deLing && support >= drain + 2) strength = '身强'
  else if (support > drain) strength = '偏强'
  else if (support === drain) strength = '中和'
  else if (!deLing && drain >= support + 2) strength = '身弱'
  else strength = '偏弱'

  const tenGods: TenGodItem[] = [
    { position: '年干', stem: chart.yearPillar.slice(0, 1), god: tenGod(dayMaster, chart.yearPillar.slice(0, 1)) },
    { position: '月干', stem: chart.monthPillar.slice(0, 1), god: tenGod(dayMaster, chart.monthPillar.slice(0, 1)) },
    { position: '日干', stem: dayMaster, god: '日主' },
    { position: '时干', stem: chart.hourPillar.slice(0, 1), god: tenGod(dayMaster, chart.hourPillar.slice(0, 1)) },
  ]
  const wealthElement = CONTROLS[dayElement]
  const wealthVisible = tenGods.some((item) => item.god === '偏财' || item.god === '正财')
  const wealthRooted = chart.pillars.some((pillar) =>
    (HIDDEN_STEMS[pillar.branch] ?? []).some((hide) => STEM_ELEMENT[hide] === wealthElement),
  )

  const interactions: string[] = []
  const labels = chart.pillars
  for (let i = 0; i < labels.length; i += 1) {
    for (let j = i + 1; j < labels.length; j += 1) {
      const a = labels[i]
      const b = labels[j]
      if (isStemKeBidirectional(a.stem, b.stem)) {
        interactions.push(`${a.label}干${a.stem}与${b.label}干${b.stem}相克`)
      }
      const he = stemHe(a.stem, b.stem)
      if (he) interactions.push(`${a.label}干与${b.label}干${he}`)
      for (const item of branchInteractions(a.branch, b.branch)) {
        interactions.push(`${a.label}支与${b.label}支${item.label}（波动窗口，方向不固定）`)
      }
    }
  }
  interactions.push(...collectSanHe(chart.pillars.map((item) => item.branch)))
  const yearMonthClash = isTianKeDiChong(chart.monthPillar, chart.yearPillar)
  if (yearMonthClash) interactions.unshift(`年柱${chart.yearPillar}与月柱${chart.monthPillar}天克地冲`)

  const [dominant, secondary] = ranked(countsHidden)
  const tags: string[] = [`主导五行${dominant}`, `次主导${secondary}`]
  if (CONTROLS[dominant] === secondary || CONTROLS[secondary] === dominant) {
    tags.push('两强相激')
  }
  tags.push(`火势${analysis.fireLevel}`)
  const wealthCount = countsHidden[wealthElement]
  if (wealthCount >= 3 && (strength === '身弱' || strength === '偏弱')) tags.push('财旺身弱')
  for (const element of ELEMENTS) {
    if (countsHidden[element] >= 4) {
      const scarce = ELEMENTS.filter((other) => other !== element && countsHidden[other] <= 2)
      if (scarce.length) tags.push(`多夺少（${element}≥4，${scarce.join('、')}≤2）`)
    }
  }

  const yearBranch = chart.yearPillar.slice(1, 2)
  const months: MonthLuck[] = JIE_MONTHS.map((item) => {
    const solar = jieSolar(year, item.jie)
    const stamp = solar ? solar.toYmdHms() : ''
    const monthPillar = solar ? monthPillarAt(solar) : ''
    const branch = monthPillar.slice(1, 2) || item.branch
    const vsYear = branchInteractions(branch, yearBranch).map((hit) => hit.label)
    return {
      jie: item.jie,
      stamp,
      monthPillar,
      monthBranch: branch,
      monthElement: BRANCH_ELEMENT[branch],
      vsYear,
      riskMonth: vsYear.some((label) => label.includes('相冲')),
    }
  })

  const weakElements = ELEMENTS.filter((element) => countsHidden[element] <= 1)
  const industryHint = weakElements.length
    ? `格局中偏少的五行：${weakElements.join('、')}。对应行业仅作作者专栏归类参考：${weakElements.map((element) => `${element}—${INDUSTRY_BY_ELEMENT[element]}`).join('；')}`
    : '五行计数未见明显偏少项。行业倾向仍须结合喜用，不能单凭计数下结论。'

  const author = authorCaseFor(year)
  const narrative = [
    `${year}年立春四柱为${chart.yearPillar} ${chart.monthPillar} ${chart.dayPillar} ${chart.hourPillar}，日主${dayMaster}${dayElement}，${deLing ? '得令' : '失令'}，五行${dominant}偏多。`,
    `日主强弱程序判断为「${strength}」（生扶${support}、克泄耗${drain}）。财星为${wealthElement}，${wealthVisible ? '财星透干' : '财星未透干'}，${wealthRooted ? '有根' : '根气不显'}。`,
    `${fireSummaryLabel(analysis)}。`,
    tags.includes('财旺身弱') ? '程序标签出现“财旺身弱”，作者用语中有“财来财去”“吃力而所获不多”一类表述，此处仅作对照。' : '',
    months.filter((item) => item.riskMonth).length
      ? `月支冲年支的月份：${months.filter((item) => item.riskMonth).map((item) => item.jie).join('、')}。按 2009 年作者案例，这类月份标为风险提示月，不给出涨跌方向。`
      : '本年十二节令月未见月支冲年支。',
    author ? `该年有作者公开论述，见下方原文摘要。` : '本次未找到该年作者年度五行论述。',
    PROGRAM_NOTE,
  ].filter(Boolean).join(' ')

  return {
    year,
    chart,
    analysis,
    countsPlain,
    countsHidden,
    dayMaster,
    dayElement,
    deLing,
    support,
    drain,
    strength,
    strengthRule: '阈值公开：得令且生扶≥克泄耗+2 → 身强；生扶>克泄耗 → 偏强；相等 → 中和；失令且克泄耗≥生扶+2 → 身弱；其余 → 偏弱。计入天干、地支与藏干。',
    tenGods,
    wealthElement,
    wealthVisible,
    wealthRooted,
    interactions,
    yearMonthClash,
    tags,
    dominant,
    secondary,
    months,
    narrative,
    industryHint,
  }
}
