import { Icon } from '@iconify/react'
import { Link, useLocation } from 'react-router-dom'
import { tutorhireLogo } from '@/assets'
import { useTutorShell } from '@/context/TutorShellContext'
import { isNavLinkActive } from '@/layouts/navLinks'
import { getInitials } from '@/utils/studentUi'

interface NavLinkConfig {
  to?: string
  label: string
  icon: string
  badgeKey?: 'appointments' | 'assignments' | 'messages'
  placeholder?: boolean
}

const MAIN_LINKS: NavLinkConfig[] = [
  { to: '/tutor', label: 'Dashboard', icon: 'ph:squares-four-fill' },
  { to: '/tutor/profile', label: 'My Profile', icon: 'ph:user-circle' },
  { to: '/tutor/verification', label: 'Get Verified', icon: 'ph:seal-check' },
  { to: '/tutor/appointments', label: 'Appointments', icon: 'ph:calendar-dots', badgeKey: 'appointments' },
  { to: '/tutor/assignments', label: 'Assignments', icon: 'ph:notebook', badgeKey: 'assignments' },
  { to: '/messages', label: 'Messages', icon: 'ph:chat-circle-dots', badgeKey: 'messages' },
]

const WORKSPACE_LINKS: NavLinkConfig[] = [
  { to: '/tutor/students', label: 'My Students', icon: 'ph:users-three' },
  { to: '/tutor/earnings', label: 'Earnings', icon: 'ph:wallet' },
  { to: '/tutor/sessions', label: 'Session History', icon: 'ph:clock-counter-clockwise' },
]

const ACCOUNT_LINKS: NavLinkConfig[] = [
  { to: '/tutor/settings', label: 'Settings', icon: 'ph:gear-six' },
  { to: '/tutor/help', label: 'Help Center', icon: 'ph:lifebuoy' },
]

function NavBadge({
  count,
  variant,
  collapsed,
}: {
  count: number
  variant?: 'assignments'
  collapsed: boolean
}) {
  if (count <= 0) return null

  if (collapsed) {
    return <span className="tutor-nav-badge-dot" aria-label={`${count} notifications`} />
  }

  return (
    <span
      className="tutor-nav-badge"
      style={variant === 'assignments' ? { background: '#f43f5e' } : undefined}
    >
      {count > 9 ? '9+' : count}
    </span>
  )
}

function NavSection({
  title,
  links,
  collapsed,
}: {
  title: string
  links: NavLinkConfig[]
  collapsed: boolean
}) {
  const location = useLocation()
  const {
    showToast,
    setMobileSidebarOpen,
    pendingRequests,
    assignmentsToGrade,
    unreadMessages,
  } = useTutorShell()

  function resolveBadge(link: NavLinkConfig): number | undefined {
    if (link.badgeKey === 'appointments' && pendingRequests > 0) return pendingRequests
    if (link.badgeKey === 'assignments' && assignmentsToGrade > 0) return assignmentsToGrade
    if (link.badgeKey === 'messages' && unreadMessages > 0) return unreadMessages
    return undefined
  }

  return (
    <>
      {!collapsed && (
        <div className="tutor-nav-section-label" style={{ paddingTop: title === 'Main' ? 0 : 20 }}>
          {title}
        </div>
      )}
      {collapsed && title !== 'Main' && <div className="tutor-nav-section-divider" aria-hidden />}
      {links.map((link) => {
        const badge = resolveBadge(link)
        const active = link.to ? isNavLinkActive(location.pathname, link.to, 'tutor') : false
        const itemClass = `tutor-nav-item${active ? ' active' : ''}${collapsed ? ' collapsed' : ''}`

        if (link.placeholder || !link.to) {
          return (
            <button
              key={link.label}
              type="button"
              className={itemClass}
              title={collapsed ? link.label : undefined}
              onClick={() => {
                setMobileSidebarOpen(false)
                showToast('Coming soon', 'ph:clock')
              }}
            >
              <span className="tutor-nav-icon-wrap">
                <Icon icon={link.icon} width={18} />
              </span>
              {!collapsed && <span className="tutor-nav-label">{link.label}</span>}
            </button>
          )
        }

        return (
          <Link
            key={link.to}
            to={link.to}
            className={itemClass}
            title={collapsed ? link.label : undefined}
            onClick={() => setMobileSidebarOpen(false)}
          >
            <span className="tutor-nav-icon-wrap">
              <Icon icon={link.icon} width={18} />
              {collapsed && badge !== undefined && badge > 0 && (
                <NavBadge
                  count={badge}
                  variant={link.label === 'Assignments' ? 'assignments' : undefined}
                  collapsed
                />
              )}
            </span>
            {!collapsed && (
              <>
                <span className="tutor-nav-label">{link.label}</span>
                {badge !== undefined && badge > 0 && (
                  <NavBadge
                    count={badge}
                    variant={link.label === 'Assignments' ? 'assignments' : undefined}
                    collapsed={false}
                  />
                )}
              </>
            )}
          </Link>
        )
      })}
    </>
  )
}

