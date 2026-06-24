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
import { useAdminShellStats, type AdminShellStats } from '@/hooks/useAdminShellStats'

const THEME_KEY = 'tutorhire-admin-theme'
const SIDEBAR_COLLAPSED_KEY = 'tutorhire-admin-sidebar-collapsed'

function readSidebarCollapsed(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true'
  } catch {
    return false
  }
}

type AdminTheme = 'dark' | 'light'

interface ToastState {
  message: string
  icon: string
}

interface AdminShellContextValue extends AdminShellStats {
  theme: AdminTheme
  toggleTheme: () => void
  showToast: (message: string, icon?: string) => void
  toast: ToastState | null
  mobileSidebarOpen: boolean
  setMobileSidebarOpen: (open: boolean) => void
  sidebarCollapsed: boolean
  toggleSidebarCollapsed: () => void
}

const AdminShellContext = createContext<AdminShellContextValue | null>(null)

function readTheme(): AdminTheme {
  try {
    const stored = localStorage.getItem(THEME_KEY)
    return stored === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

export function AdminShellProvider({ children }: { children: ReactNode }) {
  const stats = useAdminShellStats()
  const [theme, setTheme] = useState<AdminTheme>(readTheme)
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

  return <AdminShellContext.Provider value={value}>{children}</AdminShellContext.Provider>
}

export function AdminToast() {
  const { toast } = useAdminShell()
  if (!toast) return null

  return (
    <div className="admin-toast show" role="status">
      <Icon icon={toast.icon} style={{ color: '#10b981', fontSize: 20, flexShrink: 0 }} />
      <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' }}>
        {toast.message}
      </div>
    </div>
  )
}

export function useAdminShell(): AdminShellContextValue {
  const ctx = useContext(AdminShellContext)
  if (!ctx) throw new Error('useAdminShell must be used within AdminShellProvider')
  return ctx
}
