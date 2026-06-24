import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { TutorShellProvider, useTutorShell, TutorToast } from '@/context/TutorShellContext'
import { TutorFooter } from '@/layouts/tutor/TutorFooter'
import { TutorSidebar } from '@/layouts/tutor/TutorSidebar'
import { TutorTopbar } from '@/layouts/tutor/TutorTopbar'
import '@/styles/tutor-shell.css'

export function TutorDashboardLayout() {
  return (
    <TutorShellProvider>
      <TutorShellInner />
    </TutorShellProvider>
  )
}

function TutorShellInner() {
  const { profile, logOut } = useAuth()
  const { theme, sidebarCollapsed, setMobileSidebarOpen } = useTutorShell()
  const location = useLocation()
  const isDashboardHome = location.pathname === '/tutor'
  const isMessagesPage = location.pathname.startsWith('/messages')

  useEffect(() => {
    setMobileSidebarOpen(false)
  }, [location.pathname, setMobileSidebarOpen])

  if (!profile) return null

  return (
    <div
      className={`tutor-shell${sidebarCollapsed ? ' sidebar-collapsed' : ''}`}
      data-theme={theme}
    >
      <div className="ambient-glow" aria-hidden />
      <div className="ambient-glow-2" aria-hidden />

      <TutorSidebar displayName={profile.displayName} onLogOut={() => logOut()} />

      <div className="tutor-main-wrap">
        <TutorTopbar />
        <main
          className={
            isMessagesPage
              ? 'elevated-messages-page'
              : isDashboardHome
                ? 'tutor-dashboard-page'
                : 'tutor-subpage'
          }
        >
          <Outlet />
        </main>
        {!isMessagesPage && <TutorFooter />}
      </div>
      <TutorToast />
    </div>
  )
}
