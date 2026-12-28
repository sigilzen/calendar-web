import { MAX_YEAR, MIN_YEAR } from '../year'
import {
  TRIGRAMS,
  flipBit,
  getCuoGua,
  getHexagramByBits,
  getHexagramByName,
  getHuGua,
  getZongGua,
  type HexagramInfo,
  type TrigramInfo,
} from './hexagrams'
import { JIAZI, elementRelation, type Element } from './wuxing'
import { analyzeYear, type YearAnalysis } from './yearAnalysis'

/**
 * 先天六十四卦圆图去乾、坤、坎、离四正卦，自复起顺行至剥终（60卦）
 * 0..14 阳息前半周，15..29 阳息后半周，30..44 阴消前半周，45..59 阴消后半周
 */
export const CONGENITAL_60_SEQUENCE: readonly string[] = [
  // 0..14 阳半周前段
  '复', '颐', '屯', '益', '震', '噬嗑', '随', '无妄', '明夷', '贲', '既济', '家人', '丰', '革', '同人',
  // 15..29 阳半周后段
  '临', '损', '节', '中孚', '归妹', '睽', '兑', '履', '泰', '大畜', '需', '小畜', '大壮', '大有', '夬',
  // 30..44 阴半周前段
  '姤', '大过', '鼎', '恒', '巽', '井', '蛊', '升', '讼', '困', '未济', '解', '涣', '蒙', '师',
  // 45..59 阴半周后段
  '遁', '咸', '旅', '小过', '渐', '蹇', '艮', '谦', '否', '萃', '晋', '豫', '观', '比', '剥',
] as const

export interface ShiPeriodDef {
  startYear: number
  endYear: number
  shortName: string
  startIndex: number
  changedLine: string
}

/** 覆盖 1900–2100 的四个 60 年世卦区间（同属午会·姤运 1744–2103） */
export const SHI_PERIODS: readonly ShiPeriodDef[] = [
  { startYear: 1864, endYear: 1923, shortName: '讼', startIndex: 38, changedLine: '姤三爻变' },
  { startYear: 1924, endYear: 1983, shortName: '巽', startIndex: 34, changedLine: '姤四爻变' },
  { startYear: 1984, endYear: 2043, shortName: '鼎', startIndex: 32, changedLine: '姤五爻变' },
  { startYear: 2044, endYear: 2103, shortName: '大过', startIndex: 31, changedLine: '姤上爻变' },
] as const

const LINE_CHANGE_LABELS = ['初爻变', '二爻变', '三爻变', '四爻变', '五爻变', '上爻变'] as const

export interface XunInfo {
  index: number
  label: string
  lineLabel: string
  startYear: number
  endYear: number
  range: string
  hexagram: HexagramInfo
}

export interface ShiYearRow {
  year: number
  pillar: string
  hexagram: HexagramInfo
  seqIndex: number
  inRange: boolean
}

export interface ShiDecadeGroup {
  xun: XunInfo
  years: ShiYearRow[]
}

export interface CombinedGuaAnalysis {
  upperLowerRelation: string
  upperLowerNote: string
  guaElements: Element[]
  ganzhiInteraction: string
  fireResonance: string
  halfCycleNote: string
  annualOverview: string
  marketRhythmRef: string
}

export interface ZhiNianGuaReport {
  year: number
  yearAnalysis: YearAnalysis
  hui: {
    name: string
    range: string
    hexagram: HexagramInfo
  }
  yun: {
    name: string
    range: string
    hexagram: HexagramInfo
  }
  shi: {
    startYear: number
    endYear: number
    range: string
    changedLine: string
    startIndex: number
    hexagram: HexagramInfo
  }
  xun: XunInfo
  nian: {
    seqIndex: number
    half: '阳息半周' | '阴消半周'
    halfQuadrant: string
    hexagram: HexagramInfo
    yangCount: number
    yinCount: number
    upperTrigram: TrigramInfo
    lowerTrigram: TrigramInfo
    huGua: HexagramInfo
    cuoGua: HexagramInfo
    zongGua: HexagramInfo
  }
  combined: CombinedGuaAnalysis
  neighbors: Array<{
    year: number
    pillar: string
    hexagram: HexagramInfo
    seqIndex: number
  }>
  shiTable: ShiDecadeGroup[]
}

