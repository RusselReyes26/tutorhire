import { Icon } from '@iconify/react'
import { Link, useLocation } from 'react-router-dom'
import { tutorhireLogo } from '@/assets'
import { useAdminShell } from '@/context/AdminShellContext'
import { getInitials } from '@/utils/studentUi'

type AdminTab =
  | 'overview'
  | 'analytics'
  | 'revenue'
  | 'users'
  | 'verification'
  | 'credentials'
  | 'reports'
  | 'announcements'
  | 'settings'
  | 'audit'
  | 'assignments'

interface NavLinkConfig {
  to?: string
  tab?: AdminTab
  label: string
  icon: string
  badge?: string | number
  badgeClass?: 'warn' | 'danger' | 'revenue'
}

const OVERVIEW_LINKS: NavLinkConfig[] = [
  { to: '/admin', tab: 'overview', label: 'Dashboard', icon: 'ph:squares-four' },
  { to: '/admin?tab=analytics', tab: 'analytics', label: 'Analytics', icon: 'ph:chart-line-up' },
  { to: '/admin?tab=revenue', tab: 'revenue', label: 'Revenue', icon: 'ph:wallet', badgeClass: 'revenue' },
]

const MANAGEMENT_LINKS: NavLinkConfig[] = [
  { to: '/admin?tab=users', tab: 'users', label: 'All Users', icon: 'ph:users' },
  {
    to: '/admin?tab=assignments',
    tab: 'assignments',
    label: 'Assignments',
    icon: 'ph:clipboard-text',
  },
  {
    to: '/admin?tab=verification',
    tab: 'verification',
    label: 'Verification',
    icon: 'ph:seal-check',
    badgeClass: 'warn',
  },
  {
    to: '/admin?tab=credentials',
    tab: 'credentials',
    label: 'Credentials',
    icon: 'ph:scroll',
    badgeClass: 'warn',
  },
  {
    to: '/admin?tab=reports',
    tab: 'reports',
    label: 'Reports',
    icon: 'ph:flag',
    badgeClass: 'danger',
  },
]

const SYSTEM_LINKS: NavLinkConfig[] = [
  { to: '/admin?tab=announcements', tab: 'announcements', label: 'Announcements', icon: 'ph:megaphone-simple' },
  { to: '/admin?tab=settings', tab: 'settings', label: 'Settings', icon: 'ph:gear-six' },
  { to: '/admin?tab=audit', tab: 'audit', label: 'Audit Log', icon: 'ph:file-text' },
]

function currentTab(search: string): AdminTab {
  return (new URLSearchParams(search).get('tab') as AdminTab) || 'overview'
}

function isActive(pathname: string, search: string, tab?: AdminTab): boolean {
  if (pathname !== '/admin') return false
  return currentTab(search) === (tab ?? 'overview')
}

function NavBadge({
  count,
  collapsed,
  badgeClass,
}: {
  count: string | number
  collapsed: boolean
  badgeClass?: 'warn' | 'danger' | 'revenue'
}) {
  if (collapsed) {
    return <span className="admin-nav-badge-dot" aria-label={`${count}`} />
  }
  return (
    <span className={`admin-nav-badge${badgeClass ? ` ${badgeClass}` : ''}`}>
      {count}
    </span>
  )
}

interface AdminSidebarProps {
  displayName: string
  onLogOut: () => void
}

