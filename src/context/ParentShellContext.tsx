import { Icon } from '@iconify/react'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useParentShellStats, type ParentShellStats } from '@/hooks/useParentShellStats'

const THEME_KEY = 'tutorhire-parent-theme'
const SIDEBAR_COLLAPSED_KEY = 'tutorhire-parent-sidebar-collapsed'

function readSidebarCollapsed(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true'
  } catch {
    return false
  }
}

type ParentTheme = 'dark' | 'light'

interface ToastState {
  message: string
  icon: string
}

interface ParentShellContextValue extends ParentShellStats {
  theme: ParentTheme
  toggleTheme: () => void
  showToast: (message: string, icon?: string) => void
  toast: ToastState | null
  mobileSidebarOpen: boolean
  setMobileSidebarOpen: (open: boolean) => void
  sidebarCollapsed: boolean
  toggleSidebarCollapsed: () => void
}

const ParentShellContext = createContext<ParentShellContextValue | null>(null)

export { ParentShellContext }

function readTheme(): ParentTheme {
  try {
    const stored = localStorage.getItem(THEME_KEY)
    return stored === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

export function ParentShellProvider({ children }: { children: ReactNode }) {
  const stats = useParentShellStats()
  const [theme, setTheme] = useState<ParentTheme>(readTheme)
  const [toast, setToast] = useState<ToastState | null>(null)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(readSidebarCollapsed)

  useEffect(() => {
    try {
      localStorage.setItem(THEME_KEY, theme)
    } catch {
      /* ignore */
    }
  }, [theme])

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(sidebarCollapsed))
    } catch {
      /* ignore */
    }
  }, [sidebarCollapsed])

  const toggleSidebarCollapsed = useCallback(() => {
    setSidebarCollapsed((prev) => !prev)
  }, [])

  const showToast = useCallback((message: string, icon = 'ph:check-circle-fill') => {
    setToast({ message, icon })
    window.setTimeout(() => setToast(null), 3000)
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme((current) => {
      const next = current === 'dark' ? 'light' : 'dark'
      showToast(
        `Switched to ${next === 'dark' ? 'Dark' : 'Light'} Mode`,
        next === 'dark' ? 'ph:moon' : 'ph:sun',
      )
      return next
    })
  }, [showToast])

  const value = useMemo(
    () => ({
      ...stats,
      theme,
      toggleTheme,
      showToast,
      toast,
      mobileSidebarOpen,
      setMobileSidebarOpen,
      sidebarCollapsed,
      toggleSidebarCollapsed,
    }),
    [stats, theme, toggleTheme, showToast, toast, mobileSidebarOpen, sidebarCollapsed, toggleSidebarCollapsed],
  )

  return <ParentShellContext.Provider value={value}>{children}</ParentShellContext.Provider>
}

export function ParentToast() {
  const { toast } = useParentShell()
  if (!toast) return null

  return (
    <div className="parent-toast show" role="status">
      <Icon icon={toast.icon} style={{ color: '#10b981', fontSize: 20, flexShrink: 0 }} />
      <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' }}>
        {toast.message}
      </div>
    </div>
  )
}

export function useParentShell(): ParentShellContextValue {
  const ctx = useContext(ParentShellContext)
  if (!ctx) throw new Error('useParentShell must be used within ParentShellProvider')
  return ctx
}
