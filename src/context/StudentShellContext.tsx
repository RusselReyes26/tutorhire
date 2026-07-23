import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { Icon } from '@iconify/react'
import { useAuth } from '@/context/AuthContext'
import { useStudentShellStats, type StudentShellStats } from '@/hooks/useStudentShellStats'
import { ensureStudentSettings, subscribeStudentSettings, updateStudentSettings, type StudentSettingsFirestore } from '@/services/studentSettings'
import { ensureStudentProfile } from '@/services/students'
import { syncStudentReviewIdentity } from '@/services/tutorProfileReviews'
import { getUserProfile, updateUserShowOnlineStatus } from '@/services/users'
import {
  applyFontSize,
  DEFAULT_STUDENT_SETTINGS,
  type StudentAppSettings,
} from '@/utils/studentSettings'
import {
  loadStudentDisplayName,
  loadStudentGrade,
  setStudentProfileCache,
} from '@/utils/studentProfileStorage'

const THEME_KEY = 'tutorhire-theme'
const SIDEBAR_COLLAPSED_KEY = 'tutorhire-student-sidebar-collapsed'

function readSidebarCollapsed(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true'
  } catch {
    return false
  }
}

type StudentTheme = 'dark' | 'light'

interface ToastState {
  message: string
  icon: string
}

interface StudentShellContextValue extends StudentShellStats {
  theme: StudentTheme
  toggleTheme: () => void
  setTheme: (theme: StudentTheme) => void
  settings: StudentAppSettings
  settingsReady: boolean
  updateAppSettings: (patch: Partial<StudentSettingsFirestore>) => Promise<void>
  showToast: (message: string, icon?: string) => void
  toast: ToastState | null
  mobileSidebarOpen: boolean
  setMobileSidebarOpen: (open: boolean) => void
  sidebarCollapsed: boolean
  toggleSidebarCollapsed: () => void
  setSidebarCollapsed: (collapsed: boolean) => void
}

const StudentShellContext = createContext<StudentShellContextValue | null>(null)

export { StudentShellContext }

