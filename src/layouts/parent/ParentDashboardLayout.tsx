import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { ParentShellProvider, useParentShell, ParentToast } from '@/context/ParentShellContext'
import { ParentFooter } from '@/layouts/parent/ParentFooter'
import { ParentSidebar } from '@/layouts/parent/ParentSidebar'
import { ParentTopbar } from '@/layouts/parent/ParentTopbar'
import '@/styles/parent-shell.css'

export function ParentDashboardLayout() {
  return (
    <ParentShellProvider>
      <ParentShellInner />
    </ParentShellProvider>
  )
}

function ParentShellInner() {
  const { profile, logOut } = useAuth()
  const { theme, sidebarCollapsed, setMobileSidebarOpen } = useParentShell()
  const location = useLocation()
  const isDashboardHome = location.pathname === '/parent'
  const isMessagesPage = location.pathname.startsWith('/messages')

  useEffect(() => {
    setMobileSidebarOpen(false)
  }, [location.pathname, setMobileSidebarOpen])

  if (!profile) return null

  return (
    <div
      className={`parent-shell${sidebarCollapsed ? ' sidebar-collapsed' : ''}`}
      data-theme={theme}
    >
      <div className="ambient-glow" aria-hidden />
      <div className="ambient-glow-2" aria-hidden />

      <ParentSidebar displayName={profile.displayName} onLogOut={() => logOut()} />

      <div className="parent-main-wrap">
        <ParentTopbar />
        <main
          className={
            isMessagesPage
              ? 'elevated-messages-page'
              : isDashboardHome
                ? 'parent-dashboard-page'
                : 'parent-subpage'
          }
        >
          <Outlet />
        </main>
        {!isMessagesPage && <ParentFooter />}
      </div>
      <ParentToast />
    </div>
  )
}