export function jiaziForYear(year: number): string {
  const idx = (((year - 1984) % 60) + 60) % 60
  return JIAZI[idx]
}

export function findShiPeriod(year: number): ShiPeriodDef {
  const found = SHI_PERIODS.find((p) => year >= p.startYear && year <= p.endYear)
  if (!found) {
    throw new Error(`Year ${year} out of supported 皇极经世 range (1864–2103)`)
  }
  return found
}

export function getXunGua(shiHex: HexagramInfo, decadeIndex: number): HexagramInfo {
  if (decadeIndex < 0 || decadeIndex > 5) {
    throw new Error(`Invalid decadeIndex: ${decadeIndex}`)
  }
  return getHexagramByBits(flipBit(shiHex.bits, decadeIndex))
}

export function getYearHexagram(year: number): {
  hexagram: HexagramInfo
  seqIndex: number
  shi: ShiPeriodDef
} {
  const shi = findShiPeriod(year)
  const seqIndex = (shi.startIndex + (year - shi.startYear)) % 60
  const hexagram = getHexagramByName(CONGENITAL_60_SEQUENCE[seqIndex])
  return { hexagram, seqIndex, shi }
}

function buildXunInfo(shi: ShiPeriodDef, shiHex: HexagramInfo, decadeIndex: number): XunInfo {
  const startYear = shi.startYear + decadeIndex * 10
  const endYear = startYear + 9
  return {
    index: decadeIndex,
    label: `第 ${decadeIndex + 1} 旬`,
    lineLabel: LINE_CHANGE_LABELS[decadeIndex],
    startYear,
    endYear,
    range: `${startYear}–${endYear}`,
    hexagram: getXunGua(shiHex, decadeIndex),
  }
}

function describeUpperLowerRelation(upper: TrigramInfo, lower: TrigramInfo): { label: string; note: string } {
  const rel = elementRelation(upper.element, lower.element)
  if (rel === '比和') {
    return {
      label: `上下比和（${upper.element}与${lower.element}同类）`,
      note: `上卦${upper.name}（${upper.nature}·${upper.element}）与下卦${lower.name}（${lower.nature}·${lower.element}）同气相求，主势能集中、方向相对一致。`,
    }
  }
  if (rel === 'A生B') {
    return {
      label: `上卦生下卦（${upper.element}生${lower.element}）`,
      note: `上卦${upper.name}（${upper.element}）向下滋养下卦${lower.name}（${lower.element}），外势惠及内基，偏重承接与蓄势。`,
    }
  }
  if (rel === 'B生A') {
    return {
      label: `下卦生上卦（${lower.element}生${upper.element}）`,
      note: `下卦${lower.name}（${lower.element}）向上生发上卦${upper.name}（${upper.element}），内生动力较足，利于顺势向上展开。`,
    }
  }
  if (rel === 'A克B') {
    return {
      label: `上卦克下卦（${upper.element}克${lower.element}）`,
      note: `上卦${upper.name}（${upper.element}）制约下卦${lower.name}（${lower.element}），外部环境或上方压力偏强，宜重视防守与节奏控制。`,
    }
  }
  return {
    label: `下卦克上卦（${lower.element}克${upper.element}）`,
    note: `下卦${lower.name}（${lower.element}）上克上卦${upper.name}（${upper.element}），内部冲动与外部格局存在摩擦，易现结构分化与反复博弈。`,
  }
}

