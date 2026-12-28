export interface AuthorYearCase {
  year: number
  title: string
  summary: string
  sourceUrl: string
  sourceLabel: string
  authorStamp?: string
  authorDayPillar?: string
  note?: string
}

export const AUTHOR_YEAR_CASES: AuthorYearCase[] = [
  {
    year: 2002,
    title: '壬午年',
    summary: '水、火两元素主导而相激，缺金，土弱；股市也基本上呈现较大幅的起落。',
    sourceUrl: 'http://blog.sina.com.cn/s/blog_6806e66e0102zdcw.html',
    sourceLabel: '经受住冲击鼠年春季呈机会',
  },
  {
    year: 2008,
    title: '戊子年',
    summary: '作者将 2008 年大跌与“8字年份”及“戊年”属性并提，并说“戊年要谨慎”。',
    sourceUrl: 'https://blog.sina.com.cn/s/blog_6806e66e0102yu9r.html',
    sourceLabel: '猪年股市运程怎样',
  },
  {
    year: 2009,
    title: '己丑年',
    summary: '天干地支五行均为土，土气重重；丙火两透，股市表现出一定的火气。实际并不特别火气冲天，而是温温火火地呈现慢牛走势。农历六月地支未与年支丑相冲，作者提示 7 月下旬至 8 月压力，并称 8 月出现持续大跌。',
    sourceUrl: 'https://blog.sina.com.cn/s/blog_6806e66e0100io0k.html',
    sourceLabel: '术数与股市运势',
  },
  {
    year: 2010,
    title: '庚寅年',
    summary: '庚金克寅木，估计该年难以出现大上升机会，以大区间振荡波动偏弱为主。立春四柱呈四“木”夺两“土”之势，比喻为多人争夺少量食物，赚钱不多甚至在高位受套。月天干戊土、时天干己土受日天干乙所克为财方。',
    sourceUrl: 'https://blog.sina.com.cn/s/blog_6806e66e0100io0k.html',
    sourceLabel: '术数与股市运势',
  },
  {
    year: 2014,
    title: '甲午年',
    summary: '立春四柱木火极旺、全局火极旺，估计有火爆或至少局部火爆的机会。日主丙火，身强火极旺。辛金为财方，金股等绩优权重股或有估值修复机会。子午相冲对股市反为好事，因为火极旺故喜冲克制化。事后回顾下半年 A 股持续火爆。',
    sourceUrl: 'https://blog.sina.com.cn/s/blog_6806e66e0102vjlu.html',
    sourceLabel: '羊年运程测一测',
  },
  {
    year: 2015,
    title: '乙未年',
    summary: '立春格局火略旺，比不上马年大旺。日主辛金偏弱，财旺而身弱，财来财去。木为财方。未午六合、寅亥六合、寅午半三合等合化被用于说明波动。',
    sourceUrl: 'https://blog.sina.com.cn/s/blog_6806e66e0102vjlu.html',
    sourceLabel: '羊年运程测一测',
  },
  {
    year: 2016,
    title: '丙申年',
    summary: '火金两旺，而火略偏旺，火爆持续性或有限；多空争斗激烈，结构性机会为主。丙申年与庚寅月形成天干相克、地支相冲。金为财方。',
    sourceUrl: 'https://blog.sina.com.cn/s/blog_6806e66e0102wwcx.html',
    sourceLabel: '丁酉鸡年五行格局与股运',
  },
  {
    year: 2017,
    title: '丁酉年',
    summary: '作者写立春为 2 月 3 日 23 时 40 分，四柱丁酉、壬寅、壬戌、庚子；水为主导，力量极强，火为财方而力量为弱。',
    sourceUrl: 'https://blog.sina.com.cn/s/blog_6806e66e0102wwcx.html',
    sourceLabel: '丁酉鸡年五行格局与股运',
    authorStamp: '2017-02-03 23:40',
    authorDayPillar: '壬戌',
    note: 'lunar-javascript 计算立春为 23:34。默认日柱为辛酉；若夜子时按次日换日，日柱为壬戌，与作者写法一致。原因未能证实。',
  },
  {
    year: 2018,
    title: '戊戌年',
    summary: '木性较强，火性偏弱而为喜用，金为财方且藏于戌库；赚钱机会是跌出来的。戊年要谨慎。地支寅、戌藏火，戌库内藏火金；戌卯合化火，寅戌拱火。辰戌冲时作者认为相冲反而冲出机会。',
    sourceUrl: 'https://blog.sina.com.cn/s/blog_6806e66e0102xj92.html',
    sourceLabel: '“金火”类股或反复被挖掘',
    authorStamp: '2018-02-04 05:48',
    note: '计算立春时刻与作者所写相差约 20 分钟，四柱仍一致。',
  },
  {
    year: 2019,
    title: '己亥年',
    summary: '年干己土克年支亥水，或有所制约，需金来化解。五行主要元素为水火，相克相激而火为旺。日主壬水生于寅月不得令，财旺身偏弱；丙火为偏财。申被寅冲，寅亥合化木。',
    sourceUrl: 'https://blog.sina.com.cn/s/blog_6806e66e0102yu9r.html',
    sourceLabel: '猪年股市运程怎样',
  },
  {
    year: 2020,
    title: '庚子年',
    summary: '土、金偏强，喜木、火；金为财。火所对应的财富机会呈现阶段波段性。作者未给出完整四柱。',
    sourceUrl: 'http://blog.sina.com.cn/s/blog_6806e66e0102zdcw.html',
    sourceLabel: '经受住冲击鼠年春季呈机会',
  },
  {
    year: 2021,
    title: '辛丑年',
    summary: '金、水较旺，火为财星，喜木火。作者未给出完整四柱。',
    sourceUrl: 'http://blog.sina.com.cn/s/blog_6806e66e0102ziqd.html',
    sourceLabel: '牛年要做赢家',
  },
]

