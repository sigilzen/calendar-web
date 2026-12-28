export interface BaguaStage {
  gua: string
  name: string
  stage: string
  principle: string
  role: 'buy' | 'sell' | 'watch' | 'short'
}

export const BAGUA_STAGES: BaguaStage[] = [
  { gua: '坤', name: '坤为地', stage: '底部构筑', principle: '否极泰来 遍地是黄金（买股原则）', role: 'buy' },
  { gua: '离', name: '离为火', stage: '上升启动', principle: '发火有时 捕捉龙头（买股原则）', role: 'buy' },
  { gua: '震', name: '震为雷', stage: '主升段', principle: '加速拉升板块轮涨（买股原则）', role: 'buy' },
  { gua: '乾', name: '乾为天', stage: '筑顶', principle: '盛极而衰 多头末日（卖股原则）', role: 'sell' },
  { gua: '兑', name: '兑为金', stage: '破位下跌启动', principle: '破位杀跌 控制风险（卖股原则）', role: 'sell' },
  { gua: '坎', name: '坎为水', stage: '主跌段', principle: '长流不息 险上加险（卖股原则）', role: 'sell' },
  { gua: '艮', name: '艮为山', stage: '中途整理', principle: '山外有山观望市道（买卖原则）', role: 'watch' },
  { gua: '巽', name: '巽为风', stage: '快速波动 / 短线', principle: '追逐涨停 短线是“金”（短线买卖原则）', role: 'short' },
]

export function splitLevels(low: number, high: number, parts: number): number[] {
  if (!Number.isFinite(low) || !Number.isFinite(high) || parts <= 0) return []
  const span = high - low
  return Array.from({ length: parts + 1 }, (_, index) => Number((low + (span * index) / parts).toFixed(4)))
}

export function expandLevels(low: number, high: number, steps = 8): { up: number[]; down: number[] } {
  const unit = (high - low) / 8
  return {
    up: Array.from({ length: steps }, (_, index) => Number((high + unit * (index + 1)).toFixed(4))),
    down: Array.from({ length: steps }, (_, index) => Number((low - unit * (index + 1)).toFixed(4))),
  }
}

export const UNVERIFIED_TOPICS = [
  { title: '八卦日期 / 太极日期 / 八卦年份', detail: '见于《八卦时空律》第五章目录与简介，具体定义未核实。不自行规定“农历某几日即八卦日期”。' },
  { title: '年月日组合数', detail: '书2 5-7 目录条目，公式未取得。' },
  { title: '申购新股选“吉时”', detail: '书2 5-8 目录条目，规则未取得。' },
  { title: '时间周期 8 分法', detail: '书2 6-5 目录条目，细节未核实。' },
  { title: '勾股弦数与股市应用', detail: '书2 2-9 目录条目，股市用法未核实。' },
  { title: '八卦空间扩展法', detail: '书2 7-3 提出此名。本页扩展按高低差的 1/8 递增，属通用等分扩展，不是已核实的原书公式。' },
  { title: '黄金分割系列周期 / 对称周期', detail: '书1 第十、十一章及书2 2-2、6-6 有此概念，具体数列与用法未核实。斐波那契序列为通用实现。' },
  { title: '值年卦推算', detail: '仅展示作者给出的 2019 无妄、2020 明夷两例，其余年份不推算。' },
  { title: '六十四卦股市波动模式', detail: '书2 第九章仅有概念与目录，义理细则未取得。' },
  { title: '1992–2008 节气高低点统计数字', detail: '书1 第二章有统计章节，具体数字本次未取得，页面不填写假数据。' },
]

const STAGE_KEY = 'calendar-web:hzh:bagua-month-stage:v1:'
const CUSTOM_DATE_KEY = 'calendar-web:hzh:custom-watch-dates:v1'
const HEXAGRAM_KEY = 'calendar-web:hzh:year-hexagram:v1:'

export function loadMonthStages(year: number): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(`${STAGE_KEY}${year}`) ?? '{}') as Record<string, string>
  } catch {
    return {}
  }
}

export function saveMonthStages(year: number, value: Record<string, string>): void {
  localStorage.setItem(`${STAGE_KEY}${year}`, JSON.stringify(value))
}

export function loadCustomDates(): string {
  return localStorage.getItem(CUSTOM_DATE_KEY) ?? ''
}

export function saveCustomDates(value: string): void {
  localStorage.setItem(CUSTOM_DATE_KEY, value)
}

export function loadYearHexagram(year: number): string {
  return localStorage.getItem(`${HEXAGRAM_KEY}${year}`) ?? ''
}

export function saveYearHexagram(year: number, value: string): void {
  localStorage.setItem(`${HEXAGRAM_KEY}${year}`, value)
}