interface TutorSidebarProps {
  displayName: string
  onLogOut: () => void
}

export function TutorSidebar({ displayName, onLogOut }: TutorSidebarProps) {
  const {
    mobileSidebarOpen,
    setMobileSidebarOpen,
    sidebarCollapsed,
    toggleSidebarCollapsed,
    verified,
  } = useTutorShell()
  const initials = getInitials(displayName)

  return (
    <>
      <button
        type="button"
        className={`tutor-sidebar-overlay${mobileSidebarOpen ? ' open' : ''}`}
        onClick={() => setMobileSidebarOpen(false)}
        aria-label="Close menu overlay"
      />
      <aside
        className={`tutor-sidebar${mobileSidebarOpen ? ' open' : ''}${sidebarCollapsed ? ' collapsed' : ''}`}
      >
        <div className="tutor-sidebar-header">
          <Link
            to="/tutor"
            className="tutor-sidebar-brand"
            title={sidebarCollapsed ? 'TutorHire' : undefined}
            onClick={() => setMobileSidebarOpen(false)}
          >
            <div className="tutor-sidebar-logo">
              <img src={tutorhireLogo} alt="" className="tutor-sidebar-logo-img" />
            </div>
            {!sidebarCollapsed && (
              <div className="tutor-sidebar-brand-text">
                <div className="tutor-sidebar-brand-name">TutorHire</div>
                <div className="tutor-sidebar-brand-sub">Rosario, Batangas</div>
              </div>
            )}
          </Link>
          {!sidebarCollapsed && (
            <button
              type="button"
              className="tutor-sidebar-collapse-btn"
              onClick={toggleSidebarCollapsed}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
            >
              <Icon icon="ph:sidebar-simple" width={18} />
            </button>
          )}
        </div>

        <nav className="tutor-sidebar-nav" aria-label="Tutor navigation">
          <NavSection title="Main" links={MAIN_LINKS} collapsed={sidebarCollapsed} />
          <NavSection title="Workspace" links={WORKSPACE_LINKS} collapsed={sidebarCollapsed} />
          <NavSection title="Account" links={ACCOUNT_LINKS} collapsed={sidebarCollapsed} />
        </nav>

        <div className="tutor-sidebar-footer">
          {sidebarCollapsed ? (
            <div className="tutor-sidebar-footer-collapsed">
              <button
                type="button"
                className="tutor-sidebar-expand-btn"
                onClick={toggleSidebarCollapsed}
                aria-label="Expand sidebar"
                title="Expand sidebar"
              >
                <Icon icon="ph:sidebar-simple" width={18} style={{ transform: 'scaleX(-1)' }} />
              </button>
              <div className="tutor-sidebar-user-avatar" title={displayName}>
                {initials}
              </div>
              <button
                type="button"
                className="tutor-sidebar-sign-out"
                onClick={onLogOut}
                aria-label="Sign out"
                title="Sign out"
              >
                <Icon icon="ph:sign-out" width={16} />
              </button>
            </div>
          ) : (
            <div className="tutor-sidebar-footer-expanded">
              <div className="tutor-sidebar-user-avatar">{initials}</div>
              <div className="tutor-sidebar-user-info">
                <div className="tutor-sidebar-user-name">{displayName}</div>
                <div className="tutor-sidebar-user-plan">
                  {verified ? 'Verified Tutor' : 'Tutor · Not live'}
                </div>
              </div>
              <button
                type="button"
                className="tutor-sidebar-sign-out"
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