export function authorCaseFor(year: number): AuthorYearCase | undefined {
  return AUTHOR_YEAR_CASES.find((item) => item.year === year)
}

export const AUTHOR_TURNING_MONTHS: Array<{ year: number; month: number; note: string }> = [
  { year: 2009, month: 2, note: '作者自述书中预测转折' },
  { year: 2009, month: 8, note: '作者自述书中预测转折' },
  { year: 2010, month: 5, note: '作者自述书中预测转折' },
  { year: 2010, month: 11, note: '作者自述书中预测转折' },
  { year: 2011, month: 4, note: '作者自述书中预测转折' },
  { year: 2011, month: 8, note: '作者自述书中预测转折' },
  { year: 2012, month: 1, note: '作者自述书中预测转折' },
  { year: 2012, month: 2, note: '作者自述书中预测转折' },
  { year: 2012, month: 4, note: '作者自述书中预测转折' },
  { year: 2012, month: 11, note: '作者自述书中预测转折' },
  { year: 2013, month: 5, note: '作者自述书中预测转折' },
  { year: 2014, month: 2, note: '作者自述书中预测转折' },
  { year: 2015, month: 5, note: '作者称 2015 年重要转折段' },
  { year: 2015, month: 11, note: '作者称 2015 年重要转折段' },
  { year: 2016, month: 8, note: '作者称 2016 年重要转折段' },
  { year: 2017, month: 2, note: '作者称 2017 年转折段' },
  { year: 2017, month: 11, note: '作者称 2017 年另一转折段' },
]

export const YEAR_HEXAGRAM_EXAMPLES: Array<{ year: number; name: string; note: string }> = [
  { year: 2019, name: '天雷无妄', note: '作者 2020 年文章：按邵康节《皇极经世》称 2019 己亥年值年卦为天雷无妄。推算方法未核实。' },
  { year: 2020, name: '地火明夷', note: '作者 2020 年文章：2020 庚子年值年卦是地火明夷。推算方法未核实。' },
]
