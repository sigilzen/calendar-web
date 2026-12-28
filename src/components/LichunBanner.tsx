import type { LichunBaZi } from '../lib/lichun'

interface LichunBannerProps {
  info: LichunBaZi
}

interface PillarSpec {
  key: string
  label: string
  value: string
}

function splitPillar(pillar: string): { stem: string; branch: string } {
  return {
    stem: pillar.slice(0, 1),
    branch: pillar.slice(1),
  }
}

export function LichunBanner({ info }: LichunBannerProps) {
  const pillars: PillarSpec[] = [
    { key: 'year', label: '年柱', value: info.yearPillar },
    { key: 'month', label: '月柱', value: info.monthPillar },
    { key: 'day', label: '日柱', value: info.dayPillar },
    { key: 'hour', label: '时柱', value: info.hourPillar },
  ]

  return (
    <section className="lichun-banner" aria-label="立春八字">
      <div className="lichun-banner-head">
        <p className="eyebrow">立春八字</p>
        <p className="lichun-stamp">{info.timestampLabel}</p>
      </div>
      <div className="lichun-pillars">
        {pillars.map((pillar) => {
          const { stem, branch } = splitPillar(pillar.value)
          return (
            <div key={pillar.key} className="lichun-pillar" aria-label={`${pillar.label}${pillar.value}`}>
              <span className="lichun-pillar-label">{pillar.label}</span>
              <b className="lichun-stem">{stem}</b>
              <b className="lichun-branch">{branch}</b>
            </div>
          )
        })}
      </div>
      <p className="lichun-handover">
        立春前：{info.beforeYearPillar}年 / 立春后：{info.yearPillar}年 · 生肖{info.shengxiao}
      </p>
    </section>
  )
}