export function AdminSidebar({ displayName, onLogOut }: AdminSidebarProps) {
  const location = useLocation()
  const {
    mobileSidebarOpen,
    setMobileSidebarOpen,
    sidebarCollapsed,
    toggleSidebarCollapsed,
    stats,
    pendingVerifications,
    pendingCredentials,
    pendingReports,
  } = useAdminShell()
  const initials = getInitials(displayName)
  const revenueBadge = stats ? `₱${stats.totalVerificationRevenue.toLocaleString('en-PH')}` : '—'

  function resolveBadge(link: NavLinkConfig): string | number | undefined {
    if (link.badge !== undefined) return link.badge
    if (link.tab === 'users' && stats) return stats.students + stats.parents + stats.tutors
    if (link.tab === 'verification') return pendingVerifications
    if (link.tab === 'credentials') return pendingCredentials
    if (link.tab === 'reports') return pendingReports
    if (link.tab === 'revenue') return revenueBadge
    return undefined
  }

  function renderLink(link: NavLinkConfig) {
    const active = isActive(location.pathname, location.search, link.tab)
    const itemClass = `admin-nav-item${active ? ' active' : ''}${sidebarCollapsed ? ' collapsed' : ''}`
    const badge = resolveBadge(link)
    const showBadge =
      badge !== undefined &&
      (typeof badge === 'number'
        ? badge > 0 || link.tab === 'users' || link.tab === 'verification' || link.tab === 'credentials'
        : true)

    if (!link.to) return null

    return (
      <Link
        key={link.to}
        to={link.to}
        className={itemClass}
        title={sidebarCollapsed ? link.label : undefined}
        onClick={() => setMobileSidebarOpen(false)}
      >
        <span className="admin-nav-icon-wrap">
          <Icon icon={link.icon} width={18} />
          {sidebarCollapsed && showBadge && (
            <NavBadge count={badge!} collapsed badgeClass={link.badgeClass} />
          )}
        </span>
        {!sidebarCollapsed && (
          <>
            <span className="admin-nav-label">{link.label}</span>
            {showBadge && <NavBadge count={badge!} collapsed={false} badgeClass={link.badgeClass} />}
          </>
        )}
      </Link>
    )
  }

  return (
    <>
      <button
        type="button"
        className={`admin-sidebar-overlay${mobileSidebarOpen ? ' open' : ''}`}
        onClick={() => setMobileSidebarOpen(false)}
        aria-label="Close menu overlay"
      />
      <aside
        className={`admin-sidebar${mobileSidebarOpen ? ' open' : ''}${sidebarCollapsed ? ' collapsed' : ''}`}
      >
        <div className="admin-sidebar-header">
          <div className="admin-sidebar-brand">
            <button
              type="button"
              className="admin-sidebar-logo-btn"
              onClick={() => {
                toggleSidebarCollapsed()
                setMobileSidebarOpen(false)
              }}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              <img src={tutorhireLogo} alt="" className="admin-sidebar-logo-img" />
            </button>
            {!sidebarCollapsed && (
              <Link
                to="/admin"
                className="admin-sidebar-brand-text"
                onClick={() => setMobileSidebarOpen(false)}
              >
                <div className="admin-sidebar-brand-name">TutorHire</div>
                <span className="admin-badge" style={{ marginTop: 4 }}>
                  <Icon icon="ph:shield-star-fill" style={{ fontSize: 10 }} />
                  Admin
                </span>
              </Link>
            )}
          </div>
        </div>

        <nav className="admin-sidebar-nav" aria-label="Admin navigation">
          {!sidebarCollapsed && <div className="admin-nav-section-label">Overview</div>}
          {OVERVIEW_LINKS.map(renderLink)}

          {!sidebarCollapsed && (
            <div className="admin-nav-section-label" style={{ paddingTop: 20 }}>
              Management
            </div>
          )}
          {sidebarCollapsed && <div className="admin-nav-section-divider" aria-hidden />}
          {MANAGEMENT_LINKS.map(renderLink)}

          {!sidebarCollapsed && (
            <div className="admin-nav-section-label" style={{ paddingTop: 20 }}>
              System
            </div>
          )}
          {sidebarCollapsed && <div className="admin-nav-section-divider" aria-hidden />}
          {SYSTEM_LINKS.map(renderLink)}
        </nav>

        <div className="admin-sidebar-footer">
          {sidebarCollapsed ? (
            <div className="admin-sidebar-footer-collapsed">
              <div className="admin-sidebar-user-avatar" title={displayName}>
                {initials}
              </div>
              <button
                type="button"
                className="admin-sidebar-sign-out"
                onClick={onLogOut}
                aria-label="Sign out"
                title="Sign out"
              >
                <Icon icon="ph:sign-out" width={16} />
              </button>
            </div>
          ) : (
            <div className="admin-sidebar-footer-expanded">
              <div
                className="admin-sidebar-user-avatar"
                style={{ background: 'linear-gradient(135deg, #f43f5e, #fb923c)' }}
              >
                {initials}
              </div>
              <div className="admin-sidebar-user-info">
                <div className="admin-sidebar-user-name">{displayName}</div>
                <div className="admin-sidebar-user-plan">Super Admin</div>
              </div>
              <button
                type="button"
                className="admin-sidebar-sign-out"
                onClick={onLogOut}
                aria-label="Sign out"
                title="Sign out"
              >
                <Icon icon="ph:sign-out" width={16} />
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  )
}
