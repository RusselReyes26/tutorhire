import { Icon } from '@iconify/react'
import { Link, useLocation } from 'react-router-dom'
import { useAdminShell } from '@/context/AdminShellContext'
import { getInitials } from '@/utils/studentUi'

type AdminTab =
  | 'overview'
  | 'analytics'
  | 'revenue'
  | 'users'
  | 'verification'
  | 'credentials'
  | 'tutors'
  | 'reports'
  | 'announcements'
  | 'settings'
  | 'audit'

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
    to: '/admin?tab=verification',
    tab: 'verification',
    label: 'Verification',
    icon: 'ph:seal-check',
    badgeClass: 'warn',
  },
  { to: '/admin?tab=tutors', tab: 'tutors', label: 'Tutor Profiles', icon: 'ph:user-circle' },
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
    pendingReports,
  } = useAdminShell()
  const initials = getInitials(displayName)
  const revenueBadge = stats ? `₱${stats.totalVerificationRevenue.toLocaleString('en-PH')}` : '—'

  function resolveBadge(link: NavLinkConfig): string | number | undefined {
    if (link.badge !== undefined) return link.badge
    if (link.tab === 'users' && stats) return stats.totalUsers
    if (link.tab === 'verification') return pendingVerifications
    if (link.tab === 'reports') return pendingReports
    if (link.tab === 'tutors' && stats) return stats.tutors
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
        ? badge > 0 || link.tab === 'users' || link.tab === 'tutors' || link.tab === 'verification'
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
          <Link
            to="/admin"
            className="admin-sidebar-brand"
            title={sidebarCollapsed ? 'TutorHire Admin' : undefined}
            onClick={() => setMobileSidebarOpen(false)}
          >
            <div className="admin-sidebar-logo">
              <Icon icon="ph:graduation-cap-fill" style={{ color: '#fff', fontSize: 18 }} />
            </div>
            {!sidebarCollapsed && (
              <div className="admin-sidebar-brand-text">
                <div className="admin-sidebar-brand-name">TutorHire</div>
                <span className="admin-badge" style={{ marginTop: 4 }}>
                  <Icon icon="ph:shield-star-fill" style={{ fontSize: 10 }} />
                  Admin
                </span>
              </div>
            )}
          </Link>
          {!sidebarCollapsed && (
            <button
              type="button"
              className="admin-sidebar-collapse-btn"
              onClick={toggleSidebarCollapsed}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
            >
              <Icon icon="ph:sidebar-simple" width={18} />
            </button>
          )}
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
              <button
                type="button"
                className="admin-sidebar-expand-btn"
                onClick={toggleSidebarCollapsed}
                aria-label="Expand sidebar"
                title="Expand sidebar"
              >
                <Icon icon="ph:sidebar-simple" width={18} style={{ transform: 'scaleX(-1)' }} />
              </button>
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