function buildCombinedAnalysis(
  ya: YearAnalysis,
  hex: HexagramInfo,
  upper: TrigramInfo,
  lower: TrigramInfo,
  half: '阳息半周' | '阴消半周',
  yangCount: number,
  yinCount: number,
): CombinedGuaAnalysis {
  const ul = describeUpperLowerRelation(upper, lower)
  const guaElements: Element[] = upper.element === lower.element ? [upper.element] : [upper.element, lower.element]
  const yearElements = new Set<Element>([ya.stemElement, ya.branchElement])

  const shared = guaElements.filter((el) => yearElements.has(el))
  const guaHasFire = upper.element === '火' || lower.element === '火'
  const guaHasWood = upper.element === '木' || lower.element === '木'

  let ganzhiInteraction: string
  if (shared.length > 0) {
    ganzhiInteraction = `流年${ya.yearPillar}（${ya.stemElement}${ya.branchElement}，${ya.relation}）与值年卦上下五行（${upper.element}/${lower.element}）同见「${shared.join('、')}」，卦气与岁气共振，主相关五行意象在当年表现更为突出。`
  } else {
    const stemToUpper = elementRelation(ya.stemElement, upper.element)
    const branchToLower = elementRelation(ya.branchElement, lower.element)
    ganzhiInteraction = `流年${ya.yearPillar}（${ya.stemElement}${ya.branchElement}）与值年卦（上${upper.element}下${lower.element}）五行分属不同象类（年干对外卦呈${stemToUpper}，年支对内卦呈${branchToLower}），主年度主线多呈交替轮动、内外牵制。`
  }

  let fireResonance: string
  if (guaHasFire && ya.yearPillarHasFire) {
    fireResonance = `值年卦带离火（${upper.element === '火' ? '上离' : ''}${lower.element === '火' ? (upper.element === '火' ? '兼下离' : '下离') : ''}）且流年${ya.yearPillar}本身有火（火势：${ya.fireLevel}），火象双重叠加，参考黄智华火象研究口径，易对应人气活跃或阶段性情绪放大，同时须防过热回撤。`
  } else if (guaHasFire && !ya.yearPillarHasFire) {
    fireResonance = `流年${ya.yearPillar}年柱本身无明火（火势：${ya.fireLevel}），但值年卦含离火之象，体现为结构性或阶段性局部亮点，而非全面单边亢奋。`
  } else if (!guaHasFire && ya.yearPillarHasFire) {
    fireResonance = `流年${ya.yearPillar}带火（火势：${ya.fireLevel}），而值年卦为上${upper.name}（${upper.element}）下${lower.name}（${lower.element}）${guaHasWood ? '，卦中含木可间接助火' : '，卦象本身偏稳敛或非火象'}，岁气热情与卦象节奏需结合把握。`
  } else {
    fireResonance = `流年${ya.yearPillar}（火势：${ya.fireLevel}）与值年卦（上${upper.element}下${lower.element}）均不以明火为主，整体偏重基本面沉淀、轮动修整或周期蓄势。`
  }

  const halfCycleNote =
    half === '阳息半周'
      ? `当前位于先天圆图「阳息半周」（自复至夬，共30年，本卦 ${yangCount} 阳 ${yinCount} 阴），大周期偏阳气渐长、生发扩张之象。`
      : `当前位于先天圆图「阴消半周」（自姤至剥，共30年，本卦 ${yangCount} 阳 ${yinCount} 阴），大周期偏阴气渐长、收敛整固之象。`

  const annualOverview = `${ya.year} 年（${ya.yearPillar}）值年卦为「${hex.fullName}」（${hex.theme}），${ul.label}；与流年「${ya.relation}」合参，宜围绕「${hex.xiangci}」所提示的处世与节奏原则审势应对。`

  const marketRhythmRef =
    half === '阳息半周'
      ? `阳息半周叠加${hex.fullName}（${hex.theme}），市场节奏参考上偏重顺势挖掘阶段主线与结构性扩张机会，但若遇上克下或阳盛之卦，仍须警惕高位分歧与获利回吐。`
      : `阴消半周叠加${hex.fullName}（${hex.theme}），市场节奏参考上偏重防守反击、去伪存真与区间波段思维，宜在回落整理中耐心等待结构转机。`

  return {
    upperLowerRelation: ul.label,
    upperLowerNote: ul.note,
    guaElements,
    ganzhiInteraction,
    fireResonance,
    halfCycleNote,
    annualOverview,
    marketRhythmRef,
  }
}

