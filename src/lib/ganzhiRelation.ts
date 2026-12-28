export const HEAVENLY_STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const
export const EARTHLY_BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const

const STEM_ELEMENTS = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'] as const

const ELEMENT_CONTROLS: Record<(typeof STEM_ELEMENTS)[number], (typeof STEM_ELEMENTS)[number]> = {
  木: '土',
  土: '水',
  水: '火',
  火: '金',
  金: '木',
}

export type PillarKind = '日' | '月'

export interface TianKeDiChong {
  pillar: string
  yearPillar: string
  kind: PillarKind
  stemKe: string
  branchChong: string
  tooltip: string
  detail: string
}

export function splitPillar(pillar: string): { stem: string; branch: string } {
  return {
    stem: pillar.slice(0, 1),
    branch: pillar.slice(1, 2),
  }
}

export function stemIndex(stem: string): number {
  return HEAVENLY_STEMS.indexOf(stem as (typeof HEAVENLY_STEMS)[number])
}

export function branchIndex(branch: string): number {
  return EARTHLY_BRANCHES.indexOf(branch as (typeof EARTHLY_BRANCHES)[number])
}

/** 天干五行相克（双向，且阴阳同性）：(idxA - idxB + 10) % 10 === 4 || === 6 */
export function isStemKe(stemA: string, stemB: string): boolean {
  const idxA = stemIndex(stemA)
  const idxB = stemIndex(stemB)
  if (idxA < 0 || idxB < 0) return false
  const delta = (idxA - idxB + 10) % 10
  return delta === 4 || delta === 6
}

/** 地支六冲：(idxA - idxB + 12) % 12 === 6 */
export function isBranchChong(branchA: string, branchB: string): boolean {
  const idxA = branchIndex(branchA)
  const idxB = branchIndex(branchB)
  if (idxA < 0 || idxB < 0) return false
  return (idxA - idxB + 12) % 12 === 6
}

/** 天克地冲 = 天干相克 AND 地支六冲 */
export function isTianKeDiChong(pillarA: string, pillarB: string): boolean {
  const a = splitPillar(pillarA)
  const b = splitPillar(pillarB)
  return isStemKe(a.stem, b.stem) && isBranchChong(a.branch, b.branch)
}

function stemElement(stem: string): (typeof STEM_ELEMENTS)[number] | '' {
  const idx = stemIndex(stem)
  return idx < 0 ? '' : STEM_ELEMENTS[idx]
}

function stemKePhrase(stemA: string, stemB: string): string {
  const elementA = stemElement(stemA)
  const elementB = stemElement(stemB)
  if (!elementA || !elementB) return ''
  if (ELEMENT_CONTROLS[elementA] === elementB) {
    return `${stemA}${elementA}克${stemB}${elementB}`
  }
  if (ELEMENT_CONTROLS[elementB] === elementA) {
    return `${stemB}${elementB}克${stemA}${elementA}`
  }
  return ''
}

export function describeTianKeDiChong(
  pillar: string,
  yearPillar: string,
  kind: PillarKind,
): TianKeDiChong | null {
  if (!isTianKeDiChong(pillar, yearPillar)) return null
  const a = splitPillar(pillar)
  const b = splitPillar(yearPillar)
  const stemKe = stemKePhrase(a.stem, b.stem)
  const branchChong = `${a.branch}${b.branch}相冲`
  const unit = kind === '日' ? '日' : '月'
  return {
    pillar,
    yearPillar,
    kind,
    stemKe,
    branchChong,
    tooltip: `${pillar}${unit} 与 ${yearPillar}年 天克地冲（${stemKe} · ${branchChong}）`,
    detail: `${kind}柱天克地冲：${pillar}${unit} 冲克 ${yearPillar}年（${stemKe} · ${branchChong}）`,
  }
}
