import { Icon } from '@iconify/react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useAdminShell } from '@/context/AdminShellContext'
import { AdminAnnouncementsTopbarButton } from '@/components/AdminAnnouncementsTopbarButton'
import { NotificationsTopbarButton } from '@/components/NotificationsTopbarButton'
import { getInitials } from '@/utils/studentUi'

export function AdminTopbar() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const {
    theme,
    toggleTheme,
    setMobileSidebarOpen,
    sidebarCollapsed,
    toggleSidebarCollapsed,
  } = useAdminShell()
  const [search, setSearch] = useState('')
  const [themeSpinning, setThemeSpinning] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        searchRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  function handleSearchSubmit() {
    const q = search.trim()
    if (!q) return
    navigate(`/admin?tab=users&search=${encodeURIComponent(q)}`)
    setSearch('')
  }

  function handleThemeToggle() {
    setThemeSpinning(true)
    window.setTimeout(() => setThemeSpinning(false), 400)
    toggleTheme()
  }

  if (!profile) return null

  const initials = getInitials(profile.displayName)

  return (
    <header className="admin-topbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button
          type="button"
          className="admin-mobile-toggle"
          onClick={() => setMobileSidebarOpen(true)}
          aria-label="Open menu"
        >
          <Icon icon="ph:list" width={18} />
        </button>
        {sidebarCollapsed && (
          <button
            type="button"
            className="admin-desktop-expand-btn"
            onClick={toggleSidebarCollapsed}
            aria-label="Expand sidebar"
            title="Expand sidebar"
          >
            <Icon icon="ph:sidebar-simple" width={18} style={{ transform: 'scaleX(-1)' }} />
          </button>
        )}
        <div className="admin-search-box">
          <Icon icon="ph:magnifying-glass" style={{ color: 'var(--text-faint)', fontSize: 16, flexShrink: 0 }} />
          <input
            ref={searchRef}
            type="text"
            placeholder="Search users, tutors, or emails..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSearchSubmit()
            }}
          />
          <span className="admin-kbd-hint">⌘K</span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button
          type="button"
          className={`admin-theme-toggle${themeSpinning ? ' spinning' : ''}`}
          onClick={handleThemeToggle}
          title="Toggle theme"
          aria-label="Toggle theme"
        >
          <Icon icon={theme === 'dark' ? 'ph:moon' : 'ph:sun'} width={18} />
        </button>

        <AdminAnnouncementsTopbarButton
          className="admin-topbar-btn"
          panelClassName="admin-notif-panel"
        />

        <NotificationsTopbarButton
          role="admin"
          userId={profile.uid}
          className="admin-topbar-btn"
          panelClassName="admin-notif-panel"
          dotClassName="admin-notif-dot"
        />

        <div style={{ width: 1, height: 24, background: 'var(--border-subtle)', margin: '0 4px' }} />

        <Link
          to="/admin"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '4px 8px',
            borderRadius: 10,
            textDecoration: 'none',
            color: 'inherit',
          }}
        >
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 9,
              background: 'linear-gradient(135deg, #8b5cf6, #3b82f6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 12,
              fontWeight: 600,
              color: '#fff',
            }}
          >
            {initials}
          </div>
          <div style={{ lineHeight: 1.3, display: 'none' }} className="sm:block">
            <div style={{ fontSize: 13, fontWeight: 500 }}>{profile.displayName}</div>
            <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>Super Admin</div>
          </div>
        </Link>
      </div>
    </header>
  )
}
