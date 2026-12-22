import { useState } from 'react'

const STORAGE_KEY = 'admin.sidebar.collapsed'

/** Storage may be blocked or full: the menu still works, it just forgets the choice. */
function readCollapsed(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

function saveCollapsed(isCollapsed: boolean) {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(isCollapsed))
  } catch {
    // Nothing to do: only this visit keeps it.
  }
}

/** Whether the desktop sidebar shows only icons, remembered in this browser. */
export function useSidebarCollapsed() {
  const [isCollapsed, setIsCollapsed] = useState(readCollapsed)
  const toggle = () => {
    setIsCollapsed(!isCollapsed)
    saveCollapsed(!isCollapsed)
  }
  return { isCollapsed, toggle }
}
