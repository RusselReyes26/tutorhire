import { Icon } from '@iconify/react'
import { Link, useLocation } from 'react-router-dom'
import { useStudentShell } from '@/context/StudentShellContext'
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
  { to: '/student', label: 'Dashboard', icon: 'ph:squares-four-fill' },
  { to: '/tutors', label: 'Find Tutors', icon: 'ph:magnifying-glass' },
  { to: '/student/appointments', label: 'Appointments', icon: 'ph:calendar-dots', badgeKey: 'appointments' },
  { to: '/student/assignments', label: 'Assignments', icon: 'ph:notebook', badgeKey: 'assignments' },
  { to: '/messages', label: 'Messages', icon: 'ph:chat-circle-dots', badgeKey: 'messages' },
]

const LEARNING_LINKS: NavLinkConfig[] = [
  { to: '/student/progress', label: 'My Progress', icon: 'ph:chart-line-up' },
  { to: '/student/sessions', label: 'Sessions', icon: 'ph:video-camera' },
]

const ACCOUNT_LINKS: NavLinkConfig[] = [
  { to: '/student/profile', label: 'My Profile', icon: 'ph:user-circle' },
  { to: '/student/settings', label: 'Settings', icon: 'ph:gear-six' },
  { to: '/student/help', label: 'Help Center', icon: 'ph:lifebuoy' },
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
    return <span className="student-nav-badge-dot" aria-label={`${count} notifications`} />
  }

  return (
    <span
      className="student-nav-badge"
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
  const { showToast, setMobileSidebarOpen, upcomingCount, pendingAssignments, unreadMessages } =
    useStudentShell()

  function resolveBadge(link: NavLinkConfig): number | undefined {
    if (link.badgeKey === 'appointments' && upcomingCount > 0) return upcomingCount
    if (link.badgeKey === 'assignments' && pendingAssignments > 0) return pendingAssignments
    if (link.badgeKey === 'messages' && unreadMessages > 0) return unreadMessages
    return undefined
  }

  return (
    <>
      {!collapsed && (
        <div
          className="student-nav-section-label"
          style={{ paddingTop: title === 'Main' ? 0 : 20 }}
        >
          {title}
        </div>
      )}
      {collapsed && title !== 'Main' && <div className="student-nav-section-divider" aria-hidden />}
      {links.map((link) => {
        const badge = resolveBadge(link)
        const active = link.to ? isNavLinkActive(location.pathname, link.to, 'student') : false
        const itemClass = `student-nav-item${active ? ' active' : ''}${collapsed ? ' collapsed' : ''}`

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
              <span className="student-nav-icon-wrap">
                <Icon icon={link.icon} width={18} />
              </span>
              {!collapsed && <span className="student-nav-label">{link.label}</span>}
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
            <span className="student-nav-icon-wrap">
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
                <span className="student-nav-label">{link.label}</span>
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

interface StudentSidebarProps {
  displayName: string
  onLogOut: () => void
}

export function StudentSidebar({ displayName, onLogOut }: StudentSidebarProps) {
  const {
    mobileSidebarOpen,
    setMobileSidebarOpen,
    sidebarCollapsed,
    toggleSidebarCollapsed,
  } = useStudentShell()
  const initials = getInitials(displayName)

  return (
    <>
      <button
        type="button"
        className={`student-sidebar-overlay${mobileSidebarOpen ? ' open' : ''}`}
        onClick={() => setMobileSidebarOpen(false)}
        aria-label="Close menu overlay"
      />
      <aside
        className={`student-sidebar${mobileSidebarOpen ? ' open' : ''}${sidebarCollapsed ? ' collapsed' : ''}`}
      >
        <div className="student-sidebar-header">
          <Link
            to="/student"
            className="student-sidebar-brand"
            title={sidebarCollapsed ? 'TutorHire' : undefined}
            onClick={() => setMobileSidebarOpen(false)}
          >
            <div className="student-sidebar-logo">
              <Icon icon="ph:graduation-cap-fill" style={{ color: '#fff', fontSize: 18 }} />
            </div>
            {!sidebarCollapsed && (
              <div className="student-sidebar-brand-text">
                <div className="student-sidebar-brand-name">TutorHire</div>
                <div className="student-sidebar-brand-sub">Rosario, Batangas</div>
              </div>
            )}
          </Link>
          {!sidebarCollapsed && (
            <button
              type="button"
              className="student-sidebar-collapse-btn"
              onClick={toggleSidebarCollapsed}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
            >
              <Icon icon="ph:sidebar-simple" width={18} />
            </button>
          )}
        </div>

        <nav className="student-sidebar-nav" aria-label="Student navigation">
          <NavSection title="Main" links={MAIN_LINKS} collapsed={sidebarCollapsed} />
          <NavSection title="Learning" links={LEARNING_LINKS} collapsed={sidebarCollapsed} />
          <NavSection title="Account" links={ACCOUNT_LINKS} collapsed={sidebarCollapsed} />
        </nav>

        <div className="student-sidebar-footer">
          {sidebarCollapsed ? (
            <div className="student-sidebar-footer-collapsed">
              <button
                type="button"
                className="student-sidebar-expand-btn"
                onClick={toggleSidebarCollapsed}
                aria-label="Expand sidebar"
                title="Expand sidebar"
              >
                <Icon icon="ph:sidebar-simple" width={18} style={{ transform: 'scaleX(-1)' }} />
              </button>
              <div className="student-sidebar-user-avatar" title={displayName}>
                {initials}
              </div>
              <button
                type="button"
                className="student-sidebar-sign-out"
                onClick={onLogOut}
                aria-label="Sign out"
                title="Sign out"
              >
                <Icon icon="ph:sign-out" width={16} />
              </button>
            </div>
          ) : (
            <div className="student-sidebar-footer-expanded">
              <div className="student-sidebar-user-avatar">{initials}</div>
              <div className="student-sidebar-user-info">
                <div className="student-sidebar-user-name">{displayName}</div>
                <div className="student-sidebar-user-plan">Student</div>
              </div>
              <button
                type="button"
                className="student-sidebar-sign-out"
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
