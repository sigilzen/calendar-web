import type { LichunBaZi } from '../lib/lichun'

interface LichunBannerProps {
  info: LichunBaZi
}

export function LichunBanner({ info }: LichunBannerProps) {
  return (
    <section className="lichun-banner" aria-label="立春八字">
      <div className="lichun-banner-head">
        <p className="eyebrow">立春八字</p>
        <p className="lichun-note">
          四柱严格按立春精确交节时刻排出，年柱不以公历 1 月 1 日或农历正月初一换年。
        </p>
      </div>
      <div className="lichun-pillars">
        <div>
          <span>年柱</span>
          <b>{info.yearPillar}</b>
        </div>
        <div>
          <span>月柱</span>
          <b>{info.monthPillar}</b>
        </div>
        <div>
          <span>日柱</span>
          <b>{info.dayPillar}</b>
        </div>
        <div>
          <span>时柱</span>
          <b>{info.hourPillar}</b>
        </div>
      </div>
      <p className="lichun-stamp">{info.timestampLabel}</p>
      <p className="lichun-handover">
        立春前：{info.beforeYearPillar}年 / 立春后：{info.yearPillar}年 · 生肖{info.shengxiao}
      </p>
    </section>
  )
}
