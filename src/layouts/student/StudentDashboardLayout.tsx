import { Outlet, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import { StudentShellProvider, useStudentShell, StudentToast } from '@/context/StudentShellContext'
import { LoadingSpinner } from '@/components/LoadingSpinner'
import { StudentFooter } from '@/layouts/student/StudentFooter'
import { StudentSidebar } from '@/layouts/student/StudentSidebar'
import { StudentTopbar } from '@/layouts/student/StudentTopbar'
import '@/styles/student-shell.css'

export function StudentDashboardLayout() {
  return (
    <StudentShellProvider>
      <StudentShellInner />
    </StudentShellProvider>
  )
}

function StudentShellInner() {
  const { profile, logOut } = useAuth()
  const { theme, sidebarCollapsed, settings, settingsReady, setMobileSidebarOpen } = useStudentShell()
  const location = useLocation()
  const isDashboardHome = location.pathname === '/student'
  const isMessagesPage = location.pathname.startsWith('/messages')

  useEffect(() => {
    setMobileSidebarOpen(false)
  }, [location.pathname, setMobileSidebarOpen])

  if (!profile) return null
  if (!settingsReady) {
    return (
      <div className="student-shell" data-theme={theme}>
        <LoadingSpinner label="Loading..." variant="student" />
      </div>
    )
  }

  return (
    <div
      className={`student-shell${sidebarCollapsed ? ' sidebar-collapsed' : ''}`}
      data-theme={theme}
      data-student-font-size={settings.fontSize}
    >
      <div className="ambient-glow" aria-hidden />
      <div className="ambient-glow-2" aria-hidden />

      <StudentSidebar displayName={profile.displayName} onLogOut={() => logOut()} />

      <div className="student-main-wrap">
        <StudentTopbar />
        <main
          className={
            isMessagesPage
              ? 'elevated-messages-page'
              : isDashboardHome
                ? 'student-dashboard-page'
                : 'student-subpage'
          }
        >
          <Outlet />
        </main>
        {!isMessagesPage && <StudentFooter />}
      </div>
      <StudentToast />
    </div>
  )
}
