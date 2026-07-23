import { Icon } from '@iconify/react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useAdminShell } from '@/context/AdminShellContext'
import { AdminAnnouncementsTopbarButton } from '@/components/AdminAnnouncementsTopbarButton'
import { NotificationsTopbarButton } from '@/components/NotificationsTopbarButton'
import { getInitials } from '@/utils/studentUi'

export function AdminTopbar() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const adminTab = searchParams.get('tab') ?? 'overview'
  const isRevenueTab = pathname === '/admin' && adminTab === 'revenue'
  const isAuditTab = pathname === '/admin' && adminTab === 'audit'
  const isLiveSearchTab = isRevenueTab || isAuditTab
  const {
    theme,
    toggleTheme,
    setMobileSidebarOpen,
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
    if (isLiveSearchTab) {
      const next = new URLSearchParams(searchParams)
      next.set('tab', isAuditTab ? 'audit' : 'revenue')
      next.set('q', q)
      setSearchParams(next, { replace: true })
      setSearch('')
      return
    }
    navigate(`/admin?tab=users&search=${encodeURIComponent(q)}`)
    setSearch('')
  }

  const liveSearch = searchParams.get('q') ?? ''

  const searchPlaceholder = isAuditTab
    ? 'Search audit logs...'
    : isRevenueTab
      ? 'Search transactions...'
      : 'Search users, tutors, or emails...'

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
        <div className="admin-search-box">
          <Icon icon="ph:magnifying-glass" style={{ color: 'var(--text-faint)', fontSize: 16, flexShrink: 0 }} />
          <input
            ref={searchRef}
            type="text"
            placeholder={searchPlaceholder}
            value={isLiveSearchTab ? liveSearch : search}
            onChange={(e) => {
              if (isLiveSearchTab) {
                const value = e.target.value
                const next = new URLSearchParams(searchParams)
                next.set('tab', isAuditTab ? 'audit' : 'revenue')
                if (value) next.set('q', value)
                else next.delete('q')
                setSearchParams(next, { replace: true })
              } else {
                setSearch(e.target.value)
              }
            }}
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
              background: 'linear-gradient(135deg, #f43f5e, #ec4899)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 12,
              fontWeight: 600,
              color: '#fff',
              flexShrink: 0,
            }}
          >
            {initials}
          </div>
          <div style={{ lineHeight: 1.3, minWidth: 0 }}>
            <div
              style={{
                fontSize: 13,
                fontWeight: 500,
                color: 'var(--text-primary)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                maxWidth: 140,
              }}
            >
              {profile.displayName || 'Admin'}
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>Super Admin</div>
          </div>
        </Link>
      </div>
    </header>
  )
}
