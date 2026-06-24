import { Link, useLocation } from 'react-router-dom'
import { Logo } from '@/components/ui/Logo'
import { RoleBadge } from '@/components/ui/RoleBadge'
import { IconArrowRightOnRectangle, IconPanelLeft, IconX } from '@/components/ui/Icons'
import { isNavLinkActive, NAV_LINKS, type NavLinkItem } from '@/layouts/navLinks'
import { ROLE_LABELS } from '@/layouts/pageTitles'
import type { UserRole } from '@/types'

const SIDEBAR_STORAGE_KEY = 'tutorhire-sidebar-collapsed'

interface DashboardSidebarProps {
  role: UserRole
  collapsed: boolean
  mobileOpen: boolean
  onToggleCollapse: () => void
  onCloseMobile: () => void
  onLogOut: () => void
}

function NavItem({
  link,
  active,
  collapsed,
  onNavigate,
}: {
  link: NavLinkItem
  active: boolean
  collapsed: boolean
  onNavigate?: () => void
}) {
  const Icon = link.icon

  return (
    <Link
      to={link.to}
      onClick={onNavigate}
      title={collapsed ? link.label : undefined}
      className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
        active
          ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/25'
          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
      } ${collapsed ? 'justify-center px-2' : ''}`}
    >
      <Icon className={`h-5 w-5 shrink-0 ${active ? 'text-white' : 'text-slate-500 group-hover:text-slate-700'}`} />
      {!collapsed && <span className="truncate">{link.label}</span>}
    </Link>
  )
}

export function DashboardSidebar({
  role,
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onCloseMobile,
  onLogOut,
}: DashboardSidebarProps) {
  const location = useLocation()
  const links = NAV_LINKS[role]

  const sidebarContent = (
    <>
      <div
        className={`flex items-center border-b border-slate-200/80 px-3 py-4 ${
          collapsed ? 'justify-center lg:px-2' : 'justify-between gap-2'
        }`}
      >
        {!collapsed ? (
          <Logo size="sm" />
        ) : (
          <Logo to={links[0]?.to ?? '/'} size="sm" variant="icon" />
        )}
        {!collapsed && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 lg:inline-flex"
            aria-label="Collapse sidebar"
          >
            <IconPanelLeft className="h-5 w-5" />
          </button>
        )}
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 lg:hidden"
          aria-label="Close menu"
        >
          <IconX className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Dashboard navigation">
        {!collapsed && (
          <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            {ROLE_LABELS[role]} menu
          </p>
        )}
        {links.map((link) => (
          <NavItem
            key={link.to}
            link={link}
            active={isNavLinkActive(location.pathname, link.to, role)}
            collapsed={collapsed}
            onNavigate={onCloseMobile}
          />
        ))}
      </nav>

      <div className="border-t border-slate-200/80 p-3">
        {!collapsed && (
          <div className="mb-2 flex justify-center">
            <RoleBadge role={role} />
          </div>
        )}
        <button
          type="button"
          onClick={onToggleCollapse}
          className={`mb-1 hidden w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 lg:flex ${
            collapsed ? 'justify-center px-2' : ''
          }`}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <IconPanelLeft className={`h-5 w-5 shrink-0 transition ${collapsed ? 'rotate-180' : ''}`} />
          {!collapsed && <span>Hide sidebar</span>}
        </button>
        <button
          type="button"
          onClick={() => {
            onCloseMobile()
            onLogOut()
          }}
          title={collapsed ? 'Log out' : undefined}
          className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50 hover:text-red-700 ${
            collapsed ? 'justify-center px-2' : ''
          }`}
        >
          <IconArrowRightOnRectangle className="h-5 w-5 shrink-0" />
          {!collapsed && <span>Log out</span>}
        </button>
      </div>
    </>
  )

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
          aria-label="Close menu overlay"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200/80 bg-white transition-transform duration-300 ease-in-out lg:static lg:z-auto lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'lg:w-[4.5rem]' : 'lg:w-64'}`}
      >
        {sidebarContent}
      </aside>
    </>
  )
}

export function readSidebarCollapsed(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

export function writeSidebarCollapsed(collapsed: boolean) {
  try {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed))
  } catch {
    /* ignore */
  }
}
