import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { AdminShellProvider, useAdminShell, AdminToast } from '@/context/AdminShellContext'
import { AdminFooter } from '@/layouts/admin/AdminFooter'
import { AdminSidebar } from '@/layouts/admin/AdminSidebar'
import { AdminTopbar } from '@/layouts/admin/AdminTopbar'
import '@/styles/admin-shell.css'
import '@/styles/admin-workspace.css'

export function AdminDashboardLayout() {
  return (
    <AdminShellProvider>
      <AdminShellInner />
    </AdminShellProvider>
  )
}

function AdminShellInner() {
  const { profile, logOut } = useAuth()
  const { theme, sidebarCollapsed, setMobileSidebarOpen } = useAdminShell()
  const location = useLocation()
  const isDashboardHome = location.pathname === '/admin'

  useEffect(() => {
    setMobileSidebarOpen(false)
  }, [location.pathname, location.search, setMobileSidebarOpen])

  if (!profile) return null

  return (
    <div
      className={`admin-shell${sidebarCollapsed ? ' sidebar-collapsed' : ''}`}
      data-theme={theme}
    >
      <div className="ambient-glow" aria-hidden />
      <div className="ambient-glow-2" aria-hidden />

      <AdminSidebar displayName={profile.displayName} onLogOut={() => logOut()} />

      <div className="admin-main-wrap">
        <AdminTopbar />
        <main className={isDashboardHome ? 'admin-dashboard-page' : 'admin-subpage'}>
          <Outlet />
        </main>
        <AdminFooter />
      </div>
      <AdminToast />
    </div>
  )
}
