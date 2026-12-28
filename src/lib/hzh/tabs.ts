export const APP_TABS = [
  { id: 'calendar', label: '日历' },
  { id: 'year', label: '年干支·五行·火' },
  { id: 'lichun', label: '立春年运' },
  { id: 'jieqi', label: '节气节律' },
  { id: 'cycle', label: '周天与周期' },
  { id: 'bagua', label: '八卦时空律' },
  { id: 'zhinian', label: '值年卦' },
] as const

export type AppTabId = (typeof APP_TABS)[number]['id']
