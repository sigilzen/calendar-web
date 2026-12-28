import { APP_TABS, type AppTabId } from '../../lib/hzh/tabs'

interface TabNavProps {
  active: AppTabId
  onChange: (tab: AppTabId) => void
}

export function TabNav({ active, onChange }: TabNavProps) {
  return (
    <nav className="app-tab-nav" aria-label="功能页签">
      <div className="app-tab-scroll" role="tablist">
        {APP_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active === tab.id}
            className={active === tab.id ? 'is-on' : ''}
            onClick={() => onChange(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </nav>
  )
}
