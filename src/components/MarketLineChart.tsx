import { useId, useMemo } from 'react'
import { formatPct, formatPoint, formatTradeDate, type DailyBar, type MonthlyStat } from '../services/tushare'

interface MarketLineChartProps {
  bars: DailyBar[]
  height?: number
  label?: string
}

/** Lightweight SVG close-price curve with year high / low callouts. No chart library. */
export function MarketLineChart({ bars, height = 220, label = '收盘走势' }: MarketLineChartProps) {
  const gradientId = useId()
  const width = 720
  const pad = { top: 22, right: 16, bottom: 26, left: 52 }

  const model = useMemo(() => {
    if (bars.length < 2) return null
    const closes = bars.map((bar) => bar.close)
    let min = Math.min(...bars.map((bar) => bar.low), ...closes)
    let max = Math.max(...bars.map((bar) => bar.high), ...closes)
    if (max === min) {
      max += 1
      min -= 1
    }
    const span = max - min
    min -= span * 0.06
    max += span * 0.06
    const innerW = width - pad.left - pad.right
    const innerH = height - pad.top - pad.bottom
    const x = (i: number) => pad.left + (i / (bars.length - 1)) * innerW
    const y = (v: number) => pad.top + ((max - v) / (max - min)) * innerH
    const points = bars.map((bar, i) => `${x(i).toFixed(1)},${y(bar.close).toFixed(1)}`)
    const area = `M${x(0).toFixed(1)},${(height - pad.bottom).toFixed(1)} L${points.join(' L')} L${x(bars.length - 1).toFixed(1)},${(height - pad.bottom).toFixed(1)} Z`
    let hi = 0
    let lo = 0
    bars.forEach((bar, i) => {
      if (bar.high > bars[hi].high) hi = i
      if (bar.low < bars[lo].low) lo = i
    })
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => max - t * (max - min))
    const rising = bars[bars.length - 1].close >= bars[0].close
    return { x, y, points, area, hi, lo, ticks, rising, min, max }
  }, [bars, height, pad.bottom, pad.left, pad.right, pad.top])

  if (!model) return <p className="hzh-note">数据点不足，无法绘制走势图。</p>

  const stroke = model.rising ? 'var(--vermilion)' : 'var(--ts-down)'
  const callout = (i: number, value: number, text: string, kind: 'high' | 'low') => {
    const cx = model.x(i)
    const cy = model.y(value)
    const anchor = cx > width * 0.75 ? 'end' : cx < width * 0.25 ? 'start' : 'middle'
    const ty = kind === 'high' ? cy - 8 : cy + 16
    return (
      <g className={`ts-callout is-${kind}`}>
        <circle cx={cx} cy={cy} r={4} />
        <text x={cx} y={ty} textAnchor={anchor}>{text}</text>
      </g>
    )
  }

  return (
    <svg className="ts-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} preserveAspectRatio="none">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.22" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {model.ticks.map((tick) => (
        <g key={tick}>
          <line className="ts-grid" x1={pad.left} x2={width - pad.right} y1={model.y(tick)} y2={model.y(tick)} />
          <text className="ts-axis" x={pad.left - 6} y={model.y(tick) + 4} textAnchor="end">{tick.toFixed(0)}</text>
        </g>
      ))}
      <path d={model.area} fill={`url(#${gradientId})`} />
      <polyline points={model.points.join(' ')} fill="none" stroke={stroke} strokeWidth={1.6} vectorEffect="non-scaling-stroke" />
      {[0, Math.floor((bars.length - 1) / 2), bars.length - 1].map((i) => (
        <text key={i} className="ts-axis" x={model.x(i)} y={height - 8} textAnchor={i === 0 ? 'start' : i === bars.length - 1 ? 'end' : 'middle'}>
          {formatTradeDate(bars[i].trade_date)}
        </text>
      ))}
      {callout(model.hi, bars[model.hi].high, `高 ${formatPoint(bars[model.hi].high)} · ${formatTradeDate(bars[model.hi].trade_date).slice(5)}`, 'high')}
      {callout(model.lo, bars[model.lo].low, `低 ${formatPoint(bars[model.lo].low)} · ${formatTradeDate(bars[model.lo].trade_date).slice(5)}`, 'low')}
    </svg>
  )
}

export function MonthlyHeatmap({ months }: { months: MonthlyStat[] }) {
  const maxAbs = Math.max(1, ...months.map((m) => Math.abs(m.pctChange ?? 0)))
  return (
    <div className="ts-month-grid" role="table" aria-label="月度涨跌幅">
      {months.map((m) => {
        const pct = m.pctChange
        const intensity = pct === null ? 0 : Math.min(1, Math.abs(pct) / maxAbs)
        const bg = pct === null
          ? 'transparent'
          : pct >= 0
            ? `rgba(180, 35, 24, ${(0.08 + intensity * 0.42).toFixed(3)})`
            : `rgba(31, 122, 77, ${(0.08 + intensity * 0.42).toFixed(3)})`
        return (
          <div key={m.month} className="ts-month-cell" style={{ background: bg }} title={m.close !== null ? `收盘 ${formatPoint(m.close)}` : '无数据'}>
            <span>{m.month}月</span>
            <b className={pct === null ? '' : pct >= 0 ? 'ts-up' : 'ts-down'}>{formatPct(pct)}</b>
          </div>
        )
      })}
    </div>
  )
}
