import { useEffect, useState } from 'react'
import { readPortalShellTheme } from '@/utils/portalShellTheme'

const SHELL_SELECTOR = '.student-shell, .tutor-shell, .parent-shell, .admin-shell'

export function usePortalShellTheme(active: boolean): 'light' | 'dark' {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => readPortalShellTheme())

  useEffect(() => {
    if (!active) return

    function sync() {
      setTheme(readPortalShellTheme())
    }

    sync()
    const shell = document.querySelector(SHELL_SELECTOR)
    if (!shell) return

    const observer = new MutationObserver(sync)
    observer.observe(shell, { attributes: true, attributeFilter: ['data-theme'] })
    return () => observer.disconnect()
  }, [active])

  return theme
}
