import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: '日历生成器 - 公历阴历天干地支',
  description: '支持公历、阴历、天干地支、八字显示的日历生成器，可导出Excel并集成Google Calendar',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  )
}
