import { useEffect, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { NotificationBell } from '@/components/NotificationBell'
import { IconMenu, IconPanelLeft } from '@/components/ui/Icons'
import { RoleBadge } from '@/components/ui/RoleBadge'
import { useAuth } from '@/context/AuthContext'
import {
  DashboardSidebar,
  readSidebarCollapsed,
  writeSidebarCollapsed,
} from '@/layouts/DashboardSidebar'

interface DashboardLayoutProps {
  title: string
  children: ReactNode
}

export function DashboardLayout({ title, children }: DashboardLayoutProps) {
  const { profile, logOut } = useAuth()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(readSidebarCollapsed)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    writeSidebarCollapsed(collapsed)
  }, [collapsed])

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  const toggleCollapse = () => setCollapsed((prev) => !prev)

  return (
    <div className="flex min-h-screen bg-slate-50">
      {profile && (
        <DashboardSidebar
          role={profile.role}
          collapsed={collapsed}
          mobileOpen={mobileOpen}
          onToggleCollapse={toggleCollapse}
          onCloseMobile={() => setMobileOpen(false)}
          onLogOut={() => logOut()}
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
          <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              {collapsed && (
                <button
                  type="button"
                  onClick={toggleCollapse}
                  className="hidden rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 lg:inline-flex"
                  aria-label="Show sidebar"
                >
                  <IconPanelLeft className="h-5 w-5 rotate-180" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 lg:hidden"
                aria-label="Open menu"
              >
                <IconMenu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">{title}</p>
                {profile && (
                  <p className="truncate text-xs text-slate-500 lg:hidden">{profile.displayName}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <NotificationBell />
              {profile && (
                <div className="hidden items-center gap-2 sm:flex">
                  <span className="max-w-[140px] truncate text-sm text-slate-600">
                    {profile.displayName}
                  </span>
                  <RoleBadge role={profile.role} />
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-8 sm:px-6">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  )
}