function readTheme(): StudentTheme {
  try {
    const stored = localStorage.getItem(THEME_KEY)
    return stored === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

export function StudentShellProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth()
  const stats = useStudentShellStats()
  const [theme, setTheme] = useState<StudentTheme>(readTheme)
  const [settings, setSettings] = useState<StudentAppSettings>(DEFAULT_STUDENT_SETTINGS)
  const [settingsReady, setSettingsReady] = useState(false)
  const [toast, setToast] = useState<ToastState | null>(null)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(readSidebarCollapsed)

  useEffect(() => {
    if (!profile?.uid || profile.role !== 'student') {
      setSettings(DEFAULT_STUDENT_SETTINGS)
      setSettingsReady(true)
      return
    }

    let cancelled = false
    setSettingsReady(false)

    void ensureStudentProfile(profile.uid, profile.email, profile.displayName).then((student) => {
      if (!cancelled) setStudentProfileCache(student)
    })

    void ensureStudentSettings(profile.uid).then((loaded) => {
      if (cancelled) return
      setSettings(loaded)
      setTheme(loaded.theme)
      setSidebarCollapsed(loaded.sidebarCollapsed)
      applyFontSize(loaded.fontSize)
      setSettingsReady(true)
    })

    const unsubscribe = subscribeStudentSettings(profile.uid, (loaded) => {
      if (cancelled) return
      setSettings(loaded)
      setTheme(loaded.theme)
      setSidebarCollapsed(loaded.sidebarCollapsed)
      applyFontSize(loaded.fontSize)
      setSettingsReady(true)
    })

    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [profile?.uid, profile?.role])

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
    setSidebarCollapsed((prev) => {
      const next = !prev
      if (profile?.uid) {
        void updateStudentSettings(profile.uid, { sidebarCollapsed: next }).catch(() => {
          /* snapshot will reconcile on next load */
        })
      }
      return next
    })
  }, [profile?.uid])

  const setSidebarCollapsedValue = useCallback((collapsed: boolean) => {
    setSidebarCollapsed(collapsed)
  }, [])

  const setThemeValue = useCallback((next: StudentTheme) => {
    setTheme(next)
  }, [])

  const showToast = useCallback((message: string, icon = 'ph:check-circle-fill') => {
    setToast({ message, icon })
    window.setTimeout(() => setToast(null), 3000)
  }, [])

  const updateAppSettings = useCallback(
    async (patch: Partial<StudentSettingsFirestore>) => {
      if (!profile?.uid) return

      const appearancePatch: Partial<StudentSettingsFirestore> = { ...patch }
      if (patch.theme !== undefined) setTheme(patch.theme)
      if (patch.sidebarCollapsed !== undefined) setSidebarCollapsed(patch.sidebarCollapsed)
      if (patch.fontSize !== undefined) applyFontSize(patch.fontSize)

      const previousShowRatings = settings.showRatings
      const next = await updateStudentSettings(profile.uid, appearancePatch)
      setSettings(next)

      if (typeof patch.showOnlineStatus === 'boolean') {
        void updateUserShowOnlineStatus(profile.uid, patch.showOnlineStatus).catch(() => {
          showToast('Could not sync online status preference', 'ph:warning')
        })
      }

      if (
        typeof patch.showRatings === 'boolean' &&
        patch.showRatings !== previousShowRatings
      ) {
        try {
          const userProfile = await getUserProfile(profile.uid)
          const displayName = loadStudentDisplayName(
            profile.uid,
            userProfile?.displayName ?? profile.displayName,
          )
          const grade = loadStudentGrade(profile.uid)
          await syncStudentReviewIdentity(profile.uid, patch.showRatings, displayName, grade)
        } catch {
          showToast('Settings saved, but review visibility could not be updated', 'ph:warning')
        }
      }
    },
    [profile, settings.showRatings, showToast],
  )

  const toggleTheme = useCallback(() => {
    setTheme((current) => {
      const next = current === 'dark' ? 'light' : 'dark'
      showToast(
        `Switched to ${next === 'dark' ? 'Dark' : 'Light'} Mode`,
        next === 'dark' ? 'ph:moon' : 'ph:sun',
      )
      if (profile?.uid) {
        void updateStudentSettings(profile.uid, { theme: next }).catch(() => {
          showToast('Could not save theme preference', 'ph:warning')
        })
      }
      return next
    })
  }, [profile?.uid, showToast])

  const value = useMemo(
    () => ({
      ...stats,
      theme,
      toggleTheme,
      setTheme: setThemeValue,
      settings,
      settingsReady,
      updateAppSettings,
      showToast,
      toast,
      mobileSidebarOpen,
      setMobileSidebarOpen,
      sidebarCollapsed,
      toggleSidebarCollapsed,
      setSidebarCollapsed: setSidebarCollapsedValue,
    }),
    [
      stats,
      theme,
      toggleTheme,
      setThemeValue,
      settings,
      settingsReady,
      updateAppSettings,
      showToast,
      toast,
      mobileSidebarOpen,
      sidebarCollapsed,
      toggleSidebarCollapsed,
      setSidebarCollapsedValue,
    ],
  )

  return (
    <StudentShellContext.Provider value={value}>{children}</StudentShellContext.Provider>
  )
}

export function StudentToast() {
  const { toast } = useStudentShell()
  if (!toast) return null

  return (
    <div className="student-toast show" role="status">
      <Icon icon={toast.icon} style={{ color: '#10b981', fontSize: 20, flexShrink: 0 }} />
      <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' }}>
        {toast.message}
      </div>
    </div>
  )
}

export function useStudentShell(): StudentShellContextValue {
  const ctx = useContext(StudentShellContext)
  if (!ctx) throw new Error('useStudentShell must be used within StudentShellProvider')
  return ctx
}
