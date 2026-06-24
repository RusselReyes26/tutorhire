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
import { useTutorShellStats, type TutorShellStats } from '@/hooks/useTutorShellStats'

const THEME_KEY = 'tutorhire-tutor-theme'
const SIDEBAR_COLLAPSED_KEY = 'tutorhire-tutor-sidebar-collapsed'

function readSidebarCollapsed(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true'
  } catch {
    return false
  }
}

type TutorTheme = 'dark' | 'light'

interface ToastState {
  message: string
  icon: string
}

interface TutorShellContextValue extends TutorShellStats {
  theme: TutorTheme
  toggleTheme: () => void
  showToast: (message: string, icon?: string) => void
  toast: ToastState | null
  mobileSidebarOpen: boolean
  setMobileSidebarOpen: (open: boolean) => void
  sidebarCollapsed: boolean
  toggleSidebarCollapsed: () => void
}

const TutorShellContext = createContext<TutorShellContextValue | null>(null)

export { TutorShellContext }

function readTheme(): TutorTheme {
  try {
    const stored = localStorage.getItem(THEME_KEY)
    return stored === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

export function TutorShellProvider({ children }: { children: ReactNode }) {
  const stats = useTutorShellStats()
  const [theme, setTheme] = useState<TutorTheme>(readTheme)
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

  return <TutorShellContext.Provider value={value}>{children}</TutorShellContext.Provider>
}

export function TutorToast() {
  const { toast } = useTutorShell()
  if (!toast) return null

  return (
    <div className="tutor-toast show" role="status">
      <Icon icon={toast.icon} style={{ color: '#10b981', fontSize: 20, flexShrink: 0 }} />
      <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' }}>
        {toast.message}
      </div>
    </div>
  )
}

export function useTutorShell(): TutorShellContextValue {
  const ctx = useContext(TutorShellContext)
  if (!ctx) throw new Error('useTutorShell must be used within TutorShellProvider')
  return ctx
}
