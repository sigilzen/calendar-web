import { EARTHLY_BRANCHES, HEAVENLY_STEMS, branchIndex, splitPillar, stemIndex } from '../ganzhiRelation'

export const ELEMENTS = ['木', '火', '土', '金', '水'] as const
export type Element = (typeof ELEMENTS)[number]
export type YinYang = '阳' | '阴'

export const STEM_ELEMENT: Record<string, Element> = {
  甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土',
  己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水',
}

export const STEM_YINYANG: Record<string, YinYang> = {
  甲: '阳', 乙: '阴', 丙: '阳', 丁: '阴', 戊: '阳',
  己: '阴', 庚: '阳', 辛: '阴', 壬: '阳', 癸: '阴',
}

export const BRANCH_ELEMENT: Record<string, Element> = {
  子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火',
  午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水',
}

export const BRANCH_ANIMAL: Record<string, string> = {
  子: '鼠', 丑: '牛', 寅: '虎', 卯: '兔', 辰: '龙', 巳: '蛇',
  午: '马', 未: '羊', 申: '猴', 酉: '鸡', 戌: '狗', 亥: '猪',
}

/** 地支藏干【传统通例】；亥藏壬、甲。 */
export const HIDDEN_STEMS: Record<string, string[]> = {
  子: ['癸'],
  丑: ['己', '癸', '辛'],
  寅: ['甲', '丙', '戊'],
  卯: ['乙'],
  辰: ['戊', '乙', '癸'],
  巳: ['丙', '庚', '戊'],
  午: ['丁', '己'],
  未: ['己', '丁', '乙'],
  申: ['庚', '壬', '戊'],
  酉: ['辛'],
  戌: ['戊', '辛', '丁'],
  亥: ['壬', '甲'],
}

export const GENERATES: Record<Element, Element> = {
  木: '火', 火: '土', 土: '金', 金: '水', 水: '木',
}

export const CONTROLS: Record<Element, Element> = {
  木: '土', 土: '水', 水: '火', 火: '金', 金: '木',
}

export type ElementRelation =
  | '比和'
  | 'A生B'
  | 'B生A'
  | 'A克B'
  | 'B克A'

export const NAYIN_FIRE = new Set(['炉中火', '山头火', '霹雳火', '山下火', '覆灯火', '天上火'])

const NAYIN_PAIRS: Array<[string, string, string]> = [
  ['甲子', '乙丑', '海中金'],
  ['丙寅', '丁卯', '炉中火'],
  ['戊辰', '己巳', '大林木'],
  ['庚午', '辛未', '路旁土'],
  ['壬申', '癸酉', '剑锋金'],
  ['甲戌', '乙亥', '山头火'],
  ['丙子', '丁丑', '涧下水'],
  ['戊寅', '己卯', '城头土'],
  ['庚辰', '辛巳', '白蜡金'],
  ['壬午', '癸未', '杨柳木'],
  ['甲申', '乙酉', '泉中水'],
  ['丙戌', '丁亥', '屋上土'],
  ['戊子', '己丑', '霹雳火'],
  ['庚寅', '辛卯', '松柏木'],
  ['壬辰', '癸巳', '长流水'],
  ['甲午', '乙未', '沙中金'],
  ['丙申', '丁酉', '山下火'],
  ['戊戌', '己亥', '平地木'],
  ['庚子', '辛丑', '壁上土'],
  ['壬寅', '癸卯', '金箔金'],
  ['甲辰', '乙巳', '覆灯火'],
  ['丙午', '丁未', '天河水'],
  ['戊申', '己酉', '大驿土'],
  ['庚戌', '辛亥', '钗钏金'],
  ['壬子', '癸丑', '桑柘木'],
  ['甲寅', '乙卯', '大溪水'],
  ['丙辰', '丁巳', '沙中土'],
  ['戊午', '己未', '天上火'],
  ['庚申', '辛酉', '石榴木'],
  ['壬戌', '癸亥', '大海水'],
]

const NAYIN_MAP = new Map<string, string>()
for (const [a, b, name] of NAYIN_PAIRS) {
  NAYIN_MAP.set(a, name)
  NAYIN_MAP.set(b, name)
}

export const JIAZI: string[] = Array.from({ length: 60 }, (_, index) => {
  return `${HEAVENLY_STEMS[index % 10]}${EARTHLY_BRANCHES[index % 12]}`
})

export function nayinOf(pillar: string): string {
  return NAYIN_MAP.get(pillar) ?? ''
}

export function jiaziIndex(pillar: string): number {
  return JIAZI.indexOf(pillar)
}

export function elementRelation(a: Element, b: Element): ElementRelation {
  if (a === b) return '比和'
  if (GENERATES[a] === b) return 'A生B'
  if (GENERATES[b] === a) return 'B生A'
  if (CONTROLS[a] === b) return 'A克B'
  return 'B克A'
}

export function relationLabel(stemEl: Element, branchEl: Element): string {
  const rel = elementRelation(stemEl, branchEl)
  if (rel === '比和') return `比和（${stemEl}${branchEl}同类）`
  if (rel === 'A生B') return `年干${stemEl}生年支${branchEl}`
  if (rel === 'B生A') return `年支${branchEl}生年干${stemEl}`
  if (rel === 'A克B') return `年干${stemEl}克年支${branchEl}`
  return `年支${branchEl}克年干${stemEl}`
}

export function generatedBy(element: Element): Element {
  return (Object.entries(GENERATES).find(([, next]) => next === element)?.[0] ?? '木') as Element
}

export function controlledBy(element: Element): Element {
  return (Object.entries(CONTROLS).find(([, next]) => next === element)?.[0] ?? '木') as Element
}

export function emptyCounts(): Record<Element, number> {
  return { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 }
}

export function addElement(counts: Record<Element, number>, element: Element | undefined, n = 1): void {
  if (!element) return
  counts[element] += n
}

export function stemElement(stem: string): Element | undefined {
  return STEM_ELEMENT[stem]
}

export function branchElement(branch: string): Element | undefined {
  return BRANCH_ELEMENT[branch]
}

export function isFireStem(stem: string): boolean {
  return stem === '丙' || stem === '丁'
}

export function isFireBranch(branch: string): boolean {
  return branch === '巳' || branch === '午'
}

export function hiddenHasFire(branch: string): boolean {
  return (HIDDEN_STEMS[branch] ?? []).some(isFireStem)
}

export function pillarParts(pillar: string): { stem: string; branch: string } {
  return splitPillar(pillar)
}

export function isValidStem(stem: string): boolean {
  return stemIndex(stem) >= 0
}

export function isValidBranch(branch: string): boolean {
  return branchIndex(branch) >= 0
}

export const INDUSTRY_BY_ELEMENT: Record<Element, string> = {
  火: '科技、电子、通信、网络、网络传媒、锂电池、照明、军工、能源、石油、煤炭、电力、天然气、科创、创投、电信、航空；新股与部分中小盘题材；国企改革',
  金: '有色金属、黄金、钢铁、机械、金融/银行；绩优权重股',
  水: '大消费、白酒；“一带一路”、贸易等概念',
  木: '环保、传媒、农林渔牧、生物医药（也带土）',
  土: '房地产、基建类',
}

export const INDUSTRY_NOTES = [
  '航天军工兼有火、金两属性；科技兼有火、金属性。',
  '行业归类据黄智华公开发表的年度文章归纳，不是完整行业分类表。',
]
