import { useCallback, useEffect, useState } from 'react'

const WIDGETS = ['clock', 'tasks', 'weather', 'quickAccess']
const DEFAULT_WIDGETS = WIDGETS
const STORAGE_KEY = 'arcade-home-dashboard-v1'

function loadVisibleWidgets() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
    if (!Array.isArray(stored?.visibleWidgets)) return DEFAULT_WIDGETS
    return WIDGETS.filter(id => stored.visibleWidgets.includes(id))
  } catch {
    return DEFAULT_WIDGETS
  }
}

export function useHomeDashboardPreferences() {
  const [visibleWidgets, setVisibleWidgets] = useState(loadVisibleWidgets)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ visibleWidgets }))
    } catch {
      // Keep the dashboard usable when storage is unavailable.
    }
  }, [visibleWidgets])

  const toggleWidget = useCallback((id) => {
    setVisibleWidgets(current => current.includes(id)
      ? current.filter(widget => widget !== id)
      : WIDGETS.filter(widget => widget === id || current.includes(widget)))
  }, [])

  const restoreWidgets = useCallback(() => setVisibleWidgets(DEFAULT_WIDGETS), [])

  return { visibleWidgets, toggleWidget, restoreWidgets }
}
