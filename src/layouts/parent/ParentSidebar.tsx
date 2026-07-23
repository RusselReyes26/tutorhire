import { Icon } from '@iconify/react'
import { Link, useLocation } from 'react-router-dom'
import { tutorhireLogo } from '@/assets'
import { useParentShell } from '@/context/ParentShellContext'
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
  { to: '/parent', label: 'Dashboard', icon: 'ph:squares-four-fill' },
  { to: '/parent/children', label: 'My Children', icon: 'ph:users-three' },
  { to: '/tutors', label: 'Find Tutors', icon: 'ph:magnifying-glass' },
  { to: '/parent/appointments', label: 'Appointments', icon: 'ph:calendar-dots', badgeKey: 'appointments' },
  { to: '/parent/assignments', label: 'Assignments', icon: 'ph:notebook', badgeKey: 'assignments' },
  { to: '/messages', label: 'Messages', icon: 'ph:chat-circle-dots', badgeKey: 'messages' },
]

const FAMILY_LINKS: NavLinkConfig[] = [
  { label: 'Progress Reports', icon: 'ph:chart-line-up', to: '/parent/progress' },
  { label: 'Billing', icon: 'ph:credit-card', to: '/parent/billing' },
]

const ACCOUNT_LINKS: NavLinkConfig[] = [
  { to: '/parent/verification', label: 'Verification', icon: 'ph:shield-check' },
  { to: '/parent/settings', label: 'Settings', icon: 'ph:gear-six' },
  { to: '/parent/help', label: 'Help Center', icon: 'ph:lifebuoy' },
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
    return <span className="parent-nav-badge-dot" aria-label={`${count} notifications`} />
  }

  return (
    <span
      className="parent-nav-badge"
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
    upcomingCount,
    pendingAssignments,
    unreadMessages,
  } = useParentShell()

  function resolveBadge(link: NavLinkConfig): number | undefined {
    if (link.badgeKey === 'appointments' && upcomingCount > 0) return upcomingCount
    if (link.badgeKey === 'assignments' && pendingAssignments > 0) return pendingAssignments
    if (link.badgeKey === 'messages' && unreadMessages > 0) return unreadMessages
    return undefined
  }

  return (
    <>
      {!collapsed && (
        <div className="parent-nav-section-label" style={{ paddingTop: title === 'Main' ? 0 : 12 }}>
          {title}
        </div>
      )}
      {collapsed && title !== 'Main' && <div className="parent-nav-section-divider" aria-hidden />}
      {links.map((link) => {
        const badge = resolveBadge(link)
        const active = link.to ? isNavLinkActive(location.pathname, link.to, 'parent') : false
        const itemClass = `parent-nav-item${active ? ' active' : ''}${collapsed ? ' collapsed' : ''}`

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
              <span className="parent-nav-icon-wrap">
                <Icon icon={link.icon} width={18} />
              </span>
              {!collapsed && <span className="parent-nav-label">{link.label}</span>}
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
            <span className="parent-nav-icon-wrap">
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
                <span className="parent-nav-label">{link.label}</span>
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

interface ParentSidebarProps {
  displayName: string
  photoURL?: string | null
  onLogOut: () => void
}

export function ParentSidebar({ displayName, photoURL, onLogOut }: ParentSidebarProps) {
  const {
    mobileSidebarOpen,
    setMobileSidebarOpen,
    sidebarCollapsed,
    toggleSidebarCollapsed,
    childrenCount,
  } = useParentShell()
  const initials = getInitials(displayName)

  function UserAvatar({ title }: { title?: string }) {
    if (photoURL?.trim()) {
      return (
        <img
          src={photoURL}
          alt=""
          title={title}
          className="parent-sidebar-user-avatar"
          style={{ objectFit: 'cover' }}
        />
      )
    }
    return (
      <div className="parent-sidebar-user-avatar" title={title}>
        {initials}
      </div>
    )
  }

  return (
    <>
      <button
        type="button"
        className={`parent-sidebar-overlay${mobileSidebarOpen ? ' open' : ''}`}
        onClick={() => setMobileSidebarOpen(false)}
        aria-label="Close menu overlay"
      />
      <aside
        className={`parent-sidebar${mobileSidebarOpen ? ' open' : ''}${sidebarCollapsed ? ' collapsed' : ''}`}
      >
        <div className="parent-sidebar-header">
          <Link
            to="/parent"
            className="parent-sidebar-brand"
            title={sidebarCollapsed ? 'TutorHire' : undefined}
            onClick={() => setMobileSidebarOpen(false)}
          >
            <div className="parent-sidebar-logo">
              <img src={tutorhireLogo} alt="" className="parent-sidebar-logo-img" />
            </div>
            {!sidebarCollapsed && (
              <div className="parent-sidebar-brand-text">
                <div className="parent-sidebar-brand-name">TutorHire</div>
                <div className="parent-sidebar-brand-sub">Rosario, Batangas</div>
              </div>
            )}
          </Link>
          {!sidebarCollapsed && (
            <button
              type="button"
              className="parent-sidebar-collapse-btn"
              onClick={toggleSidebarCollapsed}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
            >
              <Icon icon="ph:sidebar-simple" width={18} />
            </button>
          )}
        </div>

        <nav className="parent-sidebar-nav" aria-label="Parent navigation">
          <NavSection title="Main" links={MAIN_LINKS} collapsed={sidebarCollapsed} />
          <NavSection title="Family" links={FAMILY_LINKS} collapsed={sidebarCollapsed} />
          <NavSection title="Account" links={ACCOUNT_LINKS} collapsed={sidebarCollapsed} />
        </nav>

        <div className="parent-sidebar-footer">
          {sidebarCollapsed ? (
            <div className="parent-sidebar-footer-collapsed">
              <button
                type="button"
                className="parent-sidebar-expand-btn"
                onClick={toggleSidebarCollapsed}
                aria-label="Expand sidebar"
                title="Expand sidebar"
              >
                <Icon icon="ph:sidebar-simple" width={18} style={{ transform: 'scaleX(-1)' }} />
              </button>
              <UserAvatar title={displayName} />
              <button
                type="button"
                className="parent-sidebar-sign-out"
                onClick={onLogOut}
                aria-label="Sign out"
                title="Sign out"
              >
                <Icon icon="ph:sign-out" width={16} />
              </button>
            </div>
          ) : (
            <div className="parent-sidebar-footer-expanded">
              <UserAvatar />
              <div className="parent-sidebar-user-info">
                <div className="parent-sidebar-user-name">{displayName}</div>
                <div className="parent-sidebar-user-plan">
                  {childrenCount > 0
                    ? `${childrenCount} linked child${childrenCount === 1 ? '' : 'ren'}`
                    : 'Parent · Rosario'}
                </div>
              </div>
              <button
                type="button"
                className="parent-sidebar-sign-out"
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