export const HUANG_2020_MINGYI_CASE = {
  year: 2020,
  pillar: '庚子',
  hexagramName: '地火明夷',
  articleTitle: '《“地火明夷”市场等待曙光》',
  summary:
    '黄智华于 2020 庚子年专栏中援引《皇极经世》值年卦「地火明夷」（上坤下离，明入地中），指出上半年市场经受冲击与晦暗考验，需守正待时、等待黎明曙光；与本页采用的 1984 甲子起火风鼎、2012 壬辰起地雷复之通行排法完全吻合。',
}

export function getZhiNianGua(year: number): ZhiNianGuaReport {
  const ya = analyzeYear(year)
  const { hexagram, seqIndex, shi } = getYearHexagram(year)
  const shiHex = getHexagramByName(shi.shortName)
  const decadeIndex = Math.floor((year - shi.startYear) / 10)
  const xun = buildXunInfo(shi, shiHex, decadeIndex)

  const upperTrigram = TRIGRAMS[hexagram.upper]
  const lowerTrigram = TRIGRAMS[hexagram.lower]
  const yangCount = hexagram.bits.filter((b) => b === 1).length
  const yinCount = 6 - yangCount
  const half: '阳息半周' | '阴消半周' = seqIndex < 30 ? '阳息半周' : '阴消半周'
  const halfQuadrant =
    seqIndex < 15
      ? '阳息前半周（复→同人）'
      : seqIndex < 30
        ? '阳息后半周（临→夬）'
        : seqIndex < 45
          ? '阴消前半周（姤→师）'
          : '阴消后半周（遁→剥）'

  const combined = buildCombinedAnalysis(ya, hexagram, upperTrigram, lowerTrigram, half, yangCount, yinCount)

  const neighbors: ZhiNianGuaReport['neighbors'] = []
  for (let delta = -2; delta <= 2; delta += 1) {
    const y = year + delta
    if (y < MIN_YEAR || y > MAX_YEAR) continue
    const ny = getYearHexagram(y)
    neighbors.push({
      year: y,
      pillar: jiaziForYear(y),
      hexagram: ny.hexagram,
      seqIndex: ny.seqIndex,
    })
  }

  const shiTable: ShiDecadeGroup[] = Array.from({ length: 6 }, (_, dIdx) => {
    const x = buildXunInfo(shi, shiHex, dIdx)
    const years: ShiYearRow[] = Array.from({ length: 10 }, (_, offset) => {
      const y = x.startYear + offset
      const ny = getYearHexagram(y)
      return {
        year: y,
        pillar: jiaziForYear(y),
        hexagram: ny.hexagram,
        seqIndex: ny.seqIndex,
        inRange: y >= MIN_YEAR && y <= MAX_YEAR,
      }
    })
    return { xun: x, years }
  })

  return {
    year,
    yearAnalysis: ya,
    hui: {
      name: '午会（第 7 会）',
      range: '正卦 / 统领卦',
      hexagram: getHexagramByName('大过'),
    },
    yun: {
      name: '姤运',
      range: '1744–2103（360年）',
      hexagram: getHexagramByName('姤'),
    },
    shi: {
      startYear: shi.startYear,
      endYear: shi.endYear,
      range: `${shi.startYear}–${shi.endYear}`,
      changedLine: shi.changedLine,
      startIndex: shi.startIndex,
      hexagram: shiHex,
    },
    xun,
    nian: {
      seqIndex,
      half,
      halfQuadrant,
      hexagram,
      yangCount,
      yinCount,
      upperTrigram,
      lowerTrigram,
      huGua: getHuGua(hexagram),
      cuoGua: getCuoGua(hexagram),
      zongGua: getZongGua(hexagram),
    },
    combined,
    neighbors,
    shiTable,
  }
}
