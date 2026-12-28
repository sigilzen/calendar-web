import { branchIndex, isBranchChong, isStemKe, stemIndex } from '../ganzhiRelation'

export type PairKind = '天干' | '地支'

export interface NamedPair {
  a: string
  b: string
  name: string
}

const STEM_HE: Array<[string, string, string]> = [
  ['甲', '己', '甲己合土'],
  ['乙', '庚', '乙庚合金'],
  ['丙', '辛', '丙辛合水'],
  ['丁', '壬', '丁壬合木'],
  ['戊', '癸', '戊癸合火'],
]

const BRANCH_LIUHE: Array<[string, string, string]> = [
  ['子', '丑', '子丑合'],
  ['寅', '亥', '寅亥合'],
  ['卯', '戌', '卯戌合'],
  ['辰', '酉', '辰酉合'],
  ['巳', '申', '巳申合'],
  ['午', '未', '午未合'],
]

const BRANCH_HAI: Array<[string, string]> = [
  ['子', '未'], ['丑', '午'], ['寅', '巳'], ['卯', '辰'], ['申', '亥'], ['酉', '戌'],
]

const BRANCH_PO: Array<[string, string]> = [
  ['子', '酉'], ['卯', '午'], ['辰', '丑'], ['未', '戌'], ['寅', '亥'], ['巳', '申'],
]

export const SANHE: Array<{ branches: [string, string, string]; element: string; name: string }> = [
  { branches: ['申', '子', '辰'], element: '水', name: '申子辰三合水' },
  { branches: ['亥', '卯', '未'], element: '木', name: '亥卯未三合木' },
  { branches: ['寅', '午', '戌'], element: '火', name: '寅午戌三合火' },
  { branches: ['巳', '酉', '丑'], element: '金', name: '巳酉丑三合金' },
]

export const SANHUI: Array<{ branches: [string, string, string]; element: string; name: string }> = [
  { branches: ['寅', '卯', '辰'], element: '木', name: '寅卯辰三会木' },
  { branches: ['巳', '午', '未'], element: '火', name: '巳午未三会火' },
  { branches: ['申', '酉', '戌'], element: '金', name: '申酉戌三会金' },
  { branches: ['亥', '子', '丑'], element: '水', name: '亥子丑三会水' },
]

function pairMatch(a: string, b: string, x: string, y: string): boolean {
  return (a === x && b === y) || (a === y && b === x)
}

export function stemHe(a: string, b: string): string | null {
  const hit = STEM_HE.find(([x, y]) => pairMatch(a, b, x, y))
  return hit ? hit[2] : null
}

export function branchLiuHe(a: string, b: string): string | null {
  const hit = BRANCH_LIUHE.find(([x, y]) => pairMatch(a, b, x, y))
  return hit ? hit[2] : null
}

export function branchHai(a: string, b: string): boolean {
  return BRANCH_HAI.some(([x, y]) => pairMatch(a, b, x, y))
}

export function branchPo(a: string, b: string): boolean {
  return BRANCH_PO.some(([x, y]) => pairMatch(a, b, x, y))
}

export function branchXing(a: string, b: string): string | null {
  if (a === b && ['辰', '午', '酉', '亥'].includes(a)) return `${a}${b}自刑`
  if (pairMatch(a, b, '子', '卯')) return '子卯无礼之刑'
  const wuEn = new Set(['寅', '巳', '申'])
  if (a !== b && wuEn.has(a) && wuEn.has(b)) return '寅巳申无恩之刑'
  const shiShi = new Set(['丑', '戌', '未'])
  if (a !== b && shiShi.has(a) && shiShi.has(b)) return '丑戌未恃势之刑'
  return null
}

export function isStemKeBidirectional(a: string, b: string): boolean {
  return isStemKe(a, b)
}

export { isBranchChong, stemIndex, branchIndex }

export interface BranchInteraction {
  kind: '冲' | '合' | '刑' | '害' | '破'
  label: string
}

export function branchInteractions(a: string, b: string): BranchInteraction[] {
  const list: BranchInteraction[] = []
  if (isBranchChong(a, b)) list.push({ kind: '冲', label: `${a}${b}相冲` })
  const he = branchLiuHe(a, b)
  if (he) list.push({ kind: '合', label: he })
  const xing = branchXing(a, b)
  if (xing) list.push({ kind: '刑', label: xing })
  if (branchHai(a, b)) list.push({ kind: '害', label: `${a}${b}相害` })
  if (branchPo(a, b)) list.push({ kind: '破', label: `${a}${b}相破` })
  return list
}

export function collectSanHe(branches: string[]): string[] {
  const set = new Set(branches)
  const notes: string[] = []
  for (const item of SANHE) {
    const present = item.branches.filter((branch) => set.has(branch))
    if (present.length === 3) notes.push(item.name)
    else if (present.length === 2) notes.push(`${present.join('')}半三合${item.element}`)
  }
  for (const item of SANHUI) {
    const present = item.branches.filter((branch) => set.has(branch))
    if (present.length === 3) notes.push(item.name)
  }
  return notes
}

export const QUICK_STEM_HE = STEM_HE.map(([, , name]) => name)
export const QUICK_LIUHE = BRANCH_LIUHE.map(([, , name]) => name)
export const QUICK_CHONG = ['子午冲', '丑未冲', '寅申冲', '卯酉冲', '辰戌冲', '巳亥冲']
export const QUICK_HAI = BRANCH_HAI.map(([a, b]) => `${a}${b}害`)
export const QUICK_PO = BRANCH_PO.map(([a, b]) => `${a}${b}破`)
export const QUICK_XING = ['寅巳申无恩之刑', '丑戌未恃势之刑', '子卯无礼之刑', '辰午酉亥自刑']
