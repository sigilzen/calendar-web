import {
  WEEKDAY_LABELS_MON,
  WEEKDAY_LABELS_SUN,
  buildMonthModel,
  cellCaption,
  type DayCell,
  type MonthModel,
} from './calendar'
import {
  REGIONS,
  formatHolidayDate,
  monthHolidaySummary,
  regionSource,
  type HolidayRegion,
} from './holidays'
import { getLichunBaZi } from './lichun'
import type { DisplayPrefs } from './prefs'

export type PrintOrientation = 'landscape' | 'portrait'

export interface ExportOptions extends DisplayPrefs {
  orientation: PrintOrientation
  invertTop: boolean
  inkSaver: boolean
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function weekdayLabels(weekStartsOn: 0 | 1): readonly string[] {
  return weekStartsOn === 1 ? WEEKDAY_LABELS_MON : WEEKDAY_LABELS_SUN
}

function renderCell(cell: DayCell, prefs: DisplayPrefs): string {
  const classes = [
    'cell',
    cell.inMonth ? '' : 'is-out',
    cell.kind === 'rest' || cell.kind === 'weekend' ? 'is-rest' : '',
    cell.kind === 'work' ? 'is-work' : '',
    cell.holiday ? 'is-holiday' : '',
    cell.lichunHandover ? 'is-lichun' : '',
    cell.dayTianKeDiChong ? 'is-tkdc' : '',
  ]
    .filter(Boolean)
    .join(' ')

  const caption = cellCaption(cell)

  return `<div class="${classes}">
    ${cell.badge ? `<span class="badge ${cell.kind === 'work' ? 'badge-work' : 'badge-rest'}">${cell.badge}</span>` : ''}
    <span class="solar">${cell.day}</span>
    ${caption ? `<span class="caption">${escapeHtml(caption)}</span>` : ''}
    ${cell.lichunHandover ? `<span class="lichun-shift">${escapeHtml(cell.lichunHandover.beforeYear)}→${escapeHtml(cell.lichunHandover.afterYear)}</span>` : ''}
    ${prefs.showLunar && caption !== cell.lunarLabel ? `<span class="lunar">${escapeHtml(cell.lunarLabel)}</span>` : ''}
    ${prefs.showGanzhi ? `<span class="ganzhi">${escapeHtml(cell.dayGanZhi)}</span>` : ''}
    ${cell.dayTianKeDiChong ? `<span class="tkdc-day" title="${escapeHtml(cell.dayTianKeDiChong.tooltip)}">天克地冲</span>` : ''}
  </div>`
}

function renderMonthGanzhi(model: MonthModel): string {
  return model.solarMonths
    .map((segment, index) => {
      const sep = index > 0 ? '<span class="month-ganzhi-sep">/</span>' : ''
      const badge = segment.clash
        ? `<b class="tkdc-badge" title="${escapeHtml(segment.clash.tooltip)}">天克地冲</b>`
        : ''
      const clashClass = segment.clash ? ' is-clash' : ''
      return `${sep}<span class="month-ganzhi-seg${clashClass}" title="${escapeHtml(segment.clash?.tooltip ?? '')}">${escapeHtml(segment.monthGanZhi)}月${badge}</span>`
    })
    .join('')
}

function renderMonth(model: MonthModel, prefs: DisplayPrefs, region: HolidayRegion): string {
  const labels = weekdayLabels(prefs.weekStartsOn)
  const summary = monthHolidaySummary(region, model.year, model.month)
  const head = `${prefs.showIsoWeek ? '<span class="iso-head">周</span>' : ''}${labels
    .map((label, index) => {
      const weekend =
        prefs.weekStartsOn === 1 ? index >= 5 : index === 0 || index === 6
      return `<span class="${weekend ? 'is-weekend' : ''}">${label}</span>`
    })
    .join('')}`

  const rows = model.weeks
    .map((week, rowIndex) => {
      const iso = prefs.showIsoWeek
        ? `<span class="iso">${model.isoWeeks[rowIndex]}</span>`
        : ''
      return `<div class="week">${iso}${week.map((cell) => renderCell(cell, prefs)).join('')}</div>`
    })
    .join('')

  const footer =
    summary.length === 0
      ? '<div class="month-foot">本月无该地区法定节假日</div>'
      : `<div class="month-foot">${summary
          .map((item) => {
            const tag = item.kind === 'makeup' ? '班' : '休'
            return `<span><b>${tag}</b> ${escapeHtml(formatHolidayDate(item.date))} ${escapeHtml(item.name)}</span>`
          })
          .join('')}</div>`

  return `<section class="month">
    <header class="month-head">
      <h2>${model.month}月 <span class="month-ganzhi">${renderMonthGanzhi(model)}</span></h2>
      <p>${model.year} · ${escapeHtml(model.weeks[0]?.find((c) => c.inMonth)?.yearGanZhi ?? '')}年</p>
    </header>
    <div class="weekdays ${prefs.showIsoWeek ? 'has-iso' : ''}">${head}</div>
    <div class="grid ${prefs.showIsoWeek ? 'has-iso' : ''}">${rows}</div>
    ${footer}
  </section>`
}

function renderSheet(
  leftMonth: number,
  rightMonth: number,
  options: ExportOptions,
): string {
  const left = buildMonthModel(options.year, leftMonth, options.region, options.weekStartsOn)
  const right = buildMonthModel(options.year, rightMonth, options.region, options.weekStartsOn)
  const invert = options.orientation === 'portrait' && options.invertTop
  const fold = options.showFold
    ? `<div class="fold ${options.orientation === 'portrait' ? 'fold-h' : 'fold-v'}"><span>对折线 / Fold</span></div>`
    : ''

  return `<article class="sheet ${options.orientation} ${options.inkSaver ? 'ink' : ''} ${invert ? 'invert-top' : ''}">
    ${fold}
    <div class="half half-a">${renderMonth(left, options, options.region)}</div>
    <div class="half half-b">${renderMonth(right, options, options.region)}</div>
  </article>`
}

export function buildStandaloneHtml(options: ExportOptions): string {
  const region = REGIONS.find((item) => item.id === options.region) ?? REGIONS[0]
  const lichun = getLichunBaZi(options.year)
  const source = regionSource(options.region, options.year)
  const sheets = [
    [1, 2],
    [3, 4],
    [5, 6],
    [7, 8],
    [9, 10],
    [11, 12],
  ]
    .map(([a, b]) => renderSheet(a, b, options))
    .join('\n')

  const pageSize =
    options.orientation === 'landscape' ? 'A4 landscape' : 'A4 portrait'

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${options.year} 电子日历牌 · A4 对折台历</title>
  <style>
    :root {
      --paper: #f6f1e6;
      --ink: #241c14;
      --muted: #6d6256;
      --line: #d8cdbb;
      --vermilion: #b42318;
      --indigo: #31425c;
      --work: #3d5270;
    }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; background: #e7e0d2; color: var(--ink); font-family: "Noto Serif SC", "Songti SC", "STSong", serif; }
    body.ink, .ink { --paper: #fff; --ink: #111; --muted: #444; --line: #bbb; --vermilion: #111; --indigo: #222; --work: #222; }
    .toolbar { position: sticky; top: 0; z-index: 2; display: flex; gap: 12px; align-items: center; justify-content: space-between; padding: 12px 18px; background: #f6f1e6; border-bottom: 1px solid var(--line); font-family: "Noto Sans SC", "PingFang SC", sans-serif; }
    .toolbar button { border: 1px solid var(--ink); background: var(--ink); color: #f6f1e6; padding: 8px 14px; cursor: pointer; }
    .stage { padding: 18px; display: grid; gap: 18px; justify-items: center; }
    .sheet { position: relative; background: var(--paper); color: var(--ink); overflow: hidden; box-shadow: 0 10px 30px rgba(40, 28, 16, 0.12); }
    .sheet.landscape { width: 297mm; height: 210mm; display: grid; grid-template-columns: 1fr 1fr; }
    .sheet.portrait { width: 210mm; height: 297mm; display: grid; grid-template-rows: 1fr 1fr; }
    .half { padding: 8mm 8mm 6mm; min-width: 0; min-height: 0; display: flex; flex-direction: column; }
    .invert-top .half-a { transform: rotate(180deg); }
    .fold { position: absolute; pointer-events: none; color: #9a8d7a; font-size: 9px; letter-spacing: 0.18em; font-family: "Noto Sans SC", sans-serif; }
    .fold-v { top: 0; bottom: 0; left: 50%; border-left: 1px dashed #b3a48f; }
    .fold-v span { position: absolute; top: 6mm; left: 2mm; writing-mode: vertical-rl; }
    .fold-h { left: 0; right: 0; top: 50%; border-top: 1px dashed #b3a48f; }
    .fold-h span { position: absolute; left: 8mm; top: 1.5mm; }
    .month { display: flex; flex-direction: column; height: 100%; min-height: 0; }
    .month-head { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 1.5px solid var(--ink); padding-bottom: 2mm; margin-bottom: 2mm; }
    .month-head h2 { margin: 0; font-size: 18px; letter-spacing: 0.12em; }
    .month-head p { margin: 0; color: var(--muted); font-size: 11px; font-family: "Noto Sans SC", sans-serif; }
    .weekdays, .week { display: grid; grid-template-columns: repeat(7, 1fr); }
    .weekdays.has-iso, .grid.has-iso .week { grid-template-columns: 7mm repeat(7, 1fr); }
    .weekdays { font-family: "Noto Sans SC", sans-serif; font-size: 10px; color: var(--muted); text-align: center; padding-bottom: 1mm; }
    .weekdays .is-weekend { color: var(--vermilion); }
    .grid { flex: 1; display: grid; grid-auto-rows: 1fr; min-height: 0; }
    .cell { position: relative; border-top: 1px solid var(--line); padding: 1mm 0.6mm; text-align: center; min-height: 0; }
    .cell.is-out { opacity: 0.32; }
    .solar { display: block; font-size: 13px; font-weight: 700; line-height: 1.1; }
    .is-rest .solar, .is-holiday .solar { color: var(--vermilion); }
    .caption, .lunar, .ganzhi { display: block; font-size: 8px; line-height: 1.2; font-family: "Noto Sans SC", sans-serif; }
    .caption { color: var(--vermilion); }
    .lunar { color: var(--muted); }
    .ganzhi { color: var(--indigo); }
    .lichun-shift { display: block; font-size: 7px; color: var(--indigo); font-family: "Noto Sans SC", sans-serif; }
    .cell.is-lichun { outline: 1px solid var(--vermilion); }
    .month-ganzhi { font-size: 12px; letter-spacing: 0.04em; color: var(--indigo); }
    .month-ganzhi-sep { color: var(--muted); margin: 0 3px; }
    .month-ganzhi-seg.is-clash { color: #9a3412; }
    .tkdc-badge, .tkdc-day { display: inline-block; border: 1px solid #c2410c; background: #fff4ea; color: #9a3412; font-family: "Noto Sans SC", sans-serif; font-weight: 700; line-height: 1.15; }
    .tkdc-badge { margin-left: 3px; padding: 0 3px; font-size: 9px; }
    .tkdc-day { margin-top: 0.4mm; padding: 0 2px; font-size: 7px; }
    .cell.is-tkdc { background: rgba(194, 65, 12, 0.05); }
    .ink .tkdc-badge, .ink .tkdc-day, .ink .month-ganzhi-seg.is-clash { border-color: #111; background: #fff; color: #111; }
    .lichun-banner { margin: 0 18px 8px; padding: 10px 14px; border: 1px solid var(--line); background: var(--paper); font-family: "Noto Sans SC", sans-serif; }
    .lichun-banner strong { font-family: "Noto Serif SC", serif; letter-spacing: 0.08em; }
    .lichun-banner p { margin: 4px 0 0; color: var(--muted); font-size: 12px; }
    .badge { position: absolute; top: 0.4mm; right: 0.4mm; font-size: 8px; font-family: "Noto Sans SC", sans-serif; }
    .badge-rest { color: var(--vermilion); }
    .badge-work { color: var(--work); }
    .iso, .iso-head { font-size: 8px; color: var(--muted); display: flex; align-items: center; justify-content: center; font-family: "Noto Sans SC", sans-serif; }
    .month-foot { margin-top: 2mm; padding-top: 1.5mm; border-top: 1px solid var(--line); display: flex; flex-wrap: wrap; gap: 1mm 3mm; font-size: 8px; color: var(--muted); font-family: "Noto Sans SC", sans-serif; }
    .month-foot b { color: var(--vermilion); font-weight: 700; }
    .ink .month-foot b, .ink .caption, .ink .is-rest .solar { color: #111; }
    @page { size: ${pageSize}; margin: 0; }
    @media print {
      html, body { background: #fff; }
      .toolbar { display: none !important; }
      .stage { padding: 0; gap: 0; }
      .sheet { box-shadow: none; break-after: page; page-break-after: always; }
      .sheet:last-child { break-after: auto; page-break-after: auto; }
    }
  </style>
</head>
<body class="${options.inkSaver ? 'ink' : ''}">
  <div class="toolbar">
    <div>
      <strong>${options.year} 电子日历牌</strong>
      <span> · ${escapeHtml(region.label)} · A4 ${options.orientation === 'landscape' ? '横向左右双月' : '纵向双月'}</span>
    </div>
    <button type="button" onclick="window.print()">打印 / 另存为 PDF</button>
  </div>
  <div class="lichun-banner">
    <strong>立春八字 ${escapeHtml(lichun.yearPillar)} · ${escapeHtml(lichun.monthPillar)} · ${escapeHtml(lichun.dayPillar)} · ${escapeHtml(lichun.hourPillar)}</strong>
    <p>${escapeHtml(lichun.timestampLabel)} · ${escapeHtml(lichun.headerLabel)}</p>
    <p>${escapeHtml(source)}</p>
  </div>
  <div class="stage">
    ${sheets}
  </div>
</body>
</html>`
}

export function downloadStandaloneHtml(options: ExportOptions): void {
  const html = buildStandaloneHtml(options)
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${options.year}-calendar-a4.html`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
